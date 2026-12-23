/**
 * Хабари хатои сайт ба админ — қисми «тоза» (бе база ва Telegram), то бо тест санҷида шавад.
 * Дар паём маълумоти шахсӣ нест: рақамҳо, id, почта ва калидҳо пӯшонида мешаванд.
 */
import { DUSHANBE_OFFSET_MS } from "./admin-report";

export type ErrorPlace = "page" | "action" | "route" | "proxy" | "browser";
export type SiteError = { place: ErrorPlace; route: string; message: string; digest?: string };

/** Ҳамон хато на зудтар аз 30 дақиқа такрор мешавад; дар як соат на зиёда аз 10 хабар (аз браузерҳо 3) */
export const REPEAT_MS = 30 * 60_000;
export const HOUR_MS = 60 * 60_000;
export const MAX_PER_HOUR = 10;
export const MAX_BROWSER_PER_HOUR = 3;

const PLACE_TJ: Record<ErrorPlace, string> = {
  page: "саҳифа кушода нашуд", action: "тугма ё форма кор накард", route: "хизматрасонии дохилӣ",
  proxy: "санҷиши вуруд", browser: "дар телефони корбар",
};

/** Хатоҳое, ки сайт гунаҳкор нест: корбар саҳифаро пӯшид, ё саҳифаи кӯҳна пас аз навсозӣ кушода монд */
const NOISE = /ResponseAborted|AbortError|\baborted\b|ECONNRESET|EPIPE|Failed to find Server Action|ChunkLoadError|Loading chunk|Failed to load chunk|dynamically imported module|Failed to fetch|Load failed|NetworkError|NEXT_REDIRECT|NEXT_HTTP_ERROR/i;

export function isNoise(message: string): boolean {
  // «aborted due to timeout» — базаи мо дер монд: ин хатои воқеист
  return NOISE.test(message) && !/due to timeout|^DB no answer/.test(message);
}

export function cleanMessage(raw: string): string {
  const s = raw
    .replace(/^DB no answer/, "База ҷавоб надод")
    .replace(/https?:\/\/\S+/gi, "<суроға>")
    .replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+/g, "<почта>")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>")
    .replace(/\+?\d[\d\s-]{5,}\d/g, "<рақам>")
    .replace(/[\w-]{24,}(\.[\w-]+)*/g, "<калид>")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > 200 ? `${s.slice(0, 199)}…` : s || "номаълум";
}

/** "/(app)/food/page" → "/food" */
export function cleanRoute(route: string): string {
  const s = route.split(/[?#]/)[0]
    .replace(/\/\([^)]*\)/g, "")
    .replace(/\/(page|route)$/, "")
    .replace(/[^\w/[\].-]/g, "")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, "[id]")
    .slice(0, 80);
  return s.startsWith("/") ? s : `/${s}`;
}

/** Калиди як хато: ҳамон ҷо ва ҳамон матн */
export function errorKey(e: SiteError): string {
  return `${e.place}|${cleanRoute(e.route)}|${cleanMessage(e.message).slice(0, 80)}`;
}

/** Хабарҳои соатҳои охир: at — вақти хабар, missed — чанд такрор баъд аз он бе хабар гузашт */
export type AlertLog = Record<string, { at: number; missed: number }>;

export function parseLog(raw: string | null | undefined): AlertLog {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v as AlertLog).filter(([, x]) => typeof x?.at === "number" && typeof x?.missed === "number"));
  } catch {
    return {};
  }
}

/** Фиристем ё не? Рӯйхати нав ҳам бармегардад (сабтҳои аз як шабонарӯз кӯҳна партофта мешаванд). */
export function decide(log: AlertLog, e: SiteError, now: number): { send: boolean; missed: number; log: AlertLog } {
  const next: AlertLog = Object.fromEntries(Object.entries(log).filter(([, x]) => now - x.at < 24 * HOUR_MS));
  const key = errorKey(e);
  const old = next[key];
  const recent = Object.entries(next).filter(([, x]) => now - x.at < HOUR_MS);
  const browser = recent.filter(([k]) => k.startsWith("browser|")).length;
  const full = recent.length >= MAX_PER_HOUR || (e.place === "browser" && browser >= MAX_BROWSER_PER_HOUR);
  if ((old && now - old.at < REPEAT_MS) || (!old && full)) {
    if (old) next[key] = { ...old, missed: old.missed + 1 };
    return { send: false, missed: 0, log: next };
  }
  next[key] = { at: now, missed: 0 };
  return { send: true, missed: old?.missed ?? 0, log: next };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function formatAlert(e: SiteError, now: Date, missed: number): string {
  const t = new Date(now.getTime() + DUSHANBE_OFFSET_MS).toISOString();
  return [
    "⚠️ <b>Дар сайт хато шуд</b>",
    `Ҷой: ${esc(cleanRoute(e.route))} (${PLACE_TJ[e.place]})`,
    `Вақт: ${t.slice(8, 10)}.${t.slice(5, 7)}, ${t.slice(11, 16)}`,
    `Сабаб: <code>${esc(cleanMessage(e.message))}</code>`,
    ...(e.digest ? [`Рамз: <code>${esc(e.digest.slice(0, 40))}</code>`] : []),
    ...(missed ? [`Баъд аз хабари пештара боз ${missed} бор такрор шуд.`] : []),
    "",
    "Ҳамон хато дар 30 дақиқа танҳо як бор хабар дода мешавад. Ин паёмро ба Claude нишон диҳед.",
  ].join("\n");
}
