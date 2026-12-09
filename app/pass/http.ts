import { getShareOrigin } from "./address";
import { currentSession } from "./accounts";
import { companyForOwner } from "./owner-account";

export async function ownerCompany() {
  const session = await currentSession("owner");
  return session ? companyForOwner(session.ownerId) : undefined;
}

export async function writeRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") {
    return { error: Response.json({ error: "Откройте страницу BizModul и повторите действие." }, { status: 403 }) };
  }
  const acceptedOrigin = await getShareOrigin();
  const requestOrigin = new URL(request.url).origin;
  const host = request.headers.get("host");
  const sameHost = origin === `http://${host}` || origin === `https://${host}`;
  if (!sameHost && origin !== requestOrigin && origin !== acceptedOrigin) {
    return { error: Response.json({ error: "Источник запроса не совпадает с адресом сайта." }, { status: 403 }) };
  }
  const url = new URL(origin);
  if (url.protocol !== "https:" && !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    return { error: Response.json({ error: "Для входа с другого устройства откройте BizModul по HTTPS." }, { status: 403 }) };
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return { error: Response.json({ error: "Неверный формат запроса." }, { status: 415 }) };
  }

  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  try {
    if (!reader) throw new Error("Missing request body");
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return { error: Response.json({ error: "Запрос слишком длинный." }, { status: 413 }) };
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (typeof body !== "object" || body === null || Array.isArray(body)) throw new Error("Invalid request body");
    return { body: body as Record<string, unknown>, secure: origin.startsWith("https://") };
  } catch {
    return { error: Response.json({ error: "Не удалось прочитать запрос." }, { status: 400 }) };
  } finally {
    reader?.releaseLock();
  }
}

export function unauthorized() {
  return Response.json({ error: "Войдите в BizModul и повторите действие." }, { status: 401 });
}

export function serverError(action: string, error: unknown) {
  console.error(action, error);
  return Response.json({ error: "Сервис учёта временно недоступен. Попробуйте ещё раз." }, { status: 503 });
}
