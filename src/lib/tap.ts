/** Дархости такрорӣ то ин қадар дер омада метавонад (телефон бе интернет монд) */
const LATE = 12 * 3600_000;
/** Соати телефон метавонад каме пеш бошад */
const AHEAD = 5 * 60_000;

/**
 * Лаҳзаи пахши тугма, ки телефон фиристод. Дар ҳар такрори ҳамон дархост он якест, пас ҳамчун рақами дархост хизмат мекунад.
 * Соати телефон нодуруст бошад, вақти сервер гирифта мешавад.
 */
export function tapTime(at: unknown, now = Date.now()): string {
  const ok = typeof at === "number" && Number.isInteger(at) && at > now - LATE && at < now + AHEAD;
  return new Date(ok ? at : now).toISOString();
}
