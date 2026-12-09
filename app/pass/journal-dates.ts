const moscowParts = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Moscow",
  year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23",
});

export function moscowInput(instant: Date) {
  const parts: Record<string, string> = Object.fromEntries(moscowParts.formatToParts(instant)
    .map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

export function parseMoscowMinute(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const instant = new Date(value + ":00+03:00");
  return Number.isFinite(instant.getTime()) && moscowInput(instant) === value ? instant : null;
}

export interface JournalFilters {
  employee: string | null;
  from: string | null;
  until: string | null;
}

export function parseJournalFilters(params: URLSearchParams): JournalFilters | null {
  const from = params.get("from") || "";
  const through = params.get("through") || "";
  const employee = params.get("employee") || null;
  const parseDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day)
    ? parseMoscowMinute(day + "T00:00") : null;
  const first = from ? parseDay(from) : null;
  const last = through ? parseDay(through) : null;

  if ((from && !first) || (through && !last) || (first && last && first > last)) return null;
  const endOfDay = last ? new Date(last.getTime() + 86_399_999).toISOString() : null;
  return { employee, from: first?.toISOString() ?? null, until: endOfDay };
}
