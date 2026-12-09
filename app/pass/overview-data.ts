import { withDatabase } from "./database";
import { moscowInput, parseMoscowMinute } from "./journal-dates";
import type { PassEvent } from "./model";

type AttendanceSource = PassEvent["source"];
type OverviewPeriod = 7 | 30;

const dayMs = 86_400_000;

function isAttendanceSource(value: unknown): value is AttendanceSource {
  return value === "qr" || value === "computer" || value === "manual";
}

export function readOverview(companyId: string, period: OverviewPeriod, now = new Date()) {
  const today = moscowInput(now).slice(0, 10);
  const midnight = parseMoscowMinute(today + "T00:00");
  if (!midnight) throw new Error("Could not resolve the Moscow day boundary");
  const start = new Date(midnight.getTime() - (period - 1) * dayMs);
  const firstDay = moscowInput(start).slice(0, 10);
  const days = Array.from({ length: period }, (_, index) => {
    const date = new Date(start.getTime() + index * dayMs);
    return { day: moscowInput(date).slice(0, 10), entries: 0, exits: 0, minutes: 0 };
  });
  const daily = new Map(days.map((day) => [day.day, day]));
  const sources: Record<AttendanceSource, number> = { qr: 0, computer: 0, manual: 0 };

  withDatabase((db) => {
    const rows = db.prepare(`
      SELECT strftime('%Y-%m-%d', a.at, '+3 hours') AS day,
        CASE WHEN n.attendance_id IS NULL THEN a.source ELSE 'manual' END AS source,
        SUM(a.mode = 'in') AS entries, SUM(a.mode = 'out') AS exits,
        COALESCE(SUM(CASE WHEN a.mode = 'out' THEN a.minutes ELSE 0 END), 0) AS minutes
      FROM attendance a
      JOIN employees e ON e.id = a.employee_id
      LEFT JOIN attendance_owner_notes n ON n.attendance_id = a.id
      WHERE e.company_id = ? AND a.at >= ? AND a.at <= ?
      GROUP BY 1, 2
    `).all(companyId, start.toISOString(), now.toISOString());

    for (const row of rows) {
      const current = daily.get(String(row.day));
      if (!current || !isAttendanceSource(row.source)) continue;
      current.entries += Number(row.entries);
      current.exits += Number(row.exits);
      current.minutes += Number(row.minutes);
      sources[row.source] += Number(row.entries) + Number(row.exits);
    }
  });

  return {
    period, today, firstDay, days, sources,
    entriesToday: days[days.length - 1].entries,
    minutesTotal: days.reduce((sum, day) => sum + day.minutes, 0),
  };
}

export type OverviewData = ReturnType<typeof readOverview>;
