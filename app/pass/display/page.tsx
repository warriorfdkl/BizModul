import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ownerCompany } from "../http";
import { companyById } from "../owner-account";
import { isCompanyId } from "../model";
import { getShareOrigin } from "../address";
import { PassPoster } from "../pass-poster";

export const metadata: Metadata = { title: "Экран QR-проходной — BizModul" };

export default async function DisplayPage({ searchParams }: { searchParams: Promise<{ company?: string }> }) {
  const shareOrigin = await getShareOrigin();
  const { company: id } = await searchParams;
  const company = isCompanyId(id) ? companyById(id) : await ownerCompany();
  if (!company) redirect("/pass");
  return <PassPoster format="display" company={company.name} companyId={company.id} shareOrigin={shareOrigin} />;
}
