import type { Metadata } from "next";
import { getShareOrigin } from "./address";
import { currentSession } from "./accounts";
import { CompanySetup, OwnerAccess } from "./access-form";
import { companyForOwner, legacyCompanyExists } from "./owner-account";
import { listEmployees } from "./journal";
import { PassDesk } from "./pass-desk";

export const metadata: Metadata = { title: "QR-проходная — BizModul" };

export default async function PassPage({ searchParams }: {
  searchParams: Promise<{ view?: string; module?: string; auth?: string; period?: string }>;
}) {
  const { view, module, auth, period } = await searchParams;
  const owner = await currentSession("owner");
  if (!owner) return <OwnerAccess key={auth === "register" ? "register" : "login"} initialRegister={auth === "register"}
    invitationRequired={!!process.env.BIZMODUL_REGISTRATION_KEY?.trim()} />;
  const company = companyForOwner(owner.ownerId);
  if (!company) return <CompanySetup email={owner.email} canImport={legacyCompanyExists()} />;

  const section = view === "desk" || view === "journal" || view === "employees" || view === "roadmap" ? view : "overview";
  return <PassDesk key={section} view={section} company={company.name} companyId={company.id}
    shareOrigin={section === "desk" ? await getShareOrigin() : ""} employees={listEmployees(company.id)}
    module={module} period={period === "30" ? 30 : 7} />;
}
