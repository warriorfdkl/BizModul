import Link from "next/link";
import { ArrowUpRight, ClipboardList, LayoutDashboard, Layers3, QrCode, UsersRound } from "lucide-react";
import { SignOutButton } from "./access-form";
import { EmployeesPanel } from "./employees-panel";
import { WorkJournal } from "./work-journal";
import { PassOptions } from "./pass-options";
import { Roadmap } from "./roadmap";
import { CompanyOverview } from "./company-overview";
import { readOverview } from "./overview-data";
import { passDeskPath, type Employee } from "./model";

const views = {
  overview: { title: "Обзор", description: "Сводка по посещениям и будущим модулям компании.", href: "/pass", icon: LayoutDashboard },
  desk: { title: "QR-проходная", description: "Разместите общий QR или откройте ссылку для отметки с компьютера.", href: passDeskPath, icon: QrCode },
  employees: { title: "Сотрудники", description: "Добавляйте сотрудников и выдавайте персональные коды для отметки.", href: "/pass?view=employees", icon: UsersRound },
  journal: { title: "Журнал проходов", description: "На странице — до 200 свежих отметок. В CSV попадут все записи по выбранным фильтрам.", href: "/pass?view=journal", icon: ClipboardList },
  roadmap: { title: "Будущие модули", description: "Эскизы разделов, которые планируем добавить в BizModul.", href: "/pass?view=roadmap", icon: Layers3 },
};

export function PassDesk({ view, company, companyId, shareOrigin, employees, module, period }: {
  view: keyof typeof views;
  company: string;
  companyId: string;
  shareOrigin: string;
  employees: Employee[];
  module?: string;
  period: 7 | 30;
}) {
  const active = employees.filter((person) => person.active);
  const inside = active.filter((person) => person.inside);
  const { title, description } = views[view];

  return (
    <div className="pass-layout">
      <nav className="pass-nav pass-glass" aria-label="Меню владельца">
        <span className="pass-nav-label">Кабинет владельца</span>
        {Object.entries(views).map(([id, { title, icon: Icon, href }]) => (
          <Link key={id} href={href} aria-current={view === id ? "page" : undefined}><Icon /> {title}</Link>
        ))}
      </nav>
      <main className="pass-main">
        <div className="pass-intro pass-owner-intro">
          <div><span className="pass-badge">{company}</span><h1>{title}</h1><p>{description}</p></div>
          <SignOutButton role="owner" />
        </div>
        {view === "overview" && <CompanyOverview key={period} data={readOverview(companyId, period)}
          employees={active.length} present={inside.length} />}
        {view === "employees" && <EmployeesPanel employees={employees} />}
        {view === "journal" && <WorkJournal employees={employees} />}
        {view === "roadmap" && <Roadmap selected={module} />}
        {view === "desk" && <>
          <PassOptions shareOrigin={shareOrigin} companyId={companyId} />
          <div className="pass-glass pass-admin-card pass-overview">
            <div><span>Активных сотрудников</span><strong>{active.length}</strong></div>
            <div><span>Сейчас по журналу на работе</span><strong>{inside.length}</strong></div>
            <Link href="/pass?view=employees" className="text-link">Управлять сотрудниками <ArrowUpRight /></Link>
          </div>
        </>}
      </main>
    </div>
  );
}
