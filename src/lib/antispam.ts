import "server-only";
import { headers } from "next/headers";

/**
 * Ҳимояи сабук аз ботҳо ҳангоми сабти ном (бе captcha ва бе хизматрасонии берунӣ):
 * 1) «Дом»-и пинҳон (honeypot): одам онро намебинад ва пур намекунад, бот пур мекунад.
 * 2) Вақт: формаро зудтар аз 1,2 сония пур кардан ғайриимкон аст.
 * 3) Ҳадди сабт аз як IP: 10 аккаунт дар як соат (дар ҳар сервер). Ҳад калон гузошта шуд,
 *    чунки дар Тоҷикистон бисёр корбарони мобилӣ як IP-и умумӣ доранд.
 */
export type SignupMeta = { hp?: string; startedAt?: number };

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_IP = 10;
const MIN_FILL_MS = 1200;
const hits = new Map<string, number[]>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/** null — иҷозат; сатр — хато барои корбар */
export async function checkSignup(meta: SignupMeta | undefined, now = Date.now()): Promise<string | null> {
  if (meta?.hp) return "Хатогӣ рух дод. Саҳифаро нав кунед ва боз кӯшиш кунед.";
  if (!meta?.startedAt || now - meta.startedAt < MIN_FILL_MS) {
    return "Форма хеле зуд фиристода шуд. Каме сабр кунед ва боз пахш кунед.";
  }
  const ip = await clientIp();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_IP) {
    return "Аз ин шабака аккаунтҳои зиёд сохта шуд. Як соат баъд боз кӯшиш кунед.";
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return null;
}
