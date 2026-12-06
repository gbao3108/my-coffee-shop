import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createCookie, redirect } from "react-router";

function deriveKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}
const sessionAge = 8 * 60 * 60;
const sessionCookie = createCookie("moc_session", {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: sessionAge,
});

let database: DatabaseSync | undefined;

export function db() {
  if (database) return database;

  const path = process.env.MOC_DATABASE_PATH || "data/moc.sqlite";
  mkdirSync(dirname(path), { recursive: true });
  const connection = new DatabaseSync(path);
  connection.exec(`
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS accounts (
      email TEXT PRIMARY KEY NOT NULL,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY NOT NULL,
      email TEXT NOT NULL REFERENCES accounts(email),
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS managers (
      email TEXT PRIMARY KEY NOT NULL REFERENCES accounts(email)
    );
  `);
  database = connection;
  return connection;
}

export async function accountForm(request: Request) {
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new Response("Yêu cầu không hợp lệ.", { status: 403 });
  }

  return request.formData();
}

export function formText(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
}

export function accountEmail(form: FormData) {
  return formText(form, "email").trim().toLowerCase();
}

export async function createAccount(email: string, password: string, manager = false) {
  const salt = randomBytes(16).toString("hex");
  const hash = await deriveKey(password, salt);
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const result = connection.prepare(
      "INSERT INTO accounts (email, salt, password_hash) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING",
    ).run(email, salt, hash.toString("hex"));
    if (manager && result.changes === 1) {
      connection.prepare("INSERT INTO managers (email) VALUES (?)").run(email);
    }
    connection.exec("COMMIT");
    return result.changes === 1;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export async function verifyPassword(email: string, password: string) {
  const account = db().prepare("SELECT salt, password_hash FROM accounts WHERE email = ?").get(email);
  const salt = account ? String(account.salt) : "00000000000000000000000000000000";
  const expected = account ? Buffer.from(String(account.password_hash), "hex") : Buffer.alloc(64);
  const actual = await deriveKey(password, salt);
  return timingSafeEqual(actual, expected) && Boolean(account);
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function sessionToken(request: Request) {
  const token: unknown = await sessionCookie.parse(request.headers.get("Cookie"));
  return typeof token === "string" && /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export async function startSession(request: Request, email: string) {
  const previousToken = await sessionToken(request);
  const token = randomBytes(32).toString("hex");
  const now = Date.now();
  const connection = db();
  connection.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  if (previousToken) connection.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(previousToken));
  connection.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(tokenHash(token), email, now + sessionAge * 1000);

  return redirect("/trang-chu", {
    status: 303,
    headers: { "Set-Cookie": await sessionCookie.serialize(token, { secure: new URL(request.url).protocol === "https:" }) },
  });
}

export async function requireAccount(request: Request) {
  const token = await sessionToken(request);
  const session = token && db().prepare(
    `SELECT email, EXISTS (SELECT 1 FROM managers WHERE managers.email = sessions.email) AS manager
     FROM sessions WHERE token_hash = ? AND expires_at > ?`,
  ).get(tokenHash(token), Date.now());
  if (!session) throw redirect("/");
  return { email: String(session.email), manager: session.manager === 1 };
}

export async function requireManager(request: Request) {
  const account = await requireAccount(request);
  if (!account.manager) throw new Response("Bạn cần quyền quản lý để thực hiện thao tác này.", {
    status: 403,
  });
  return account;
}

export async function endSession(request: Request) {
  await accountForm(request);
  const token = await sessionToken(request);
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash(token));
  return redirect("/", {
    status: 303,
    headers: { "Set-Cookie": await sessionCookie.serialize("", { maxAge: 0, secure: new URL(request.url).protocol === "https:" }) },
  });
}
