"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Copy, Laptop, Monitor, Printer } from "lucide-react";
import { isLocalOnly, usePassOrigin } from "./pass-qr";
import { companyScanPath } from "./model";

const options = [
  { title: "На стене", icon: Printer, description: "Лист А4 с QR-кодом. Распечатайте и повесьте у входа.", path: "/pass/print", action: "Открыть лист А4", share: false },
  { title: "На ТВ или планшете", icon: Monitor, description: "Крупный QR-код для экрана у входа.", path: "/pass/display", action: "Открыть экран", share: true },
  { title: "На компьютере сотрудника", icon: Laptop, description: "Сотрудник открывает ссылку и отмечается кнопкой без камеры.", path: "/pass/scan", action: "Открыть отметку", share: true },
];

function ShareLink({ url, title }: { url: string; title: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Ссылка скопирована.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setStatus("Ссылка выделена. Скопируйте её.");
    }
  }

  return (
    <div className="pass-share">
      <div>
        <input ref={input} aria-label={`Ссылка: ${title}`} value={url} readOnly onFocus={(event) => event.currentTarget.select()} />
        <button type="button" className="glass-button" aria-label={`Скопировать ссылку: ${title}`} onClick={copy}><Copy /></button>
      </div>
      <span role="status">{status}</span>
    </div>
  );
}

export function PassOptions({ shareOrigin, companyId }: { shareOrigin: string; companyId: string }) {
  const origin = usePassOrigin(shareOrigin);
  return (
    <section className="pass-options" aria-label="Способы размещения">
      <div className="pass-options-grid">
        {options.map(({ title, icon: Icon, description, path, action, share }) => {
          const href = path === "/pass/scan" ? companyScanPath(companyId)
            : path === "/pass/display" ? `${path}?company=${companyId}` : path;
          return (
            <article className="pass-glass pass-option" key={path}>
              <span className="pass-event-icon"><Icon /></span>
              <h2>{title}</h2>
              <p>{description}</p>
              <Link href={href} className="text-link">{action} <ArrowUpRight /></Link>
              {share && origin && <ShareLink url={origin + href} title={title} />}
            </article>
          );
        })}
      </div>
      {isLocalOnly(origin) && <p className="pass-network-note">Сейчас сайт открыт локально. Для входа с других устройств нужен доступный им адрес BizModul по HTTPS.</p>}
    </section>
  );
}
