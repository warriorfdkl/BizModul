import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { inTransaction, withDatabase } from "./database";

const deriveKey = promisify(scrypt);
const makeId = () => randomBytes(16).toString("hex");
export type Company = { id: string; name: string };

export function normalizeEmail(email: unknown) {
  if (typeof email !== "string") return null;
  const normalized = email.trim().toLowerCase();
  return normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? normalized : null;
}

async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await deriveKey(password, salt, 64) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}

async function passwordMatches(password: string, hash: string | undefined) {
  const [salt, stored] = hash?.split(":") ?? ["bizmodul-login-padding", "00".repeat(64)];
  const key = await deriveKey(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(stored, "hex")) && !!hash;
}

export async function registerAccount(email: string, password: string) {
  const id = makeId();
  const hash = await passwordHash(password);
  const result = withDatabase((db) => db.prepare(
    "INSERT OR IGNORE INTO owner_accounts (id, email, password_hash) VALUES (?, ?, ?)",
  ).run(id, email, hash));
  return result.changes === 1 ? id : null;
}

export async function verifyAccount(email: string, password: string) {
  const row = withDatabase((db) => db.prepare(
    "SELECT id, password_hash FROM owner_accounts WHERE email = ?",
  ).get(email) as { id: string; password_hash: string } | undefined);
  return await passwordMatches(password, row?.password_hash) ? row?.id ?? null : null;
}

export function companyForOwner(ownerId: string) {
  return withDatabase((db) => db.prepare(
    "SELECT id, name FROM companies WHERE owner_id = ?",
  ).get(ownerId) as Company | undefined);
}

export function companyById(id: string) {
  return withDatabase((db) => db.prepare(
    "SELECT id, name FROM companies WHERE id = ?",
  ).get(id) as Company | undefined);
}

export function createCompany(ownerId: string, name: string) {
  const id = makeId();
  const result = withDatabase((db) => db.prepare(
    "INSERT OR IGNORE INTO companies (id, owner_id, name) VALUES (?, ?, ?)",
  ).run(id, ownerId, name));
  return result.changes === 1;
}

export function legacyCompanyExists() {
  return withDatabase((db) => !!db.prepare(`
    SELECT 1 FROM organization WHERE id = 1 AND NOT EXISTS (SELECT 1 FROM companies WHERE legacy_id = 1)
  `).get());
}

export async function claimLegacyCompany(ownerId: string, password: string) {
  const legacy = withDatabase((db) => db.prepare("SELECT name, password_hash FROM organization WHERE id = 1").get() as
    { name: string; password_hash: string } | undefined);
  if (!await passwordMatches(password, legacy?.password_hash) || !legacy) return false;

  return withDatabase((db) => inTransaction(db, () => {
    const companyId = makeId();
    const result = db.prepare("INSERT OR IGNORE INTO companies (id, owner_id, name, legacy_id) VALUES (?, ?, ?, 1)")
      .run(companyId, ownerId, legacy.name);
    if (result.changes !== 1) return false;
    db.prepare("UPDATE employees SET company_id = ? WHERE company_id IS NULL").run(companyId);
    return true;
  }));
}
