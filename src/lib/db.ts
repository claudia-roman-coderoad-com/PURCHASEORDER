import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";
import fs from "fs";
import path from "path";

// Cache DB instances so ':memory:' is shared across app lifetime and file DBs are reused.
const dbCache: Map<string, Database> = new Map();

export async function getDb(filePath?: string): Promise<Database> {
  // Allow overriding DB location via environment for tests and runtime.
  const filename = filePath ?? process.env.DB_FILE ?? ":memory:";

  // Return cached DB if already opened for this filename
  const cached = dbCache.get(filename);
  if (cached) return cached;

  // If a file path is provided and doesn't exist, ensure directory exists
  if (filename !== ":memory:") {
    const dir = path.dirname(filename);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }

  const db = await open({
    filename,
    driver: sqlite3.Database,
  });

  await runMigrations(db);
  dbCache.set(filename, db);
  return db;
}

async function runMigrations(db: Database) {
  // Basic migration: create tables if not exists
  await db.exec(`
    CREATE TABLE IF NOT EXISTS purchase_orders (
      id TEXT PRIMARY KEY,
      buyer_id TEXT,
      supplier_id TEXT,
      currency TEXT,
      total_cents INTEGER,
      status TEXT,
      requester_id TEXT,
      requester_name TEXT,
      created_at TEXT,
      updated_at TEXT,
      submitted_at TEXT,
      approved_at TEXT,
      fulfilled_at TEXT,
      cancelled_at TEXT
    );

    CREATE TABLE IF NOT EXISTS line_items (
      id TEXT PRIMARY KEY,
      po_id TEXT,
      product_id TEXT,
      description TEXT,
      quantity INTEGER,
      unit_price_cents INTEGER,
      line_total_cents INTEGER,
      FOREIGN KEY(po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
    );
  `);
}

export type Db = Database;
