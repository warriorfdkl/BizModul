import { randomUUID } from "node:crypto";
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { backup, DatabaseSync } from "node:sqlite";

try {
  loadEnvFile(".env.production.local");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const source = resolve(process.env.BIZMODUL_JOURNAL_FILE ?? join(".bizmodul", "pass.sqlite"));
const folder = join(dirname(source), "backups");
const stamp = new Date().toISOString().replaceAll(":", "-");
const destination = join(folder, `bizmodul-${stamp}-${randomUUID().slice(0, 8)}.sqlite`);
const partial = destination + ".partial";

let db;
try {
  db = new DatabaseSync(source, { readOnly: true, timeout: 5000 });
  if (!db.prepare("SELECT 1 FROM sqlite_schema WHERE name = 'attendance' AND type = 'table'").get()) {
    throw new Error("По указанному пути нет журнала BizModul.");
  }
  await mkdir(folder, { recursive: true, mode: 0o700 });
  await backup(db, partial);

  const copy = new DatabaseSync(partial, { readOnly: true });
  try {
    if (copy.prepare("PRAGMA quick_check").get()?.quick_check !== "ok") {
      throw new Error("Проверка резервной копии не прошла.");
    }
  } finally {
    copy.close();
  }
  await rename(partial, destination);
  console.log(`Резервная копия: ${destination}`);
} catch (error) {
  await rm(partial, { force: true });
  console.error(`Копия не создана: ${error.message}`);
  process.exitCode = 1;
} finally {
  db?.close();
}
