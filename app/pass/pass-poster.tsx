"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Maximize, Minimize, Printer } from "lucide-react";
import { isLocalOnly, PassQr, usePassOrigin } from "./pass-qr";
import { passDeskPath } from "./model";

export function PassPoster({ format, shareOrigin, company, companyId }: {
  format: "print" | "display"; shareOrigin: string; company: string; companyId: string;
}) {
  const origin = usePassOrigin(shareOrigin);
  const stage = useRef<HTMLElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState("");
  const printable = format === "print";

  useEffect(() => {
    if (printable) return;
    function updateFullscreen() {
      setFullscreen(document.fullscreenElement === stage.current);
    }
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, [printable]);

  async function toggleFullscreen() {
    setNotice("");
    try {
      if (document.fullscreenElement === stage.current) {
        await document.exitFullscreen();
      } else {
        await stage.current?.requestFullscreen();
      }
    } catch {
      setNotice("Браузер ограничил полноэкранный режим. QR-код доступен в этом окне.");
    }
  }

  return (
    <main ref={stage} className={`pass-poster-page ${printable ? "is-print" : "is-display"}`}>
      <div className="pass-poster-tools">
        <Link href={passDeskPath} className="glass-button"><ArrowLeft /> К QR-проходной</Link>
        {printable ? (
          <button type="button" className="dark-button" onClick={() => window.print()} disabled={!origin}><Printer /> Печать / сохранить PDF</button>
        ) : (
          <button type="button" className="glass-button" onClick={toggleFullscreen}>
            {fullscreen ? <Minimize /> : <Maximize />} {fullscreen ? "Выйти из полноэкранного режима" : "На весь экран"}
          </button>
        )}
      </div>
      {notice && <p className="pass-poster-notice" role="status">{notice}</p>}
      {isLocalOnly(origin) && <p className="pass-poster-notice">Сейчас QR-код ведёт на этот компьютер. Для сканирования телефоном нужен адрес сайта, доступный телефону.</p>}

      <section className="pass-poster" aria-label="QR-код входа и выхода">
        <span className="pass-poster-brand">BizModul</span>
        <h1>QR-проходная</h1>
        <p>Наведите камеру на QR-код и отметьте вход или выход на телефоне.</p>
        <div className="pass-poster-code">
          <PassQr origin={origin} companyId={companyId} />
        </div>
        <small>{company}</small>
      </section>
    </main>
  );
}
