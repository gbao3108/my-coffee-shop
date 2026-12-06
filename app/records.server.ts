import { db } from "./auth.server";

export type StockItem = {
  id: number;
  name: string;
  unit: string;
  quantity: number;
  minimum: number;
  revision: number;
};

export type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
  note: string;
};

let initialized = false;

export function recordId(value: string | null) {
  if (value === null || value === "") return null;
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw new Response("Không tìm thấy bản ghi.", { status: 404 });
  }
  return id;
}

function recordsDb() {
  const connection = db();
  if (!initialized) {
    connection.exec("BEGIN IMMEDIATE");
    try {
      connection.exec(`
      CREATE TABLE IF NOT EXISTS stock_items (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        unit TEXT NOT NULL,
        quantity REAL NOT NULL CHECK (quantity >= 0),
        minimum REAL NOT NULL CHECK (minimum >= 0),
        revision INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL,
        note TEXT NOT NULL
      );
    `);
      const columns = connection.prepare("PRAGMA table_info(stock_items)").all();
      if (!columns.some((column) => column.name === "revision")) {
        connection.exec("ALTER TABLE stock_items ADD COLUMN revision INTEGER NOT NULL DEFAULT 0");
      }
      connection.exec("COMMIT");
      initialized = true;
    } catch (error) {
      connection.exec("ROLLBACK");
      throw error;
    }
  }
  return connection;
}

export function listStock() {
  return recordsDb().prepare("SELECT * FROM stock_items ORDER BY id DESC").all() as unknown as StockItem[];
}

export function saveStock(id: number | null, { name, unit, quantity, minimum }: Omit<StockItem, "id" | "revision">) {
  const connection = recordsDb();
  if (id !== null) {
    const result = connection.prepare(
      `UPDATE stock_items
       SET revision = revision + CASE WHEN quantity != ? OR minimum != ? THEN 1 ELSE 0 END,
           name = ?, unit = ?, quantity = ?, minimum = ?
       WHERE id = ?`,
    ).run(quantity, minimum, name, unit, quantity, minimum, id);
    return result.changes === 1 ? id : null;
  }
  return Number(connection.prepare(
    "INSERT INTO stock_items (name, unit, quantity, minimum) VALUES (?, ?, ?, ?)",
  ).run(name, unit, quantity, minimum).lastInsertRowid);
}

export function listCustomers() {
  return recordsDb().prepare("SELECT * FROM customers ORDER BY id DESC").all() as unknown as Customer[];
}

export function countCustomers() {
  return Number(recordsDb().prepare("SELECT COUNT(*) AS total FROM customers").get()?.total ?? 0);
}

export function saveCustomer(id: number | null, { name, phone, email, note }: Omit<Customer, "id">) {
  const connection = recordsDb();
  if (id !== null) {
    const result = connection.prepare(
      "UPDATE customers SET name = ?, phone = ?, email = ?, note = ? WHERE id = ?",
    ).run(name, phone, email, note, id);
    return result.changes === 1 ? id : null;
  }
  return Number(connection.prepare(
    "INSERT INTO customers (name, phone, email, note) VALUES (?, ?, ?, ?)",
  ).run(name, phone, email, note).lastInsertRowid);
}
