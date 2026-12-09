"use client";

export class PassRequestError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export async function postPass<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new PassRequestError(result.error ?? "Не удалось выполнить действие.", response.status);
  return result as T;
}
