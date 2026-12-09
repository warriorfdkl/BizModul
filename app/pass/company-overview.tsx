import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Clock3, MapPin, Timer, UsersRound } from "lucide-react";
import { formatDuration, passDeskPath, sourceLabel } from "./model";
import type { OverviewData } from "./overview-data";
import { roadmapModules } from "./roadmap";

const shortDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
const displayDay = (day: string) => shortDate.format(new Date(day + "T12:00:00Z"));

type Column = { day: string; values: number[] };
type Series = { label: string; tone: "blue" | "cyan" | "violet" };

function DailyChart({ title, description, columns, series, empty, time = false }: {
  title: string; description: string; columns: Column[]; series: Series[]; empty: string; time?: boolean;
}) {
  const maximum = Math.max(0, ...columns.flatMap((column) => column.values));
  const unit = time ? 15 : 1;
  const step = Math.max(1, Math.ceil(maximum / (unit * 4))) * unit;
  const scale = step * 4;
  const valueLabel = (value: number) => time ? formatDuration(value) : String(value);
  const showDay = (index: number) => columns.length <= 7 || [0, 6, 12, 18, 24, 29].includes(index);

  return (
    <figure className="bm-overview-card pass-glass bm-daily-chart">
      <figcaption className="bm-card-heading"><h3>{title}</h3><p>{description}</p></figcaption>
      {series.length > 1 && <div className="bm-chart-legend">
        {series.map((item) => <span key={item.label}><i className={`bm-dot tone-${item.tone}`} />{item.label}</span>)}
      </div>}
      <div className="bm-chart-frame" aria-hidden="true">
        <div className="bm-chart-axis">{[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{valueLabel(tick * step)}</span>)}</div>
        <div className="bm-chart-board" style={{ "--day-count": columns.length } as CSSProperties}>
          <div className="bm-chart-columns">
            {columns.map(({ day, values }) => (
              <div className="bm-chart-group" key={day}
                title={displayDay(day) + " · " + values.map((value, i) => `${series[i].label}: ${valueLabel(value)}`).join(" · ")}>
                {values.map((value, i) => value > 0 && <span key={series[i].label} className={`bm-chart-bar tone-${series[i].tone}`}
                  style={{ height: `${(value / scale) * 100}%` }} />)}
              </div>
            ))}
          </div>
          <div className="bm-chart-days">
            {columns.map(({ day }, index) => <span key={day}>{showDay(index) ? Number(day.slice(-2)) : ""}</span>)}
          </div>
        </div>
      </div>
      {maximum === 0 && <p className="bm-chart-empty">{empty}</p>}
      <details className="bm-chart-details">
        <summary>Данные по дням</summary>
        <div className="pass-table-wrap" tabIndex={0} role="region" aria-label={title}>
          <table className="pass-table">
            <thead><tr><th>Дата</th>{series.map((item) => <th key={item.label}>{item.label}</th>)}</tr></thead>
            <tbody>{columns.map(({ day, values }) => <tr key={day}>
              <td><time dateTime={day}>{displayDay(day)}</time></td>
              {values.map((value, i) => <td key={series[i].label}>{valueLabel(value)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

const breakdown = [
  { id: "qr", tone: "blue" },
  { id: "computer", tone: "cyan" },
  { id: "manual", tone: "violet" },
] as const;

function SourcesChart({ sources }: { sources: OverviewData["sources"] }) {
  const total = sources.qr + sources.computer + sources.manual;
  return (
    <figure className="bm-overview-card pass-glass bm-sources">
      <figcaption className="bm-card-heading"><h3>Способы отметки</h3><p>Все входы и выходы за период</p></figcaption>
      <div className="bm-sources-number">{total}<span>отметок</span></div>
      <div className="bm-sources-track" aria-hidden="true">
        {total > 0 && breakdown.map(({ id, tone }) => sources[id] > 0 &&
          <span key={id} className={`tone-${tone}`} style={{ flexGrow: sources[id] }} />)}
      </div>
      <ul className="bm-sources-list">
        {breakdown.map(({ id, tone }) => <li key={id}>
          <span><i className={`bm-dot tone-${tone}`} />{sourceLabel[id]}</span><strong>{sources[id]}</strong>
        </li>)}
      </ul>
    </figure>
  );
}

const previewCharts = {
  team: { title: "Состав команды", heights: [30, 42, 38, 63, 54, 74, 81, 92], tone: "blue" },
  shifts: { title: "Загрузка по сменам", heights: [54, 65, 78, 70, 88, 59, 38, 45], tone: "cyan" },
  booking: { title: "Записи по дням", heights: [28, 54, 68, 55, 74, 91, 83, 55], tone: "violet" },
  crm: { title: "Воронка сделок", heights: [90, 86, 79, 63, 58, 42, 36, 29], tone: "blue" },
  finance: { title: "Доходы и расходы", heights: [50, 42, 68, 55, 76, 62, 92, 75], tone: "cyan" },
  analytics: { title: "Динамика показателей", heights: [33, 44, 58, 55, 66, 75, 69, 92], tone: "violet" },
} as const;

function FutureCharts() {
  return (
    <section className="bm-overview-section" aria-labelledby="overview-future">
      <div className="bm-section-heading">
        <div><h2 id="overview-future">Будущие модули</h2><p>Какие графики появятся в обзоре по мере запуска разделов.</p></div>
      </div>
      <div className="bm-future-grid">
        {roadmapModules.map(({ id, title, icon: Icon }) => {
          const preview = previewCharts[id];
          return (
            <article key={id} className="bm-overview-card pass-glass bm-future-card">
              <div className="bm-future-heading"><span className="pass-event-icon"><Icon /></span><div><h3>{title}</h3><p>{preview.title}</p></div></div>
              <div className="bm-future-stage">
                <div className="bm-future-plot" aria-hidden="true">
                  {preview.heights.map((height, index) => <span key={index} className={`tone-${preview.tone}`} style={{ height: `${height}%` }} />)}
                </div>
                <span className="bm-in-progress"><Timer aria-hidden="true" /> В разработке</span>
              </div>
              <Link className="text-link" href={`/pass?view=roadmap&module=${id}`}>Что планируется <ArrowUpRight /></Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function CompanyOverview({ data, employees, present }: {
  data: OverviewData; employees: number; present: number;
}) {
  const { period, today, firstDay, days, sources, entriesToday, minutesTotal } = data;
  const metrics = [
    { title: "Сотрудники", value: String(employees), note: "С активным доступом", icon: UsersRound, tone: "blue" },
    { title: "На работе", value: String(present), note: "По последним отметкам", icon: MapPin, tone: "cyan" },
    { title: "Входы сегодня", value: String(entriesToday), note: displayDay(today) + " · МСК", icon: ArrowDownLeft, tone: "violet" },
    { title: "Учтено за период", value: formatDuration(minutesTotal), note: "От входа до выхода", icon: Clock3, tone: "blue" },
  ];

  return (
    <div className="bm-company-overview">
      <div className="bm-overview-toolbar">
        <span><Clock3 /> {displayDay(firstDay)} – {displayDay(today)} · МСК</span>
        <nav className="bm-period" aria-label="Период обзора">
          {[7, 30].map((days) => <Link key={days} href={days === 7 ? "/pass" : "/pass?period=30"} scroll={false}
            aria-current={period === days ? "page" : undefined}>{days} дней</Link>)}
        </nav>
      </div>
      <section className="bm-metrics-grid" aria-label="Показатели компании">
        {metrics.map(({ title, value, note, icon: Icon, tone }) => (
          <div key={title} className="bm-metric pass-glass">
            <span className={`bm-metric-icon tone-${tone}`}><Icon /></span>
            <span>{title}</span><strong>{value}</strong><small>{note}</small>
          </div>
        ))}
      </section>

      <section className="bm-overview-section" aria-labelledby="overview-attendance">
        <div className="bm-section-heading">
          <div><h2 id="overview-attendance">Проходная</h2><p>Данные из рабочего журнала компании.</p></div>
          <Link className="text-link" href={passDeskPath}>Открыть проходную <ArrowUpRight /></Link>
        </div>
        <DailyChart title="Входы и выходы" description="Количество отметок по дням" empty="За этот период ещё нет отметок."
          columns={days.map(({ day, entries, exits }) => ({ day, values: [entries, exits] }))}
          series={[{ label: "Входы", tone: "blue" }, { label: "Выходы", tone: "cyan" }]} />
        <div className="bm-overview-split">
          <DailyChart title="Время по отметкам" description="Интервалы от входа до выхода за день выхода" empty="За этот период ещё нет учтённого времени."
            columns={days.map(({ day, minutes }) => ({ day, values: [minutes] }))}
            series={[{ label: "Учтённое время", tone: "violet" }]} time />
          <SourcesChart sources={sources} />
        </div>
      </section>
      <FutureCharts />
    </div>
  );
}
