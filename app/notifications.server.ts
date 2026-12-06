import { db } from "./auth.server";
import { listMenuAnnouncements } from "./menu.server";
import { formatOrderMoney, formatOrderTime } from "./orders";
import { listOrderAlerts } from "./orders.server";
import { listStock } from "./records.server";
import { formatQuantity, stockLabels, stockLevel } from "./stock";

let initialized = false;

function notificationDb() {
  const connection = db();
  if (!initialized) {
    connection.exec(`
      CREATE TABLE IF NOT EXISTS notification_reads (
        email TEXT NOT NULL REFERENCES managers(email),
        notification_id TEXT NOT NULL,
        PRIMARY KEY (email, notification_id)
      );
      CREATE TABLE IF NOT EXISTS customer_notification_reads (
        email TEXT NOT NULL REFERENCES accounts(email),
        notification_id TEXT NOT NULL,
        PRIMARY KEY (email, notification_id)
      );
    `);
    initialized = true;
  }
  return connection;
}

export function operationalAlerts(email: string) {
  const orders = listOrderAlerts();
  const stock = listStock().filter((item) => stockLevel(item) !== "stocked");
  const readIds = new Set(notificationDb().prepare(
    "SELECT notification_id FROM notification_reads WHERE email = ?",
  ).all(email).map((row) => String(row.notification_id)));
  const items = [
    ...stock.map((item) => {
      const level = stockLevel(item);
      return {
        id: `stock:${item.id}:${item.revision}`,
        kind: "stock",
        title: `${stockLabels[level]}: ${item.name}`,
        detail: `Tồn ${formatQuantity(item.quantity)} ${item.unit} · Ngưỡng ${formatQuantity(item.minimum)}`,
        href: `/kho?muc=${item.id}#stock-form`,
      };
    }),
    ...orders.map((order) => ({
      id: `order:${order.number}`,
      kind: "order",
      title: order.fromCustomer ? `Khách vừa đặt đơn #${order.number}` : `Đơn mới #${order.number}`,
      detail: `${formatOrderMoney(order.total)} · ${formatOrderTime(order.createdAt)}`,
      href: `/don-hang?don=${order.number}`,
    })),
  ].map((item) => ({ ...item, read: readIds.has(item.id) }));

  return { items, orders: orders.filter((order) => order.status === "new").length, stock: stock.length };
}

export function alertsForAccount(email: string, manager: boolean) {
  if (manager) return operationalAlerts(email).items;

  const readIds = new Set(notificationDb().prepare(
    "SELECT notification_id FROM customer_notification_reads WHERE email = ?",
  ).all(email).map((row) => String(row.notification_id)));
  return listMenuAnnouncements().map((item) => ({
    id: item.id,
    kind: "menu",
    title: `Món mới: ${item.name}`,
    detail: formatOrderMoney(item.price),
    href: `/danh-muc#mon-${item.id}`,
    read: readIds.has(item.id),
  }));
}

export function markAlertsRead(email: string, ids: string[], manager: boolean) {
  const connection = notificationDb();
  const insert = connection.prepare(manager
    ? "INSERT OR IGNORE INTO notification_reads (email, notification_id) VALUES (?, ?)"
    : "INSERT OR IGNORE INTO customer_notification_reads (email, notification_id) VALUES (?, ?)");
  connection.exec("BEGIN IMMEDIATE");
  try {
    for (const id of ids) insert.run(email, id);
    connection.exec("COMMIT");
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}
