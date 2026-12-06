import { data } from "react-router";
import { db, formText } from "./auth.server";
import { listMenuItems, menuDb } from "./menu.server";
import { orderTransitions, type OrderStatus } from "./orders";

type OrderLine = { id: string; name: string; price: number; quantity: number };

let initialized = false;

function ordersDb() {
  const connection = db();
  if (!initialized) {
    connection.exec(`
      CREATE TABLE IF NOT EXISTS orders (
        number INTEGER PRIMARY KEY,
        request_id TEXT NOT NULL UNIQUE,
        note TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('new', 'preparing', 'completed', 'cancelled')),
        created_at INTEGER NOT NULL,
        total INTEGER NOT NULL CHECK (total >= 0),
        lines TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS customer_orders (
        order_number INTEGER PRIMARY KEY REFERENCES orders(number),
        email TEXT NOT NULL REFERENCES accounts(email)
      );
      CREATE INDEX IF NOT EXISTS customer_orders_email ON customer_orders (email, order_number);
    `);
    initialized = true;
  }
  return connection;
}

export function getOrderMenu() {
  return listMenuItems()
    .filter((item) => item.available)
    .map(({ id, name, price }) => ({ id, name, price }));
}

export function findOrder(number: number, email?: string) {
  const row = ordersDb().prepare(`
    SELECT orders.*, customer_orders.email AS customer_email
    FROM orders LEFT JOIN customer_orders ON customer_orders.order_number = orders.number
    WHERE orders.number = ? AND (? IS NULL OR customer_orders.email = ?)
  `).get(number, email ?? null, email ?? null);
  if (!row) return null;
  return {
    number,
    note: String(row.note),
    status: row.status as OrderStatus,
    createdAt: Number(row.created_at),
    total: Number(row.total),
    lines: JSON.parse(String(row.lines)) as OrderLine[],
    customerEmail: typeof row.customer_email === "string" ? row.customer_email : null,
  };
}

export function listOrders(status: string, page: number) {
  const pageSize = 20;
  return ordersDb().prepare(
    "SELECT number, status, created_at, total FROM orders WHERE ? = '' OR status = ? ORDER BY number DESC LIMIT ? OFFSET ?",
  ).all(status, status, pageSize + 1, (page - 1) * pageSize).map((row) => ({
    number: Number(row.number),
    status: row.status as OrderStatus,
    createdAt: Number(row.created_at),
    total: Number(row.total),
  }));
}

export function listOrderAlerts() {
  return ordersDb().prepare(`
    SELECT number, status, created_at, total, customer_orders.order_number IS NOT NULL AS from_customer
    FROM orders LEFT JOIN customer_orders ON customer_orders.order_number = orders.number
    WHERE status = 'new' OR customer_orders.order_number IS NOT NULL ORDER BY number DESC
  `)
    .all().map((row) => ({
      number: Number(row.number),
      status: row.status as OrderStatus,
      createdAt: Number(row.created_at),
      total: Number(row.total),
      fromCustomer: row.from_customer === 1,
    }));
}

export function listCustomerOrders(email: string) {
  return ordersDb().prepare(`
    SELECT number, status, created_at, total
    FROM customer_orders JOIN orders ON orders.number = customer_orders.order_number
    WHERE email = ? ORDER BY number DESC
  `).all(email).map((row) => ({
    number: Number(row.number),
    status: row.status as OrderStatus,
    createdAt: Number(row.created_at),
    total: Number(row.total),
  }));
}

export function countPreparingOrders() {
  return Number(ordersDb().prepare("SELECT COUNT(*) AS total FROM orders WHERE status = 'preparing'").get()?.total ?? 0);
}

export function createOrder(requestId: string, quantities: Map<string, number>, note: string, email?: string) {
  menuDb();
  const connection = ordersDb();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const existing = connection.prepare(`
      SELECT number, customer_orders.email
      FROM orders LEFT JOIN customer_orders ON customer_orders.order_number = orders.number
      WHERE request_id = ?
    `).get(requestId);
    if (existing) {
      connection.exec("COMMIT");
      return existing.email === (email ?? null) ? Number(existing.number) : null;
    }

    const lines = getOrderMenu()
      .filter(({ id }) => quantities.has(id))
      .map((item) => ({ ...item, quantity: quantities.get(item.id)! }));

    if (lines.length !== quantities.size) {
      connection.exec("ROLLBACK");
      return null;
    }

    const total = lines.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const result = connection.prepare(
      "INSERT INTO orders (request_id, note, status, created_at, total, lines) VALUES (?, ?, 'new', ?, ?, ?)",
    ).run(requestId, note, Date.now(), total, JSON.stringify(lines));
    if (email) connection.prepare("INSERT INTO customer_orders VALUES (?, ?)").run(result.lastInsertRowid, email);
    connection.exec("COMMIT");
    return Number(result.lastInsertRowid);
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export function changeOrderStatus(number: number, current: OrderStatus, next: OrderStatus) {
  if (!orderTransitions[current].includes(next)) return false;
  return ordersDb().prepare("UPDATE orders SET status = ? WHERE number = ? AND status = ?")
    .run(next, number, current).changes === 1;
}

export function submitOrder(form: FormData, email?: string) {
  const requestId = formText(form, "requestId");
  const note = formText(form, "note").trim();
  const quantities = new Map<string, number>();

  for (const [name, value] of form) {
    if (!name.startsWith("quantity:") || value === "" || value === "0") continue;
    const id = name.slice("quantity:".length);
    if (typeof value !== "string" || !/^[1-9]\d?$/.test(value) || quantities.has(id)) {
      return data({ error: "Số lượng mỗi món phải từ 1 đến 99." }, { status: 400 });
    }
    quantities.set(id, Number(value));
  }

  if (!quantities.size || quantities.size > 100 || note.length > 500 || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId)) {
    return data({ error: "Chọn từ 1 đến 100 món và nhập ghi chú tối đa 500 ký tự." }, { status: 400 });
  }
  const number = createOrder(requestId, quantities, note, email);
  if (number === null) {
    return data({ error: "Một món trong đơn đã hết hoặc bị ẩn. Vui lòng kiểm tra lại thực đơn." }, { status: 409 });
  }
  return number;
}
