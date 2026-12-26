import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { RENEW_KEY } from "./rescue";

/** Ҷавоб аз сервер наомад: интернет канда шуд ё хеле суст аст */
export const NO_NET = "Интернет нест ё суст аст. Боз кӯшиш кунед.";
const NO_ANSWER = "Сервер ҷавоб надод. Боз кӯшиш кунед.";
const NEW_SITE = "Сайт нав шуд. Саҳифа ҳозир аз нав кушода мешавад.";

/* ---------- Интизории дароз ---------- */
const SLOW_MS = 8000;
let slow = 0;
const listeners = new Set<() => void>();
const count = (d: 1 | -1) => { slow += d; listeners.forEach((f) => f()); };
export const isSlow = (): boolean => slow > 0;
export const onSlow = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Интизорӣ сар шуд; функсияи баргашта онро тамом мекунад. Баъди 8 сония NetStatus «Интернет суст аст» мегӯяд. */
export function waiting(): () => void {
  let late = false;
  const t = setTimeout(() => { late = true; count(1); }, SLOW_MS);
  return () => { clearTimeout(t); if (late) { late = false; count(-1); } };
}

/* ---------- Нусхаи нави сайт ---------- */
/** Нусхаи нав нашр шуд ва саҳифаи кӯҳна дигар кор намекунад: як бор (дар як дақиқа) аз нав кушода мешавад */
export function renew(ms = 0): void {
  try {
    if (Date.now() - Number(sessionStorage.getItem(RENEW_KEY)) < 60_000) return;
    sessionStorage.setItem(RENEW_KEY, String(Date.now()));
  } catch { return; /* бе хотира аз даври беохир ҳифз нест */ }
  setTimeout(() => location.reload(), ms);
}

/** Файли сайт бор нашуд. Агар он дар сервер дигар набошад, сабаб интернет не, нусхаи нав аст. */
async function renewIfGone(e: unknown): Promise<void> {
  const file = /\/_next\/static\/[\w./~-]+/.exec(e instanceof Error ? e.message : "")?.[0];
  if (file && (await fetch(file, { method: "HEAD", cache: "no-store" }).catch(() => null))?.status === 404) renew();
}

/** Қисми вазнини сайт (import), ки танҳо ҳангоми лозим шудан ва як бор бор мешавад. Нашуд, дафъаи оянда боз кӯшиш мекунад. */
export function once<T>(load: () => Promise<T>): () => Promise<T> {
  let got: Promise<T> | undefined;
  return () => (got ??= load().catch((e: unknown) => { got = undefined; void renewIfGone(e); throw e; }));
}

/**
 * Амали сервер аз тугма ё форма. Ҳеҷ гоҳ хато намепартояд: пештар як хато тамоми саҳифаро бо «Хатое рух дод»
 * иваз мекард ва навиштаҳои одам гум мешуданд. Интернет набошад, Next.js худаш интизор мешавад ва такрор мекунад
 * (experimental.useOffline), бинобар ин ҳар амал бояд такрорро бардорад.
 */
export async function ask<T>(action: () => Promise<T>): Promise<T | { ok: false; error: string; fields?: undefined }> {
  const done = waiting();
  try {
    return await action();
  } catch (e) {
    unstable_rethrow(e); // redirect() дар амал
    if (!unstable_isUnrecognizedActionError(e)) return { ok: false, error: NO_ANSWER };
    renew(1500);
    return { ok: false, error: NEW_SITE };
  } finally {
    done();
  }
}
