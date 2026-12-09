"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
import { postPass } from "./client-api";
import type { Employee } from "./model";

export function EmployeesPanel({ employees: initial }: { employees: Employee[] }) {
  const [employees, setEmployees] = useState(initial);
  const [issued, setIssued] = useState<{ name: string; code: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function update(action: "create" | "rotate" | "deactivate" | "activate", name: string, id?: string) {
    setPending(true);
    setError("");
    try {
      const result = await postPass<{ employees: Employee[]; code?: string }>("/api/pass/employees", { action, name, id });
      setEmployees(result.employees);
      setIssued(result.code ? { name, code: result.code } : null);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось обновить сотрудника.");
      return false;
    } finally {
      setPending(false);
    }
  }

  async function addEmployee(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    if (await update("create", name)) form.reset();
  }

  return (
    <div className="pass-admin-stack">
      <section className="pass-glass pass-admin-card" aria-label="Добавить сотрудника">
        <form className="pass-form pass-add-form" onSubmit={addEmployee}>
          <label>Имя сотрудника<input name="name" required minLength={2} maxLength={100} placeholder="Имя и фамилия" /></label>
          <button type="submit" className="dark-button" disabled={pending}><Plus /> Добавить</button>
        </form>
        {error && <p role="alert" className="pass-scan-error">{error}</p>}
        {issued && (
          <div className="pass-issued" role="status">
            <label>Персональный код для {issued.name}
              <input aria-label="Выданный персональный код" value={issued.code} readOnly onFocus={(event) => event.currentTarget.select()} />
            </label>
            <p>Передайте код сотруднику лично. После закрытия страницы код можно только перевыпустить.</p>
            <button type="button" className="glass-button" onClick={() => setIssued(null)}>Скрыть код</button>
          </div>
        )}
      </section>
      <section className="pass-glass pass-admin-card" aria-label="Список сотрудников">
        {employees.length === 0 ? <p>Здесь появятся сотрудники, которым вы выдали доступ.</p> : (
          <ul className="pass-employee-list">
            {employees.map((employee) => (
              <li key={employee.id}>
                <div><strong>{employee.name}</strong><small>{employee.active ? "Доступ активен" : "Доступ отключён"}</small></div>
                <div className="pass-employee-actions">
                  {employee.active ? (
                    <>
                      <button type="button" className="glass-button" disabled={pending} onClick={() => {
                        if (confirm("Старый код и текущий сеанс перестанут работать. Выдать новый код?")) {
                          void update("rotate", employee.name, employee.id);
                        }
                      }}>Новый код</button>
                      <button type="button" className="glass-button" disabled={pending} onClick={() => {
                        if (confirm("Отключить сотруднику вход в проходную? Его отметки останутся в журнале.")) {
                          void update("deactivate", employee.name, employee.id);
                        }
                      }}>Отключить</button>
                    </>
                  ) : <button type="button" className="glass-button" disabled={pending}
                    onClick={() => update("activate", employee.name, employee.id)}>Включить и выдать код</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
