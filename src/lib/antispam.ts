import "server-only";
import { headers } from "next/headers";

/**
 * Ҳимояи сабук аз ботҳо ҳангоми сабти ном (бе captcha ва бе хизматрасонии берунӣ):
 * 1) «Дом»-и пинҳон (honeypot): одам онро намебинад ва пур намекунад, бот пур мекунад.
 * 2) Вақт: формаро зудтар аз 1,2 сония пур кардан ғайриимкон аст. Вақтро худи телефон мешуморад:
 *    агар соати сервер бо соати телефон муқоиса шавад, телефоне, ки соаташ пеш аст, сабт карда наметавонад.
 * 3) Суръати сабт аз як IP (дар ҳар сервер): 20 дар як дақиқа ва 300 дар як соат. Дар Тоҷикистон
 *    ҳазорҳо телефон як IP-и умумии оператор доранд, ҳадди пештара (10 дар соат) ҳангоми реклама
 *    одамони воқеиро манъ мекард. Бот якбора бисёр месозад, одамон пароканда меоянд.
 */
export type SignupMeta = { hp?: string; elapsedMs?: number };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
export const MAX_PER_MINUTE = 20;
export const MAX_PER_HOUR = 300;
const MIN_FILL_MS = 1200;
const hits = new Map<string, number[]>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/** null — иҷозат; сатр — хато барои корбар */
export async function checkSignup(meta: SignupMeta | undefined, now = Date.now()): Promise<string | null> {
  if (meta?.hp) return "Хатогӣ рух дод. Саҳифаро нав кунед ва боз кӯшиш кунед.";
  // meta аз браузер меояд: холӣ, сатр ё NaN ҳам «хеле зуд» аст
  if (!(Number(meta?.elapsedMs) >= MIN_FILL_MS)) {
    return "Форма хеле зуд фиристода шуд. Каме сабр кунед ва боз пахш кунед.";
  }
  const ip = await clientIp();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < HOUR_MS);
  if (recent.length >= MAX_PER_HOUR) {
    return "Аз ин шабака аккаунтҳои зиёд сохта шуд. Як соат баъд боз кӯшиш кунед.";
  }
  if (recent.filter((t) => now - t < MINUTE_MS).length >= MAX_PER_MINUTE) {
    return "Ҳоло якбора бисёр одам сабт мешавад. Як дақиқа сабр кунед ва боз пахш кунед.";
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return null;
}
