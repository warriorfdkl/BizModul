import { currentSession } from "../../../pass/accounts";
import { ownerCompany, serverError, unauthorized, writeRequest } from "../../../pass/http";
import { parseMoscowMinute } from "../../../pass/journal-dates";
import { readEmployeeState, recordManualPass } from "../../../pass/journal";
import { isMode } from "../../../pass/model";
import { companyForOwner } from "../../../pass/owner-account";

export async function GET(request: Request) {
  try {
    const company = await ownerCompany();
    if (!company) return unauthorized();
    const employee = new URL(request.url).searchParams.get("employee");
    const state = employee ? readEmployeeState(company.id, employee) : null;
    if (!state) return Response.json({ error: "Сотрудник не найден." }, { status: 404 });
    return Response.json(state, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverError("Could not read the employee status", error);
  }
}

export async function POST(request: Request) {
  const parsed = await writeRequest(request);
  if (parsed.error) return parsed.error;
  const { employeeId, mode, reason, expectedLatestId } = parsed.body;
  const at = parseMoscowMinute(parsed.body.at);
  if (typeof employeeId !== "string" || employeeId.length > 100 || !isMode(mode) || !at ||
      typeof reason !== "string" || reason.trim().length < 3 || reason.trim().length > 240 ||
      (expectedLatestId !== null && typeof expectedLatestId !== "string")) {
    return Response.json({ error: "Проверьте сотрудника, дату, время и причину отметки." }, { status: 400 });
  }

  try {
    const owner = await currentSession("owner");
    const company = owner && companyForOwner(owner.ownerId);
    if (!owner || !company) return unauthorized();

    const result = recordManualPass({
      companyId: company.id, ownerId: owner.ownerId, employeeId, mode, at,
      reason: reason.trim(), expectedLatestId,
    });
    if (result.status !== 201) return Response.json({ error: result.error }, { status: result.status });
    return Response.json({ event: result.event }, { status: 201 });
  } catch (error) {
    return serverError("Could not add an owner attendance mark", error);
  }
}
