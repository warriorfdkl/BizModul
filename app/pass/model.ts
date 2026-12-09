export type Mode = "in" | "out";

export const modeLabel: Record<Mode, string> = { in: "Вход", out: "Выход" };

export const qrScanPath = "/pass/scan?from=qr";
export const passDeskPath = "/pass?view=desk";
export function companyScanPath(id: string, fromQr = false) {
  return `/pass/scan?company=${id}${fromQr ? "&from=qr" : ""}`;
}

export function isCompanyId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{32}$/.test(id);
}
export type Source = "qr" | "computer";
export type Role = "owner" | "employee";
export const sourceLabel: Record<PassEvent["source"], string> = { qr: "QR", computer: "Компьютер", manual: "Вручную" };

export interface PassEvent {
  id: string;
  mode: Mode;
  at: string;
  source: Source | "manual";
  minutes: number | null;
}

export interface JournalEntry extends PassEvent {
  employeeId: string;
  employeeName: string;
  note: string | null;
  recordedAt: string | null;
}

export interface Employee {
  id: string;
  name: string;
  active: boolean;
  inside: boolean;
}

export function nextPassMode(latest: PassEvent | null) {
  return latest?.mode === "in" ? "out" : "in";
}

export function isMode(value: unknown): value is Mode {
  return value === "in" || value === "out";
}

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Europe/Moscow",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatEventTime(at: string) {
  return dateFormat.format(new Date(at));
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} ч ${minutes % 60} мин` : `${minutes} мин`;
}
