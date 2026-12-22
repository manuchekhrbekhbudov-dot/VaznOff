/**
 * Ҳисоби вақт барои таймерҳо — аз рӯи соати телефон, на «ҳар сония −1».
 *
 * Вақте экран хомӯш аст ё мизоҷ аз барнома мебарояд, телефон JavaScript-ро
 * боздошта мегузорад ва «ҳар сония −1» сонияҳоро гум мекунад. Барои ҳамин мо
 * лаҳзаи тамом (ё оғоз)-ро нигоҳ медорем ва ҳар дафъа аз соат ҳисоб мекунем:
 * мизоҷ баргардад — вақт дуруст аст, ҳатто агар саҳифа аз нав кушода шавад.
 */

/** Таймери баръакс. endsAt — лаҳзаи тамом (мс), вақте кор мекунад; leftMs — вақти боқимонда, вақте истодааст */
export type Countdown = { endsAt: number | null; leftMs: number };

export const countdownIdle = (totalMs: number): Countdown => ({ endsAt: null, leftMs: totalMs });

/** Чанд мс монд (0…totalMs) */
export function countdownLeftMs(c: Countdown, totalMs: number, now: number): number {
  const left = c.endsAt == null ? c.leftMs : c.endsAt - now;
  return Math.min(totalMs, Math.max(0, left));
}

export const countdownStart = (totalMs: number, now: number): Countdown => ({ endsAt: now + totalMs, leftMs: totalMs });

export function countdownPause(c: Countdown, totalMs: number, now: number): Countdown {
  return c.endsAt == null ? c : { endsAt: null, leftMs: countdownLeftMs(c, totalMs, now) };
}

export function countdownResume(c: Countdown, now: number): Countdown {
  return c.endsAt != null ? c : { endsAt: now + c.leftMs, leftMs: c.leftMs };
}

export function isCountdown(v: unknown, totalMs: number): v is Countdown {
  if (!v || typeof v !== "object") return false;
  const c = v as Countdown;
  return (c.endsAt === null || Number.isFinite(c.endsAt))
    && Number.isFinite(c.leftMs) && c.leftMs >= 0 && c.leftMs <= totalMs;
}

/* ── Ёрдамчии машқ: давр (вақт меравад) → истироҳат (вақт кам мешавад) → давр ── */

export type CoachPhase = "idle" | "work" | "rest" | "done";
/**
 * base: дар давр — мс-и гузашта то оғози охирин; дар истироҳат — мс-и боқимонда.
 * at: лаҳзае, ки ҳисоб аз нав сар шуд (мс); null — истодааст.
 */
export type CoachState = { phase: CoachPhase; total: number; set: number; base: number; at: number | null };

export const coachIdle = (total: number): CoachState => ({ phase: "idle", total, set: 1, base: 0, at: null });

/** Агар истироҳат дар вақти набудани мизоҷ тамом шуда бошад — давраи навбатӣ аз ҳамон лаҳза сар шудааст */
export function coachAdvance(s: CoachState, now: number): CoachState {
  if (s.phase === "rest" && s.at != null && now - s.at >= s.base) {
    return { ...s, phase: "work", set: s.set + 1, base: 0, at: s.at + s.base };
  }
  return s;
}

/** Рақами соат: дар давр — сонияҳои гузашта, дар истироҳат — сонияҳои боқимонда */
export function coachSeconds(s: CoachState, now: number): number {
  const run = s.at != null ? Math.max(0, now - s.at) : 0;
  if (s.phase === "work") return Math.floor((s.base + run) / 1000);
  if (s.phase === "rest") return Math.ceil(Math.max(0, s.base - run) / 1000);
  return 0;
}

export function coachPause(s: CoachState, now: number): CoachState {
  const a = coachAdvance(s, now);
  if (a.at == null) return a;
  const run = Math.max(0, now - a.at);
  return { ...a, at: null, base: a.phase === "work" ? a.base + run : Math.max(0, a.base - run) };
}

export function coachResume(s: CoachState, now: number): CoachState {
  const a = coachAdvance(s, now);
  return a.at != null || (a.phase !== "work" && a.phase !== "rest") ? a : { ...a, at: now };
}

export function isCoachState(v: unknown): v is CoachState {
  if (!v || typeof v !== "object") return false;
  const s = v as CoachState;
  return ["idle", "work", "rest", "done"].includes(s.phase)
    && Number.isInteger(s.total) && s.total >= 1 && s.total <= 20
    && Number.isInteger(s.set) && s.set >= 1 && s.set <= s.total
    && Number.isFinite(s.base) && s.base >= 0
    && (s.at === null || Number.isFinite(s.at));
}
