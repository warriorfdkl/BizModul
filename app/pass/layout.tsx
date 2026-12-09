import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { Brand } from "../brand";
import "./pass.css";
import "./auth.css";
import "./overview.css";

export default function PassLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="pass-shell">
      <header className="pass-header">
        <Brand href="/" />
        <Link className="pass-home glass-button" href="/"><ArrowUpLeft /> На главную</Link>
      </header>
      {children}
    </div>
  );
}
