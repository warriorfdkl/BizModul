"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { passDeskPath } from "./pass/model";
import { Brand } from "./brand";
import {
  ArrowDown, ArrowRight, BarChart3, Bell, CalendarDays, Check, ChevronDown,
  CircleHelp, Clock3, ContactRound, House, Layers3, MapPin, Menu, Plus,
  QrCode, ScanLine, ShieldCheck, UsersRound, X,
} from "lucide-react";

const modules = [
  { id: "time", title: "Учёт времени", icon: QrCode, description: "История входов и выходов, смены и сводка рабочего времени." },
  { id: "team", title: "Персонал", icon: UsersRound, description: "Профили сотрудников, роли и рабочие графики." },
  { id: "booking", title: "Запись и бронирование", icon: CalendarDays, description: "Календарь записей, свободные слоты и бронирование услуг." },
  { id: "crm", title: "CRM", icon: ContactRound, description: "Карточки клиентов, история общения и сделки." },
  { id: "finance", title: "Финансы", icon: Layers3, description: "Доходы, расходы и финансовые отчёты компании." },
  { id: "analytics", title: "Аналитика", icon: BarChart3, description: "Обзор показателей и динамики по модулям." },
];

const sidebar = [
  { icon: House, title: "Обзор" },
  { icon: UsersRound, title: "Сотрудники" },
  { icon: CalendarDays, title: "График" },
  { icon: MapPin, title: "Посещения" },
  { icon: ContactRound, title: "Клиенты" },
  { icon: Layers3, title: "Финансы" },
];

const metrics = [
  { icon: UsersRound, title: "Сотрудники", value: "24", change: "+2 за неделю", color: "mint" },
  { icon: Clock3, title: "Отработано", value: "384 ч", change: "+12%", color: "blue" },
  { icon: ShieldCheck, title: "Посещаемость", value: "98%", change: "+3%", color: "mint" },
  { icon: BarChart3, title: "Выручка", value: "1 240 000 ₽", change: "+18%", color: "violet" },
];

const exampleEvents = [
  { name: "Мария Петрова", initials: "МП", time: "09:04" },
  { name: "Алексей Ким", initials: "АК", time: "08:58" },
];

function Dashboard() {
  return (
    <figure className="dashboard-figure" aria-label="Предпросмотр панели BizModul" data-motion-reveal>
      <div className="dashboard-stage">
        <div className="dashboard">
          <aside className="dashboard-sidebar" aria-label="Пример меню кабинета">
            <Brand linked={false} />
            <ul>
              {sidebar.map(({ icon: Icon, title }) => (
                <li key={title}><Icon aria-hidden="true" />{title}</li>
              ))}
            </ul>
          </aside>
          <div className="dashboard-content">
            <div className="dashboard-header">
              <h2>Обзор компании</h2>
              <div className="dashboard-controls">
                <span>Последние 7 дней <ChevronDown /></span>
                <span className="dashboard-bell"><Bell /></span>
                <span><b>А</b> Администратор <ChevronDown /></span>
              </div>
            </div>
            <div className="metric-grid">
              {metrics.map(({ icon: Icon, title, value, change, color }) => (
                <div className="metric" key={title}>
                  <span className={`metric-icon ${color}`}><Icon aria-hidden="true" /></span>
                  <div><span className="metric-name">{title}</span><strong>{value}</strong><small>{change}</small></div>
                </div>
              ))}
            </div>
            <div className="dashboard-lower">
              <div className="dashboard-card">
                <h3>Посещаемость по дням</h3>
                <div className="chart" role="img" aria-label="Пример недельного графика посещаемости">
                  {[48, 69, 87, 87, 97, 87, 86].map((height, index) => (
                    <span className="chart-column" key={index}>
                      <i style={{ height: `${height}%` }} />
                      <span>{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][index]}</span>
                    </span>
                  ))}
                </div>
              </div>
              <div className="dashboard-card quick-actions">
                <h3>Быстрые действия</h3>
                <span><Plus /> Добавить сотрудника</span>
                <Link href={passDeskPath}><QrCode /> QR-проходная</Link>
                <span><BarChart3 /> Открыть сводку</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption>Предпросмотр кабинета · пример данных</figcaption>
    </figure>
  );
}

function Demo({ qrPath, qrSize }: { qrPath: string; qrSize: number }) {
  const [checkedIn, setCheckedIn] = useState(false);
  const events = checkedIn
    ? [{ name: "Демо-сотрудник", initials: "ДС", time: "Сейчас" }, ...exampleEvents]
    : exampleEvents;

  return (
    <section className="demo-section section-wrap" id="demo">
      <div className="demo-intro" data-motion-reveal>
        <span className="section-label"><ScanLine /> Интерактивное QR-демо</span>
        <h2>Проход за секунду.</h2>
        <p>Посмотрите, как отметка у входа появляется в журнале посещений.</p>
        <div className="demo-caveat"><CircleHelp /> Симуляция на условных данных. Проходная не подключена.</div>
      </div>
      <div className="demo-glass" data-motion-reveal>
        <div className="demo-summary">
          <div><span>Сегодня в офисе</span><strong aria-live="polite"><span key={String(checkedIn)} data-motion-value>{checkedIn ? 19 : 18}</span><small> из 24</small></strong></div>
          <div className="demo-qr" title="Код содержит только демонстрационную метку">
            <svg viewBox={`-4 -4 ${qrSize + 8} ${qrSize + 8}`} role="img" aria-label="Пример QR-кода для прохода">
              <path d={qrPath} />
            </svg>
          </div>
        </div>
        <div className="demo-progress" aria-hidden="true"><i style={{ width: checkedIn ? "79.17%" : "75%" }} /></div>
        <h3>Журнал проходов</h3>
        <ul className="event-list">
          {events.map(({ name, initials, time }) => (
            <li key={name}><span className="event-avatar">{initials}</span><strong>{name}</strong><time>{time}</time><span className="event-state"><Check /> Вход</span></li>
          ))}
        </ul>
        <button type="button" className="glass-button demo-button" onClick={() => setCheckedIn(!checkedIn)}>
          {checkedIn ? "Сбросить демо" : "Сымитировать проход"} <ArrowRight />
        </button>
      </div>
    </section>
  );
}

export function Landing({ qrPath, qrSize }: { qrPath: string; qrSize: number }) {
  const [menu, setMenu] = useState(false);
  const [dropdown, setDropdown] = useState<"features" | "solutions" | null>(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-motion-seen", "");
        observer.unobserve(entry.target);
      }
    }, { threshold: .04 });

    document.querySelectorAll("[data-motion-reveal]").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  function closeMenu() {
    setMenu(false);
    setDropdown(null);
  }

  return (
    <>
      <div className="hero-surface" id="top">
        <div className="glass-background" aria-hidden="true">
          <i className="glass-sweep sweep-left" /><i className="glass-sweep sweep-top" /><i className="glass-sweep sweep-right" />
        </div>
        <header className="site-header">
          <Brand />
          <button type="button" className="glass-button mobile-menu" aria-label={menu ? "Закрыть меню" : "Открыть меню"} aria-expanded={menu} aria-controls="header-navigation" onClick={() => menu ? closeMenu() : setMenu(true)}>
            {menu ? <X /> : <Menu />}
          </button>
          <div id="header-navigation" className={`header-navigation${menu ? " is-open" : ""}`} onKeyDown={(event) => {
            if (event.key === "Escape") closeMenu();
          }}>
            <nav aria-label="Главная навигация" className="main-nav">
              <div className="nav-group">
                <button type="button" aria-expanded={dropdown === "features"} aria-controls="nav-features" onClick={() => setDropdown(dropdown === "features" ? null : "features")}>Возможности <ChevronDown /></button>
                <div id="nav-features" className="nav-dropdown" hidden={dropdown !== "features"}>
                  <a href="#platform" onClick={closeMenu}>О возможностях</a>
                  <a href="#demo" onClick={closeMenu}>QR-демо</a>
                </div>
              </div>
              <div className="nav-group">
                <button type="button" aria-expanded={dropdown === "solutions"} aria-controls="nav-solutions" onClick={() => setDropdown(dropdown === "solutions" ? null : "solutions")}>Решения <ChevronDown /></button>
                <div id="nav-solutions" className="nav-dropdown" hidden={dropdown !== "solutions"}>
                  <a href="#modules" onClick={closeMenu}>Будущие модули</a>
                  <Link href={passDeskPath} onClick={closeMenu}>QR-проходная</Link>
                </div>
              </div>
              <a href="#pricing" onClick={closeMenu}>Тарифы</a>
              <a href="#about" onClick={closeMenu}>О компании</a>
            </nav>
            <div className="header-actions">
              <Link className="glass-button" href="/pass" onClick={closeMenu}>Войти</Link>
              <Link className="dark-button" href="/pass?auth=register" onClick={closeMenu}>Попробовать бесплатно</Link>
            </div>
          </div>
        </header>
        <section className="hero" aria-labelledby="main-heading">
          <span className="hero-badge">Бизнес-платформа нового поколения</span>
          <h1 id="main-heading">Весь бизнес.<br /><span>Одна система.</span></h1>
          <p>Модульная платформа для управления командой, клиентами,<br className="desktop-break" /> процессами и финансами. Начните со знакомства с QR-учётом.</p>
          <div className="hero-actions">
            <Link className="dark-button" href="/pass?auth=register">Попробовать бесплатно <ArrowRight /></Link>
            <a className="glass-button" href="#platform">Посмотреть возможности</a>
          </div>
          <ul className="hero-modules" aria-label="Направления развития BizModul">
            {modules.map(({ id, icon: Icon, title }) => (
              <li key={id}><a href={`#module-${id}`}><Icon aria-hidden="true" />{title}</a></li>
            ))}
          </ul>
          <Dashboard />
        </section>
      </div>

      <main>
        <section className="platform-section section-wrap" id="platform" data-motion-reveal>
          <div>
            <span className="section-label"><Layers3 /> Возможности платформы</span>
            <h2>Команда и процессы<br />в одном месте.</h2>
          </div>
          <div>
            <p>BizModul задуман как единое рабочее пространство. Первый сценарий, который можно попробовать прямо сейчас, — отметка посещения через QR.</p>
            <a className="text-link" href="#demo">Перейти к QR-демо <ArrowDown /></a>
          </div>
        </section>
        <Demo qrPath={qrPath} qrSize={qrSize} />
        <div className="section-wrap pass-launch" data-motion-reveal>
          <Link className="glass-button" href={passDeskPath}><QrCode /> Открыть QR-проходную <ArrowRight /></Link>
        </div>
        <section className="modules-section section-wrap" id="modules">
          <span className="section-label"><Layers3 /> В планах</span>
          <h2>Будущие модули</h2>
          <div className="module-grid" data-motion-reveal>
            {modules.map(({ id, icon: Icon, title, description }) => (
              <article key={id} id={`module-${id}`} className="module-card">
                <Icon aria-hidden="true" /><h3>{title}</h3><p>{description}</p>
              </article>
            ))}
          </div>
        </section>
        <div className="info-grid section-wrap" data-motion-reveal>
          <section className="info-card" id="pricing">
            <h2>Тарифы</h2>
            <p>Условия подключения объявим ближе к запуску. QR-демо доступно бесплатно.</p>
            <a className="text-link" href="#demo">Открыть демо <ArrowRight /></a>
          </section>
          <section className="info-card" id="about">
            <h2>О BizModul</h2>
            <p>Мы разрабатываем платформу для команд, которым нужен общий обзор ежедневной работы.</p>
            <a className="text-link" href="#modules">Посмотреть планы <ArrowRight /></a>
          </section>
        </div>
      </main>

      <footer className="site-footer section-wrap" data-motion-reveal><Brand /><span>Весь бизнес. Одна система.</span></footer>
    </>
  );
}
