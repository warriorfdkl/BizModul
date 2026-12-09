import { currentSession, takeLoginAttempt } from "../../../pass/accounts";
import { serverError, unauthorized, writeRequest } from "../../../pass/http";
import { claimLegacyCompany, createCompany } from "../../../pass/owner-account";

export async function POST(request: Request) {
  const parsed = await writeRequest(request);
  if (parsed.error) return parsed.error;
  const { action, name, password } = parsed.body;

  try {
    const owner = await currentSession("owner");
    if (!owner) return unauthorized();
    if (action === "create" && typeof name === "string" && name.trim().length >= 2 && name.trim().length <= 100) {
      return createCompany(owner.ownerId, name.trim())
        ? Response.json({ ok: true }, { status: 201 })
        : Response.json({ error: "У этого аккаунта уже есть компания. Обновите страницу." }, { status: 409 });
    }

    if (action === "claim" && typeof password === "string" && password.length <= 128) {
      if (!takeLoginAttempt("legacy-company", 12)) {
        return Response.json({ error: "Слишком много попыток. Попробуйте позже." }, { status: 429 });
      }
      return await claimLegacyCompany(owner.ownerId, password)
        ? Response.json({ ok: true }, { status: 201 })
        : Response.json({ error: "Не удалось перенести компанию. Проверьте прежний пароль." }, { status: 400 });
    }

    return Response.json({ error: "Проверьте название компании." }, { status: 400 });
  } catch (error) {
    return serverError("Company setup failed", error);
  }
}
