import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { inTransaction, withDatabase } from "./database";
import type { JournalFilters } from "./journal-dates";
import { nextPassMode, type Employee, type JournalEntry, type Mode, type PassEvent, type Source } from "./model";

export function listEmployees(companyId: string): Employee[] {
  return withDatabase((db) => db.prepare(`
    SELECT e.id, e.name, e.active,
      (SELECT a.mode FROM attendance a WHERE a.employee_id = e.id ORDER BY a.sequence DESC LIMIT 1) AS lastMode
    FROM employees e WHERE e.company_id = ? ORDER BY e.active DESC, e.name, e.id
  `).all(companyId).map((row) => ({
    id: String(row.id), name: String(row.name), active: row.active === 1, inside: row.lastMode === "in",
  })));
}

export function readJournal(companyId: string, { employee, from, until }: JournalFilters, limit = 200) {
  return withDatabase((db) => db.prepare(`
    SELECT a.id, a.mode, a.at, a.minutes,
      CASE WHEN n.attendance_id IS NULL THEN a.source ELSE 'manual' END AS source,
      a.employee_id AS employeeId, e.name AS employeeName, n.reason AS note, n.created_at AS recordedAt
    FROM attendance a JOIN employees e ON e.id = a.employee_id
    LEFT JOIN attendance_owner_notes n ON n.attendance_id = a.id
    WHERE e.company_id = ? AND (? IS NULL OR a.employee_id = ?)
      AND (? IS NULL OR a.at >= ?) AND (? IS NULL OR a.at <= ?)
    ORDER BY a.at DESC, a.sequence DESC LIMIT ?
  `).all(companyId, employee, employee, from, from, until, until, limit) as unknown as JournalEntry[]);
}

function latestForEmployee(db: DatabaseSync, employeeId: string) {
  return (db.prepare(`
    SELECT a.id, a.mode, a.at, a.minutes,
      CASE WHEN n.attendance_id IS NULL THEN a.source ELSE 'manual' END AS source
    FROM attendance a LEFT JOIN attendance_owner_notes n ON n.attendance_id = a.id
    WHERE a.employee_id = ? ORDER BY a.sequence DESC LIMIT 1
  `).get(employeeId) as PassEvent | undefined) ?? null;
}

export function readLatest(employeeId: string) {
  return withDatabase((db) => latestForEmployee(db, employeeId));
}

function insertAttendance(
  db: DatabaseSync, employeeId: string, mode: Mode, source: Source, at: Date, latest: PassEvent | null,
): PassEvent {
  const minutes = mode === "out" && latest
    ? Math.max(0, Math.floor((at.getTime() - Date.parse(latest.at)) / 60_000))
    : null;
  const event = { id: randomUUID(), mode, at: at.toISOString(), source, minutes };
  db.prepare("INSERT INTO attendance (id, employee_id, mode, at, source, minutes) VALUES (?, ?, ?, ?, ?, ?)")
    .run(event.id, employeeId, event.mode, event.at, event.source, event.minutes);
  return event;
}

export function recordPass(employeeId: string, mode: Mode, source: Source, expectedLatestId: string | null) {
  return withDatabase((db) => inTransaction(db, () => {
    const employee = db.prepare("SELECT active FROM employees WHERE id = ?").get(employeeId);
    if (employee?.active !== 1) return { inactive: true as const };

    const latest = latestForEmployee(db, employeeId);
    if (expectedLatestId !== (latest?.id ?? null) || mode !== nextPassMode(latest)) {
      return { latest, error: "Статус изменился. Проверьте актуальную отметку." };
    }

    const now = new Date();
    if (latest && now < new Date(latest.at)) return { latest, error: "Время сервера раньше последней отметки." };
    return { event: insertAttendance(db, employeeId, mode, source, now, latest) };
  }));
}

function employeeState(db: DatabaseSync, companyId: string, employeeId: string) {
  const employee = db.prepare("SELECT active FROM employees WHERE company_id = ? AND id = ?").get(companyId, employeeId);
  return employee ? { active: employee.active === 1, latest: latestForEmployee(db, employeeId) } : null;
}

export function readEmployeeState(companyId: string, employeeId: string) {
  return withDatabase((db) => employeeState(db, companyId, employeeId));
}

export function recordManualPass(input: {
  companyId: string; ownerId: string; employeeId: string; at: Date; reason: string;
  mode: Mode; expectedLatestId: string | null;
}) {
  return withDatabase((db) => inTransaction(db, () => {
    const { companyId, employeeId, mode, expectedLatestId, at, reason, ownerId } = input;
    const state = employeeState(db, companyId, employeeId);
    if (!state) return { status: 404, error: "Сотрудник не найден." } as const;
    const { latest, active } = state;
    if (expectedLatestId !== (latest?.id ?? null) || mode !== nextPassMode(latest)) {
      return { status: 409, error: "Появилась новая отметка. Проверьте обновлённый статус." } as const;
    }
    if (!active && mode === "in") return { status: 409, error: "Сотрудник отключён. Можно закрыть только ещё открытый выход." } as const;
    const now = new Date();
    if (at > now || (latest && at < new Date(latest.at))) {
      return { status: 422, error: "Время должно быть не раньше последней отметки и не позже текущего момента." } as const;
    }

    // Keep the existing source constraint for employee marks. The linked note identifies manual rows.
    const event = insertAttendance(db, employeeId, mode, "computer", at, latest);
    db.prepare("INSERT INTO attendance_owner_notes (attendance_id, owner_id, reason, created_at) VALUES (?, ?, ?, ?)")
      .run(event.id, ownerId, reason, now.toISOString());
    return { status: 201, event: { ...event, source: "manual" as const } } as const;
  }));
}
