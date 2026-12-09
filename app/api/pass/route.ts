import { currentSession } from "../../pass/accounts";
import { ownerCompany, serverError, unauthorized, writeRequest } from "../../pass/http";
import { readJournal, recordPass } from "../../pass/journal";
import { parseJournalFilters } from "../../pass/journal-dates";
import { isCompanyId, isMode } from "../../pass/model";

export async function GET(request: Request) {
  try {
    const company = await ownerCompany();
    if (!company) return unauthorized();
    const filters = parseJournalFilters(new URL(request.url).searchParams);
    if (!filters) return Response.json({ error: "Проверьте даты журнала." }, { status: 400 });
    const events = readJournal(company.id, filters);
    return Response.json({ events }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Could not read the pass journal", error);
  }
}

export async function POST(request: Request) {
  const parsed = await writeRequest(request);
  if (parsed.error) return parsed.error;
  const { mode, source, expectedLatestId, companyId } = parsed.body;
  if (!isMode(mode) || (source !== "qr" && source !== "computer") ||
      (expectedLatestId !== null && typeof expectedLatestId !== "string") || !isCompanyId(companyId)) {
    return Response.json({ error: "Обновите экран отметки перед повторной попыткой." }, { status: 400 });
  }

  try {
    const session = await currentSession("employee");
    if (!session?.employeeId) return unauthorized();
    if (session.companyId !== companyId) {
      return Response.json({ error: "Вы вошли как сотрудник другой компании." }, { status: 403 });
    }
    const result = recordPass(session.employeeId, mode, source, expectedLatestId);
    if (result.inactive) return unauthorized();
    return Response.json(result, { status: result.event ? 201 : 409 });
  } catch (error) {
    return serverError("Could not save the pass event", error);
  }
}
