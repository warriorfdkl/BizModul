"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownToLine, ListFilter, Plus } from "lucide-react";
import { ManualAttendance } from "./manual-attendance";
import { formatDuration, formatEventTime, modeLabel, sourceLabel, type Employee, type JournalEntry } from "./model";

export function WorkJournal({ employees }: { employees: Employee[] }) {
  const [filters, setFilters] = useState({ employee: "", from: "", through: "" });
  const [rangeInvalid, setRangeInvalid] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [revision, setRevision] = useState(0);
  const [saved, setSaved] = useState(false);
  const [snapshot, setSnapshot] = useState<{ query: string; entries: JournalEntry[] } | null>(null);
  const [error, setError] = useState("");
  const query = new URLSearchParams(filters).toString();
  const events = snapshot?.query === query ? snapshot.entries : null;

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const next = {
      employee: String(values.get("employee") ?? ""),
      from: String(values.get("from") ?? ""),
      through: String(values.get("through") ?? ""),
    };
    const invalid = !!(next.from && next.through && next.from > next.through);
    setRangeInvalid(invalid);
    if (!invalid) {
      setError("");
      setFilters(next);
    }
  }

  useEffect(() => {
    let active = true;
    let updating = false;
    const controller = new AbortController();
    async function refresh() {
      if (updating || document.visibilityState === "hidden") return;
      updating = true;
      try {
        const response = await fetch("/api/pass?" + query, {
          cache: "no-store", signal: controller.signal,
        });
        if (response.status === 401) {
          if (active) setError("Сеанс владельца завершён. Обновите страницу для входа.");
          return;
        }
        if (!response.ok) throw new Error("Could not read the journal");
        const { events }: { events: JournalEntry[] } = await response.json();
        if (active) {
          setSnapshot({ query, entries: events });
          setError("");
        }
      } catch {
        if (active) setError("Не удалось обновить журнал. Повторяем подключение.");
      } finally {
        updating = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 4000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [query, revision]);

  return (
    <div className="pass-admin-stack">
      <section className="pass-glass pass-admin-card" aria-label="Ручная отметка">
        <button type="button" className="glass-button" aria-expanded={manualOpen} onClick={() => {
          setSaved(false);
          setManualOpen(!manualOpen);
        }} disabled={employees.length === 0}><Plus /> Пропущенная отметка</button>
        {saved && <p role="status">Отметка сохранена в журнале.</p>}
        {manualOpen && <>
          <p>Добавьте следующий вход или выход с фактическим временем. Более ранние записи остаются в журнале.</p>
          <ManualAttendance employees={employees} initialEmployee={filters.employee} onSaved={() => {
            setManualOpen(false);
            setSaved(true);
            setRevision((value) => value + 1);
          }} />
        </>}
      </section>
      <section className="pass-glass pass-admin-card" aria-label="Записи журнала">
        <form className="pass-journal-tools" onSubmit={applyFilters}>
          <label>Сотрудник
            <select name="employee">
              <option value="">Все сотрудники</option>
              {employees.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
            </select>
          </label>
          <label>С даты <input name="from" type="date" /></label>
          <label>По дату <input name="through" type="date" /></label>
          <button type="submit" className="glass-button"><ListFilter /> Применить</button>
          <a className="glass-button" href={"/api/pass/export?" + query}><ArrowDownToLine /> Скачать CSV</a>
        </form>
        {rangeInvalid ? <p role="alert">Конец периода должен быть не раньше начала.</p> : error && <p role="status">{error}</p>}
        {!events && !error && <p role="status">Загружаем журнал…</p>}
        {events?.length === 0 && <p>{filters.employee || filters.from || filters.through ? "Нет отметок по выбранным фильтрам." : "Пока нет отметок."}</p>}
        {!!events?.length && <div className="pass-table-wrap" tabIndex={0} role="region" aria-label="Таблица отметок">
          <table className="pass-table">
            <thead><tr><th>Сотрудник</th><th>Действие</th><th>Время (МСК)</th><th>Способ</th><th>Со входа</th><th>Примечание</th></tr></thead>
            <tbody>{events.map((event) => (
              <tr key={event.id}>
                <td>{event.employeeName}</td>
                <td><span className={`pass-event-label ${event.mode === "in" ? "entry" : ""}`}>{modeLabel[event.mode]}</span></td>
                <td><time dateTime={event.at}>{formatEventTime(event.at)}</time></td>
                <td>{sourceLabel[event.source]}</td>
                <td>{event.minutes === null ? "—" : formatDuration(event.minutes)}</td>
                <td className="pass-note-cell">{event.note ?? "—"}{event.recordedAt &&
                  <small>Внесено {formatEventTime(event.recordedAt)} МСК</small>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>}
      </section>
    </div>
  );
}
