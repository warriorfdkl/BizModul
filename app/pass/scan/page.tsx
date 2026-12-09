import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "../accounts";
import { EmployeeAccess } from "../access-form";
import { companyById } from "../owner-account";
import { readLatest } from "../journal";
import { companyScanPath, isCompanyId, isMode, passDeskPath, qrScanPath } from "../model";
import { ScanForm } from "./scan-form";

export const metadata: Metadata = { title: "Отметка прохода — BizModul" };

export default async function ScanPage({ searchParams }: {
  searchParams: Promise<{ mode?: string; from?: string; company?: string }>;
}) {
  const { mode, from, company: id } = await searchParams;
  const source = from === "qr" || (from !== "computer" && isMode(mode)) ? "qr" : "computer";

  try {
    const target = isCompanyId(id) ? companyById(id) : undefined;
    if (id !== undefined && !target) return (
      <main className="pass-scan pass-glass">
        <h1>Проходная не найдена</h1>
        <p>Уточните ссылку у владельца компании.</p>
        <div className="pass-scan-actions"><Link className="glass-button" href="/pass">Кабинет владельца</Link></div>
      </main>
    );
    const session = await currentSession("employee");
    if (!session || (target && session.companyId !== target.id)) {
      return <EmployeeAccess key={target?.id ?? "any"} company={target?.name} companyId={target?.id ?? null} />;
    }

    const company = target ?? companyById(session.companyId);
    if (!company) return <EmployeeAccess companyId={null} />;

    const latest = readLatest(session.employeeId);
    return (
      <main className="pass-scan pass-glass">
        <ScanForm key={session.employeeId} initialLatest={latest} source={source}
          name={session.employeeName} company={company.name} companyId={company.id} />
      </main>
    );
  } catch (error) {
    console.error("Could not read the initial pass status", error);
    return (
      <main className="pass-scan pass-glass">
        <h1>Статус недоступен</h1>
        <p>Не удалось загрузить последнюю отметку.</p>
        <div className="pass-scan-actions">
          <a className="dark-button" href={isCompanyId(id)
            ? companyScanPath(id, source === "qr") : source === "qr" ? qrScanPath : "/pass/scan"}>Обновить</a>
          <Link className="glass-button" href={passDeskPath}>К QR-проходной</Link>
        </div>
      </main>
    );
  }
}
