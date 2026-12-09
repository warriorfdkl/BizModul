import { connection } from "next/server";

export async function getShareOrigin() {
  await connection();
  const raw = process.env.BIZMODUL_PASS_URL;
  if (!raw) return "";

  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : "";
  } catch {
    return "";
  }
}
