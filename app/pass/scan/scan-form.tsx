"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Check, Laptop, QrCode } from "lucide-react";
import { formatDuration, formatEventTime, modeLabel, nextPassMode, type PassEvent, type Source } from "../model";
import { SignOutButton } from "../access-form";

export function ScanForm({ initialLatest, source, name, company, companyId }: {
  initialLatest: PassEvent | null;
  source: Source;
  name: string;
  company: string;
  companyId: string;
}) {
  const router = useRouter();
  const [latest, setLatest] = useState(initialLatest);
  const [receipt, setReceipt] = useState<PassEvent | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const mode = nextPassMode(latest);
  const isQr = source === "qr";

  async function mark() {
    setPending(true);
    setError("");

    try {
      const response = await fetch("/api/pass", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, source, companyId, expectedLatestId: latest?.id ?? null }),
      });

      if (response.status === 401) {
        setError("Сеанс завершён. Войдите заново.");
        router.refresh();
        return;
      }

      if (response.status === 409) {
        const conflict: { error: string; latest: PassEvent | null } = await response.json();
        setLatest(conflict.latest);
        setError(conflict.error);
        return;
      }

      if (!response.ok) throw new Error("The mark could not be saved");
      const { event }: { event: PassEvent } = await response.json();
      setLatest(event);
      setReceipt(event);
    } catch {
      setError("Не удалось записать отметку. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <span className="pass-badge">{company}</span>
      <div className={`pass-scan-icon ${receipt ? "is-success" : ""}`}>
        {receipt ? <Check /> : isQr ? <QrCode /> : <Laptop />}
      </div>
      <div aria-live="polite">
        <h1>{receipt ? `${modeLabel[receipt.mode]} отмечен` : isQr ? "Отметка по QR" : "Отметка с компьютера"}</h1>
        <p>{name}</p>
        <div className="pass-scan-status">
          <strong key={latest?.id ?? "initial"} data-motion-value>{latest?.mode === "in" ? "В офисе" : "Вне офиса"}</strong>
          {latest ? (
            <time dateTime={latest.at}>{modeLabel[latest.mode]} · {formatEventTime(latest.at)} МСК</time>
          ) : <span>Отметок пока нет</span>}
          {receipt?.minutes !== null && receipt?.minutes !== undefined && <span>Со входа прошло {formatDuration(receipt.minutes)}</span>}
        </div>
      </div>
      {error && <p className="pass-scan-error" role="alert">{error}</p>}
      <div className="pass-scan-actions">
        {receipt ? (
          <button type="button" className="glass-button" onClick={() => setReceipt(null)}>Готово</button>
        ) : (
          <button type="button" className="dark-button" onClick={mark} disabled={pending}>
            {mode === "in" ? <ArrowDownLeft /> : <ArrowUpRight />}
            {pending ? "Записываем…" : `Отметить ${modeLabel[mode].toLowerCase()}`}
          </button>
        )}
        <SignOutButton role="employee" />
      </div>
    </>
  );
}
