import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ownerCompany } from "../http";
import { getShareOrigin } from "../address";
import { PassPoster } from "../pass-poster";

export const metadata: Metadata = { title: "Лист для печати — BizModul" };

export default async function PrintPage() {
  const shareOrigin = await getShareOrigin();
  const company = await ownerCompany();
  if (!company) redirect("/pass");
  return <PassPoster format="print" company={company.name} companyId={company.id} shareOrigin={shareOrigin} />;
}
