import { createEmployee, updateEmployee } from "../../../pass/accounts";
import { ownerCompany, serverError, unauthorized, writeRequest } from "../../../pass/http";
import { listEmployees } from "../../../pass/journal";

export async function POST(request: Request) {
  const parsed = await writeRequest(request);
  if (parsed.error) return parsed.error;

  try {
    const company = await ownerCompany();
    if (!company) return unauthorized();
    const { action, name, id } = parsed.body;
    if (action === "create" && typeof name === "string" && name.trim().length >= 2 && name.trim().length <= 100) {
      const credential = createEmployee(company.id, name.trim());
      return Response.json({ ...credential, employees: listEmployees(company.id) }, { status: 201 });
    }
    if (typeof id === "string" && /^[0-9a-f]{32}$/.test(id) &&
        (action === "rotate" || action === "deactivate" || action === "activate")) {
      const credential = updateEmployee(company.id, id, action);
      if (!credential) return Response.json({ error: "Сотрудник не найден." }, { status: 404 });
      return Response.json({ ...credential, employees: listEmployees(company.id) });
    }
    return Response.json({ error: "Проверьте имя сотрудника или выбранное действие." }, { status: 400 });
  } catch (error) {
    return serverError("Employee update failed", error);
  }
}
