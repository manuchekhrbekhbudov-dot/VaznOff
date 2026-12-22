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

/* ── Давра ва HIIT: рӯйхати порчаҳо (кор, истироҳат, кор …) аз рӯи як соат ── */

/** item — рақами машқ (аз 0); round — давр (аз 1) */
export type Segment = { item: number; round: number; phase: "work" | "rest"; ms: number };
/** base — мс-и гузашта то оғози охирин; at — лаҳзаи оғоз, null — истодааст */
export type RunState = { base: number; at: number | null };

/** «40 с кор / 20 с истироҳат» → { work: 40, rest: 20 } */
export function workRest(reps: string): { work: number; rest: number } | null {
  const m = reps.match(/^(\d+)\s*с\s+кор\s*\/\s*(\d+)\s*с(?!\p{L})/u);
  return m ? { work: Number(m[1]), rest: Number(m[2]) } : null;
}

/** Ҳамаи порчаҳои давра. between — истироҳат байни даврҳо. Пас аз машқи охирин истироҳат нест. */
export function intervalSegments(items: number, rounds: number, work: number, rest: number, between = rest): Segment[] {
  const out: Segment[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let item = 0; item < items; item++) {
      out.push({ item, round, phase: "work", ms: work * 1000 });
      const last = item === items - 1;
      if (last && round === rounds) break;
      out.push({ item, round, phase: "rest", ms: (last ? between : rest) * 1000 });
    }
  }
  return out;
}

/** Садо баъди ms аз лаҳзаи ҳисоб: go — «оғоз кунед» ё «тамом», вагарна «истироҳат» */
export type Beep = { ms: number; go: boolean };
export const END_BEEP: readonly Beep[] = [{ ms: 0, go: true }];
/** Дар охири ҳар порча як садо: баъди истироҳат ва дар охири давра «go» */
export function segmentBeeps(segs: readonly Segment[]): Beep[] {
  let ms = 0;
  return segs.map((s, i) => ({ ms: (ms += s.ms), go: s.phase === "rest" || i === segs.length - 1 }));
}

export const runIdle: RunState = { base: 0, at: null };
export const runMs = (s: RunState, now: number): number => s.base + (s.at == null ? 0 : Math.max(0, now - s.at));
export const runResume = (s: RunState, now: number): RunState => (s.at != null ? s : { ...s, at: now });
export const runPause = (s: RunState, now: number): RunState => (s.at == null ? s : { base: runMs(s, now), at: null });

/** Порчаи ҳозира ва вақти боқимондаи он; null — давра тамом шуд */
export function segmentAt(segs: readonly Segment[], ms: number): { index: number; leftMs: number } | null {
  let end = 0;
  for (let index = 0; index < segs.length; index++) {
    end += segs[index].ms;
    if (ms < end) return { index, leftMs: end - ms };
  }
  return null;
}

/** Гузаштан ба порчаи навбатӣ */
export function runSkip(segs: readonly Segment[], s: RunState, now: number): RunState {
  const cur = segmentAt(segs, runMs(s, now));
  const base = runMs(s, now) + (cur?.leftMs ?? 0);
  return { base, at: s.at == null ? null : now };
}

export function isRunState(v: unknown, totalMs: number): v is RunState {
  if (!v || typeof v !== "object") return false;
  const s = v as RunState;
  return Number.isFinite(s.base) && s.base >= 0 && s.base <= totalMs && (s.at === null || Number.isFinite(s.at));
}

/** 75 → «1:15» */
export function mmss(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
