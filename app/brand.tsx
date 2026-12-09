import { useId } from "react";

function BrandMark() {
  const id = useId();
  return (
    <svg className="brand-mark" viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-base`} x1="0%" y1="65%" x2="95%" y2="10%">
          <stop stopColor="#92acff" />
          <stop offset=".64" stopColor="#263cce" />
          <stop offset="1" stopColor="#182cb7" />
        </linearGradient>
        <linearGradient id={`${id}-lower`} x1="35%" y1="58%" x2="93%" y2="95%">
          <stop stopColor="#3349ef" />
          <stop offset=".54" stopColor="#1232dd" />
          <stop offset="1" stopColor="#17a2ff" />
        </linearGradient>
        <linearGradient id={`${id}-fold`} x1="1%" y1="95%" x2="83%" y2="6%">
          <stop stopColor="#f2f6ff" />
          <stop offset=".48" stopColor="#a5baff" />
          <stop offset="1" stopColor="#344dd7" />
        </linearGradient>
      </defs>
      <path d="M3 43V13C3 6 8 2 15 2h20c17 0 18 20 6 23 14 2 16 24-1 25H13C7 50 3 48 3 43Z" fill={`url(#${id}-base)`} />
      <path d="M3 43c0-10 10-19 25-19h10c17 0 20 26 1 26H13C7 50 3 48 3 43Z" fill={`url(#${id}-lower)`} />
      <path d="M3 43c0-10 10-19 25-19h12L18 47c-6 6-15 3-15-4Z" fill={`url(#${id}-fold)`} />
      <path d="M3 43c0-10 10-19 25-19h12" fill="none" stroke="#fff" strokeOpacity=".73" strokeWidth=".7" />
    </svg>
  );
}

export function Brand({ linked = true, href = "#top" }: { linked?: boolean; href?: string }) {
  const wordmark = <><BrandMark /><span>Biz<span className="brand-silver">Modul</span></span></>;
  return linked
    ? <a href={href} className="brand" aria-label="BizModul, на главную">{wordmark}</a>
    : <span className="brand">{wordmark}</span>;
}

