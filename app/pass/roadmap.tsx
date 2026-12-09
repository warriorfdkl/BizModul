import Link from "next/link";
import { BarChart3, CalendarClock, CalendarDays, ContactRound, Layers3, UsersRound } from "lucide-react";

export const roadmapModules = [
  { id: "team", title: "Персонал", icon: UsersRound, description: "Карточки сотрудников, отделы и распределение ролей.",
    columns: ["Сотрудник", "Отдел", "Роль"], rows: [["Имя сотрудника", "Операции", "Специалист"], ["Имя руководителя", "Операции", "Руководитель"]] },
  { id: "shifts", title: "Графики", icon: CalendarClock, description: "Планирование смен, выходных и отпусков.",
    columns: ["Команда", "Понедельник", "Вторник"], rows: [["Первая смена", "09:00–18:00", "09:00–18:00"], ["Вторая смена", "12:00–21:00", "Выходной"]] },
  { id: "booking", title: "Запись", icon: CalendarDays, description: "Календарь бронирований с услугами и свободными окнами.",
    columns: ["Время", "Услуга", "Статус"], rows: [["10:00", "Консультация", "Забронировано"], ["11:30", "Консультация", "Свободно"]] },
  { id: "crm", title: "CRM", icon: ContactRound, description: "Клиенты, история общения и этапы сделок.",
    columns: ["Клиент", "Этап", "Следующее действие"], rows: [["Новый клиент", "В работе", "Назначить встречу"], ["Постоянный клиент", "Предложение", "Отправить смету"]] },
  { id: "finance", title: "Финансы", icon: Layers3, description: "Доходы, расходы и отчёты по направлениям.",
    columns: ["Категория", "Тип", "Сумма"], rows: [["Продажи", "Доход", "120 000 ₽"], ["Аренда", "Расход", "35 000 ₽"]] },
  { id: "analytics", title: "Аналитика", icon: BarChart3, description: "Показатели команды, продаж и загрузки в одном обзоре.",
    columns: ["Показатель", "За неделю", "Динамика"], rows: [["Посещения", "18", "+3"], ["Записи", "24", "+6"]] },
] as const;

export function Roadmap({ selected }: { selected?: string }) {
  const module = roadmapModules.find((item) => item.id === selected) ?? roadmapModules[0];
  const Icon = module.icon;
  return (
    <div className="pass-roadmap">
      <nav className="pass-roadmap-tabs" aria-label="Будущие модули">
        {roadmapModules.map((item) => (
          <Link className="glass-button" key={item.id} aria-current={module.id === item.id ? "page" : undefined}
            href={`/pass?view=roadmap&module=${item.id}`} scroll={false}>{item.title}</Link>
        ))}
      </nav>
      <section key={module.id} className="pass-glass pass-admin-card" aria-label={`Эскиз модуля «${module.title}»`}>
        <div className="pass-roadmap-heading">
          <span className="pass-event-icon"><Icon /></span>
          <h2>{module.title}</h2><span className="pass-badge">Скоро</span>
        </div>
        <p>{module.description}</p>
        <figure className="pass-roadmap-preview">
          <figcaption>Эскиз · условные данные</figcaption>
          <div className="pass-table-wrap">
            <table className="pass-table">
              <thead><tr>{module.columns.map((label) => <th key={label}>{label}</th>)}</tr></thead>
              <tbody>{module.rows.map((row) => <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </figure>
      </section>
    </div>
  );
}
