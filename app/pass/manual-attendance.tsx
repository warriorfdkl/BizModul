"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { PassRequestError, postPass } from "./client-api";
import { moscowInput } from "./journal-dates";
import { formatEventTime, modeLabel, nextPassMode, type Employee, type PassEvent } from "./model";

type EmployeeState = { active: boolean; latest: PassEvent | null };

export function ManualAttendance({ employees, initialEmployee, onSaved }: {
  employees: Employee[]; initialEmployee: string; onSaved: () => void;
}) {
  const [employee, setEmployee] = useState(initialEmployee);
  const [status, setStatus] = useState<{ employee: string; data: EmployeeState } | null>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const data = status?.employee === employee ? status.data : null;
  const mode = data ? nextPassMode(data.latest) : null;
  const allowed = data && (data.active || mode === "out");

  useEffect(() => {
    if (!employee) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch("/api/pass/manual?employee=" + encodeURIComponent(employee), {
          cache: "no-store", signal: controller.signal,
        });
        if (!response.ok) throw new Error(response.status === 401 ? "Войдите как владелец." : "Не удалось получить статус сотрудника.");
        const next: EmployeeState = await response.json();
        if (!controller.signal.aborted) setStatus({ employee, data: next });
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Не удалось получить статус.");
      }
    })();
    return () => controller.abort();
  }, [employee, revision]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || !allowed || !mode || pending) return;
    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      await postPass("/api/pass/manual", {
        employeeId: employee, mode, at: fields.get("at"), reason: fields.get("reason"),
        expectedLatestId: data.latest?.id ?? null,
      });
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось сохранить отметку.");
      if (failure instanceof PassRequestError && failure.status === 409) {
        setStatus(null);
        setRevision((value) => value + 1);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="pass-form pass-manual-form" onSubmit={save}>
      <label>Для сотрудника
        <select value={employee} disabled={pending} onChange={(event) => {
          setEmployee(event.target.value);
          setStatus(null);
          setError("");
        }}>
          <option value="">Выберите сотрудника</option>
          {employees.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
        </select>
      </label>
      {employee && !data && !error && <p role="status">Загружаем последнюю отметку…</p>}
      {data && <p className="pass-manual-status">
        {data.latest ? `Последняя отметка: ${modeLabel[data.latest.mode].toLowerCase()} · ${formatEventTime(data.latest.at)} МСК.` : "У сотрудника пока нет отметок."}
        {!allowed && " Доступ сотрудника отключён."}
      </p>}
      {allowed && <>
        <label>Дата и время пропущенной отметки (МСК)
          <input type="datetime-local" name="at" max={moscowInput(new Date())}
            defaultValue={moscowInput(new Date())} required />
        </label>
        <label>Причина
          <textarea name="reason" placeholder="Например, сотрудник забыл отметить выход" minLength={3} maxLength={240} rows={2} required />
        </label>
        <button type="submit" className="dark-button" disabled={pending}><Plus /> {pending
          ? "Сохраняем…" : `Добавить ${mode ? modeLabel[mode].toLowerCase() : "отметку"}`}</button>
      </>}
      {error && <p role="alert" className="pass-scan-error">{error}</p>}
    </form>
  );
}
