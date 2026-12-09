import { ownerCompany, serverError, unauthorized } from "../../../pass/http";
import { readJournal } from "../../../pass/journal";
import { parseJournalFilters } from "../../../pass/journal-dates";
import { formatEventTime, modeLabel, sourceLabel } from "../../../pass/model";

function csvCell(value: string) {
  const escaped = /^[\s]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + escaped.replaceAll('"', '""') + '"';
}

export async function GET(request: Request) {
  try {
    const company = await ownerCompany();
    if (!company) return unauthorized();
    const filters = parseJournalFilters(new URL(request.url).searchParams);
    if (!filters) return Response.json({ error: "Проверьте даты выгрузки." }, { status: 400 });
    const rows = [["Сотрудник", "Действие", "Время (МСК)", "Время (UTC)", "Источник", "Минут со входа", "Причина", "Внесена владельцем (МСК)"]];
    for (const event of readJournal(company.id, filters, -1)) {
      rows.push([
        event.employeeName, modeLabel[event.mode], formatEventTime(event.at), event.at,
        sourceLabel[event.source], event.minutes === null ? "" : String(event.minutes), event.note ?? "",
        event.recordedAt ? formatEventTime(event.recordedAt) : "",
      ]);
    }

    return new Response("\ufeff" + rows.map((row) => row.map(csvCell).join(";")).join("\r\n"), {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="bizmodul-attendance.csv"',
      },
    });
  } catch (error) {
    return serverError("Could not export attendance", error);
  }
}
