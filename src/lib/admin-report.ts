/**
 * Ҳисоботи шабонаи админ — қисми «тоза» (бе база), то бо тест санҷида шавад.
 * Вақт ҳамеша аз рӯи Душанбе (UTC+5, бе соати тобистона).
 */

export const DUSHANBE_OFFSET_MS = 5 * 3600_000;
/** Соати фиристодани ҳисобот (вақти Душанбе) */
export const REPORT_HOUR = 23;

/** Санаи имрӯз дар Душанбе: "YYYY-MM-DD" */
export function dushanbeDate(now: Date): string {
  return new Date(now.getTime() + DUSHANBE_OFFSET_MS).toISOString().slice(0, 10);
}

/** Аввали рӯзи Душанбе (00:00) ба UTC ISO */
export function dushanbeDayStartIso(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) - DUSHANBE_OFFSET_MS).toISOString();
}

/**
 * «Рӯзи ҳисобот» аз 23:00-и дирӯз то 23:00-и имрӯз аст, то ҳеҷ сабт аз байн
 * наафтад: чизе, ки баъд аз 23:00 рух дод, ба ҳисоботи фардо меравад.
 */
export function periodDay(now: Date): string {
  return dushanbeDate(new Date(now.getTime() + (24 - REPORT_HOUR) * 3600_000));
}

/** [аз, то) — ба UTC ISO */
export function periodRange(day: string): [string, string] {
  const end = Date.parse(dushanbeDayStartIso(day)) + REPORT_HOUR * 3600_000;
  return [new Date(end - 24 * 3600_000).toISOString(), new Date(end).toISOString()];
}

/** Ҳоло вақти ҳисобот аст ва имрӯз ҳанӯз фиристода нашудааст? */
export function reportDue(now: Date, lastSentDay: string | null): boolean {
  const local = new Date(now.getTime() + DUSHANBE_OFFSET_MS);
  return local.getUTCHours() >= REPORT_HOUR && lastSentDay !== dushanbeDate(now);
}

export type LeftCounts = { client: number; trainer: number };

export function parseLeft(value: string | null | undefined): LeftCounts {
  try {
    const v = JSON.parse(value ?? "{}") as Partial<LeftCounts>;
    return { client: Math.max(0, Number(v.client) || 0), trainer: Math.max(0, Number(v.trainer) || 0) };
  } catch {
    return { client: 0, trainer: 0 };
  }
}

export type ReportPerson = { full_name: string; phone: string };
export type DailyReport = {
  day: string;
  newClients: ReportPerson[];
  newTrainers: ReportPerson[];
  left: LeftCounts;
  activeClients: number;
  workoutsDone: number;
  totalClients: number;
  totalTrainers: number;
};

/** Чанд ном нишон дода мешавад. Telegram паёми аз 4096 аломат дарозро намефиристад: бо номҳои дароз рӯйхат кӯтоҳ мешавад. */
const LIST_LIMITS = [30, 15, 5];
const MESSAGE_LIMIT = 4000;

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function list(people: ReportPerson[], limit: number): string[] {
  const rows = people.slice(0, limit).map((p, i) => `${i + 1}. ${escapeHtml(p.full_name)} — ${escapeHtml(p.phone)}`);
  if (people.length > limit) rows.push(`… ва боз ${people.length - limit} нафар`);
  return rows;
}

/** Матни ҳисобот (HTML-и Telegram) */
export function formatDailyReport(r: DailyReport): string {
  const texts = LIST_LIMITS.map((limit) => reportText(r, limit));
  return texts.find((t) => t.length <= MESSAGE_LIMIT) ?? texts[texts.length - 1];
}

function reportText(r: DailyReport, limit: number): string {
  const [y, m, d] = r.day.split("-");
  const lines = [
    `📊 <b>VaznOff — ҳисоботи рӯз</b> (${d}.${m}.${y})`,
    `<i>аз 23:00-и дирӯз то 23:00-и имрӯз</i>`,
    "",
    `🟢 <b>Омаданд (сабти ном):</b> ${r.newClients.length + r.newTrainers.length}`,
    `   Мизоҷон: ${r.newClients.length}`,
    ...list(r.newClients, limit).map((s) => `   ${s}`),
    `   Тренерон: ${r.newTrainers.length}`,
    ...list(r.newTrainers, limit).map((s) => `   ${s}`),
    "",
    `🔴 <b>Рафтанд (аккаунтро нест карданд):</b> ${r.left.client + r.left.trainer}`,
    `   Мизоҷон: ${r.left.client} · Тренерон: ${r.left.trainer}`,
    "",
    `💪 Имрӯз фаъол: ${r.activeClients} мизоҷ · тренировкаҳои анҷомшуда: ${r.workoutsDone}`,
    `👥 Ҳамагӣ: ${r.totalClients} мизоҷ · ${r.totalTrainers} тренер`,
  ];
  return lines.join("\n");
}
