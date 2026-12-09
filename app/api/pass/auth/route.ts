import { createHash, timingSafeEqual } from "node:crypto";
import { clearLoginAttempts, signOut, startSession, takeLoginAttempt } from "../../../pass/accounts";
import { serverError, writeRequest } from "../../../pass/http";
import { isCompanyId } from "../../../pass/model";
import { normalizeEmail, registerAccount, verifyAccount } from "../../../pass/owner-account";

const locked = () => Response.json({ error: "Слишком много попыток. Попробуйте позже." }, { status: 429 });
const digest = (value: string) => createHash("sha256").update(value).digest();

export async function POST(request: Request) {
  const parsed = await writeRequest(request);
  if (parsed.error) return parsed.error;
  const { action, password, code, role, companyId } = parsed.body;

  try {
    if (action === "logout" && (role === "owner" || role === "employee")) {
      await signOut(role);
      return Response.json({ ok: true });
    }

    if (action === "register" || action === "owner") {
      const email = normalizeEmail(parsed.body.email);
      if (!email || typeof password !== "string" || password.length > 128 ||
          password.length < (action === "register" ? 12 : 1)) {
        return Response.json({ error: action === "register"
          ? "Проверьте почту и пароль. В пароле должно быть не меньше 12 символов."
          : "Введите почту и пароль." }, { status: 400 });
      }

      if (action === "register") {
        if (!takeLoginAttempt("owner-registration", 30)) return locked();
        const key = process.env.BIZMODUL_REGISTRATION_KEY?.trim();
        const invitation = parsed.body.invitation;
        if (key && (typeof invitation !== "string" || !timingSafeEqual(digest(key), digest(invitation.trim())))) {
          return Response.json({ error: "Проверьте код приглашения." }, { status: 403 });
        }
        const id = await registerAccount(email, password);
        if (!id) return Response.json({ error: "Аккаунт с такой почтой уже есть. Войдите в него." }, { status: 409 });
        await startSession({ role: "owner", ownerId: id }, parsed.secure);
        return Response.json({ ok: true }, { status: 201 });
      }

      const scope = "owner-login:" + email;
      if (!takeLoginAttempt("owner-login", 200) || !takeLoginAttempt(scope, 12)) return locked();
      const id = await verifyAccount(email, password);
      if (!id) return Response.json({ error: "Почта или пароль не совпадают." }, { status: 401 });
      clearLoginAttempts(scope);
      await startSession({ role: "owner", ownerId: id }, parsed.secure);
      return Response.json({ ok: true });
    }

    if (action === "employee" && typeof code === "string" && /^[\w-]{32}$/.test(code.trim()) &&
        (companyId === null || isCompanyId(companyId))) {
      if (!takeLoginAttempt("employee", 300)) return locked();
      if (await startSession({ role: "employee", code: code.trim(), companyId }, parsed.secure)) {
        return Response.json({ ok: true });
      }
    }

    return Response.json({ error: action === "employee"
      ? "Код не подходит. Уточните его у владельца компании." : "Проверьте данные для входа." }, { status: 400 });
  } catch (error) {
    return serverError("Pass authentication failed", error);
  }
}
