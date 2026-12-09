"use client";

import { useEffect, useMemo, useState } from "react";
import { makeQrData } from "../qr-data";
import { companyScanPath } from "./model";

export function usePassOrigin(shareOrigin: string) {
  const [currentOrigin, setCurrentOrigin] = useState("");
  useEffect(() => {
    setCurrentOrigin(window.location.origin);
  }, []);
  return shareOrigin || currentOrigin;
}

export function isLocalOnly(origin: string) {
  if (!origin) return false;
  return ["127.0.0.1", "localhost", "[::1]"].includes(new URL(origin).hostname);
}

export function PassQr({ origin, companyId }: { origin: string; companyId: string }) {
  const url = origin ? origin + companyScanPath(companyId, true) : "";
  const qr = useMemo(() => url ? makeQrData(url) : null, [url]);
  return (
    <div className="pass-qr">
      {qr && <svg viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} role="img" aria-label="QR-код для входа и выхода"><path d={qr.path} /></svg>}
    </div>
  );
}
