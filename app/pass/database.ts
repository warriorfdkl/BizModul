import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const databasePath = resolve(
  /* turbopackIgnore: true */ process.env.BIZMODUL_JOURNAL_FILE ?? join(".bizmodul", "pass.sqlite"),
);

export function withDatabase<T>(callback: (db: DatabaseSync) => T): T {
  mkdirSync(dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath, { timeout: 1500 });
  try {
    db.exec(`
      CREATE TABLE IF NOT EXISTS organization (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS owner_accounts (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS companies (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL UNIQUE REFERENCES owner_accounts(id),
        name TEXT NOT NULL,
        legacy_id INTEGER UNIQUE REFERENCES organization(id)
      ) STRICT;
      CREATE TABLE IF NOT EXISTS employees (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        code_hash TEXT NOT NULL UNIQUE,
        active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
      ) STRICT;
      CREATE TABLE IF NOT EXISTS attendance (
        sequence INTEGER PRIMARY KEY,
        id TEXT UNIQUE NOT NULL,
        employee_id TEXT NOT NULL REFERENCES employees(id),
        mode TEXT NOT NULL CHECK (mode IN ('in', 'out')),
        at TEXT NOT NULL,
        source TEXT NOT NULL CHECK (source IN ('qr', 'computer')),
        minutes INTEGER CHECK (minutes >= 0)
      ) STRICT;
      CREATE INDEX IF NOT EXISTS attendance_employee ON attendance(employee_id, sequence DESC);
      CREATE INDEX IF NOT EXISTS attendance_time ON attendance(at DESC, sequence DESC);
      CREATE TABLE IF NOT EXISTS attendance_owner_notes (
        attendance_id TEXT PRIMARY KEY NOT NULL REFERENCES attendance(id),
        owner_id TEXT NOT NULL REFERENCES owner_accounts(id),
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS pass_sessions (
        token_hash TEXT PRIMARY KEY NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('owner', 'employee')),
        employee_id TEXT REFERENCES employees(id),
        expires INTEGER NOT NULL,
        CHECK ((role = 'employee') = (employee_id IS NOT NULL))
      ) STRICT;
      CREATE INDEX IF NOT EXISTS pass_sessions_employee ON pass_sessions(employee_id);
      CREATE TABLE IF NOT EXISTS pass_attempts (
        scope TEXT PRIMARY KEY NOT NULL,
        started INTEGER NOT NULL,
        attempts INTEGER NOT NULL
      ) STRICT;
    `);
    if (Number(db.prepare("PRAGMA user_version").get()?.user_version) < 1) {
      inTransaction(db, () => {
        if (Number(db.prepare("PRAGMA user_version").get()?.user_version) >= 1) return;
        db.exec(`
          ALTER TABLE employees ADD COLUMN company_id TEXT REFERENCES companies(id);
          ALTER TABLE pass_sessions ADD COLUMN owner_id TEXT REFERENCES owner_accounts(id);
          CREATE INDEX employees_company ON employees(company_id);
          PRAGMA user_version = 1;
        `);
      });
    }
    return callback(db);
  } finally {
    db.close();
  }
}

export function inTransaction<T>(db: DatabaseSync, callback: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = callback();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
