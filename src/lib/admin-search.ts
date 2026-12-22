/** Ҷустуҷӯи корбар аз рӯи рақам ё ном. Функсияҳои тоза, то бо тест санҷида шаванд. */

/** Ҳарфҳое, ки дар телефон бисёр вақт якхела навишта мешаванд: «Хасанов» бояд «Ҳасанов»-ро ҳам ёбад */
const TWINS = /[хҳкқгғуӯиӣчҷ]/giu;

export type UserFilter = { column: "phone" | "full_name"; pattern: string } | null;

export function userFilter(query: string): UserFilter {
  const q = query.trim().slice(0, 60);
  const digits = q.replace(/\D/g, "").replace(/^992(?=\d{3,})/, "");
  if (!/\p{L}/u.test(q)) return digits.length >= 2 ? { column: "phone", pattern: `%${digits}%` } : null;
  // «%», «_» ва «*» дар LIKE маънои махсус доранд
  const safe = q.replace(/[*,()"]/g, " ").replace(/[\\%_]/g, "\\$&").replace(/\s+/g, " ").trim();
  return safe ? { column: "full_name", pattern: `%${safe.replace(TWINS, "_")}%` } : null;
}

/** Рақами саҳифа аз URL */
export function pageOf(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
}

export const one = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? "";
