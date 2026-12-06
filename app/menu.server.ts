import { randomBytes } from "node:crypto";
import { db } from "./auth.server";
import { initialProducts, type Product } from "./menu";

type MenuItem = Product & { hidden: boolean };

let initialized = false;

export function menuDb() {
  const connection = db();
  if (initialized) return connection;

  connection.exec("BEGIN IMMEDIATE");
  try {
    const exists = connection.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'menu_items'").get();
    if (!exists) {
      connection.exec(`
        CREATE TABLE menu_items (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL,
          price INTEGER NOT NULL CHECK (price >= 0),
          available INTEGER NOT NULL,
          image TEXT NOT NULL,
          hidden INTEGER NOT NULL DEFAULT 0
        )
      `);
      const insert = connection.prepare(
        "INSERT INTO menu_items (id, name, description, category, price, available, image) VALUES (?, ?, ?, ?, ?, ?, ?)",
      );
      for (const item of initialProducts) {
        insert.run(item.id, item.name, item.description, item.category, item.price, Number(item.available), item.image);
      }
    }
    connection.exec(`
      CREATE TABLE IF NOT EXISTS menu_announcements (
        item_id TEXT PRIMARY KEY NOT NULL REFERENCES menu_items(id),
        created_at INTEGER NOT NULL
      )
    `);
    connection.exec("COMMIT");
    initialized = true;
    return connection;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}

export function listMenuAnnouncements() {
  return menuDb().prepare(`
    SELECT menu_items.id, menu_items.name, menu_items.price, menu_announcements.created_at
    FROM menu_announcements JOIN menu_items ON menu_items.id = menu_announcements.item_id
    WHERE menu_items.hidden = 0
    ORDER BY menu_announcements.created_at DESC, menu_items.id
  `).all().map((row) => ({
    id: String(row.id),
    name: String(row.name),
    price: Number(row.price),
    createdAt: Number(row.created_at),
  }));
}

export function listMenuItems(includeHidden = false): MenuItem[] {
  return menuDb().prepare("SELECT * FROM menu_items WHERE hidden = 0 OR ? = 1 ORDER BY rowid")
    .all(Number(includeHidden)).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      category: String(row.category),
      price: Number(row.price),
      available: row.available === 1,
      image: String(row.image),
      hidden: row.hidden === 1,
    }));
}

export function saveMenuItem(id: string, item: Omit<MenuItem, "id">) {
  const connection = menuDb();
  const values = [item.name, item.description, item.category, item.price, Number(item.available), item.image, Number(item.hidden)];
  if (id) {
    return connection.prepare(
      "UPDATE menu_items SET name = ?, description = ?, category = ?, price = ?, available = ?, image = ?, hidden = ? WHERE id = ?",
    ).run(...values, id).changes === 1 ? id : null;
  }

  const newId = "MC-" + randomBytes(8).toString("hex").toUpperCase();
  connection.exec("BEGIN IMMEDIATE");
  try {
    connection.prepare(
      "INSERT INTO menu_items (name, description, category, price, available, image, hidden, id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(...values, newId);
    connection.prepare("INSERT INTO menu_announcements VALUES (?, ?)").run(newId, Date.now());
    connection.exec("COMMIT");
    return newId;
  } catch (error) {
    connection.exec("ROLLBACK");
    throw error;
  }
}
