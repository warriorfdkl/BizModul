import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { inTransaction, withDatabase } from "./database";
import type { Role } from "./model";

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const newSecret = () => randomBytes(24).toString("base64url");
const cookieNames: Record<Role, string> = { owner: "bizmodul_owner", employee: "bizmodul_employee" };
const maxAge: Record<Role, number> = { owner: 12 * 3600, employee: 7 * 86400 };
type OwnerSession = { ownerId: string; email: string };
type EmployeeSession = { employeeId: string; employeeName: string; companyId: string };

export function createEmployee(companyId: string, name: string) {
  const id = randomBytes(16).toString("hex");
  const code = newSecret();
  withDatabase((db) => db.prepare("INSERT INTO employees (id, name, code_hash, company_id) VALUES (?, ?, ?, ?)")
    .run(id, name, digest(code), companyId));
  return { id, code };
}

export function updateEmployee(companyId: string, id: string, action: "rotate" | "deactivate" | "activate") {
  return withDatabase((db) => inTransaction(db, () => {
    const employee = db.prepare("SELECT active FROM employees WHERE id = ? AND company_id = ?").get(id, companyId);
    if (!employee) return null;

    if (action === "deactivate") {
      db.prepare("UPDATE employees SET active = 0 WHERE id = ?").run(id);
      db.prepare("DELETE FROM pass_sessions WHERE employee_id = ?").run(id);
      return {};
    }

    const code = newSecret();
    db.prepare("UPDATE employees SET active = ?, code_hash = ? WHERE id = ?")
      .run(action === "activate" ? 1 : Number(employee.active), digest(code), id);
    db.prepare("DELETE FROM pass_sessions WHERE employee_id = ?").run(id);
    return { code };
  }));
}

export function takeLoginAttempt(scope: string, maxAttempts: number) {
  const now = Date.now();
  const oldest = now - 15 * 60_000;
  return withDatabase((db) => inTransaction(db, () => {
    db.prepare("DELETE FROM pass_attempts WHERE started < ?").run(oldest);
    const row = db.prepare("SELECT attempts FROM pass_attempts WHERE scope = ?").get(scope);
    if (!row) {
      db.prepare("INSERT INTO pass_attempts (scope, started, attempts) VALUES (?, ?, 1)").run(scope, now);
      return true;
    }
    if (Number(row.attempts) >= maxAttempts) return false;
    db.prepare("UPDATE pass_attempts SET attempts = attempts + 1 WHERE scope = ?").run(scope);
    return true;
  }));
}

export function clearLoginAttempts(scope: string) {
  withDatabase((db) => db.prepare("DELETE FROM pass_attempts WHERE scope = ?").run(scope));
}

export function currentSession(role: "owner"): Promise<OwnerSession | null>;
export function currentSession(role: "employee"): Promise<EmployeeSession | null>;
export async function currentSession(role: Role) {
  const token = (await cookies()).get(cookieNames[role])?.value;
  if (!token) return null;
  if (role === "owner") {
    return withDatabase((db) => (db.prepare(`
      SELECT o.id AS ownerId, o.email
      FROM pass_sessions s JOIN owner_accounts o ON o.id = s.owner_id
      WHERE s.token_hash = ? AND s.role = 'owner' AND s.expires > ?
    `).get(digest(token), Date.now()) as OwnerSession | undefined) ?? null);
  }
  return withDatabase((db) => (db.prepare(`
    SELECT e.id AS employeeId, e.name AS employeeName, e.company_id AS companyId
    FROM pass_sessions s JOIN employees e ON e.id = s.employee_id
    WHERE s.token_hash = ? AND s.role = 'employee' AND s.expires > ?
      AND e.active = 1 AND e.company_id IS NOT NULL
  `).get(digest(token), Date.now()) as EmployeeSession | undefined) ?? null);
}

export async function signOut(role: Role) {
  const jar = await cookies();
  const token = jar.get(cookieNames[role])?.value;
  if (token) withDatabase((db) => db.prepare("DELETE FROM pass_sessions WHERE token_hash = ?").run(digest(token)));
  jar.delete(cookieNames[role]);
}

type SessionRequest = { role: "owner"; ownerId: string } | {
  role: "employee"; code: string; companyId: string | null;
};

export async function startSession(request: SessionRequest, secure: boolean) {
  const { role } = request;
  const jar = await cookies();
  const previous = jar.get(cookieNames[role])?.value;
  const token = newSecret();
  const now = Date.now();
  const duration = maxAge[role];
  const created = withDatabase((db) => inTransaction(db, () => {
    let employeeId: string | null = null;
    if (request.role === "employee") {
      const employee = db.prepare(`
        SELECT id FROM employees WHERE code_hash = ? AND active = 1 AND company_id IS NOT NULL
          AND (? IS NULL OR company_id = ?)
      `).get(digest(request.code), request.companyId, request.companyId);
      if (typeof employee?.id !== "string") return false;
      employeeId = employee.id;
    }

    db.prepare("DELETE FROM pass_sessions WHERE expires <= ?").run(now);
    if (previous) db.prepare("DELETE FROM pass_sessions WHERE token_hash = ?").run(digest(previous));
    db.prepare("INSERT INTO pass_sessions (token_hash, role, employee_id, owner_id, expires) VALUES (?, ?, ?, ?, ?)")
      .run(digest(token), role, employeeId, request.role === "owner" ? request.ownerId : null, now + duration * 1000);
    return true;
  }));
  if (!created) return false;
  jar.set(cookieNames[role], token, { httpOnly: true, sameSite: "lax", secure, maxAge: duration, path: "/" });
  return true;
}
