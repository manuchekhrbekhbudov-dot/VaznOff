/**
 * Марҳилаҳо, баланд шудани сатҳ, ҳафтаи сабук ва тренировкаҳои гузаронидашуда (қисмҳои 6 ва 9).
 * Функсияҳои тоза — барои санҷиш.
 */
import type { Level } from "../health";
import { addDays, daysBetween, isoDow, STAGE_WEEKS, type DayKind } from "./plan";

/** Рӯзҳои тренировка дар фосилаи [from, to] (ҳарду дохил) */
export function scheduledDates(days: number[], from: string, to: string): string[] {
  const out: string[] = [];
  if (daysBetween(from, to) < 0) return out;
  for (let d = from; daysBetween(d, to) >= 0; d = addDays(d, 1)) if (days.includes(isoDow(d))) out.push(d);
  return out;
}

export type StageCheck = {
  /** ба марҳилаи навбатӣ гузарад */
  advance: boolean;
  /** фоизи иҷро дар давраи санҷиш (0–100) ё null агар ҳанӯз барвақт бошад */
  percent: number | null;
  /** чанд рӯз то санҷиш монд */
  daysLeft: number | null;
};

export const PASS_PERCENT = 80;

/**
 * Мизоҷ ба марҳилаи нав танҳо вақте мегузарад, ки 80% тренировкаҳои марҳилаи ҷориро иҷро карда бошад.
 * Пас аз тамом шудани мӯҳлати марҳила (2 / 4 / 6 ҳафта) иҷро дар ҳамин миқдор ҳафтаҳои охир санҷида мешавад;
 * агар кам бошад, марҳила давом мекунад ва санҷиш ҳар рӯз такрор мешавад.
 */
export function checkStage(opts: {
  stage: number; stageStartedOn: string; today: string; days: number[]; doneDates: string[];
}): StageCheck {
  const weeks = STAGE_WEEKS[opts.stage];
  if (!weeks) return { advance: false, percent: null, daysLeft: null };
  const length = weeks * 7;
  const elapsed = daysBetween(opts.stageStartedOn, opts.today);
  const windowFrom = elapsed >= length ? addDays(opts.today, -length) : opts.stageStartedOn;
  const windowTo = addDays(opts.today, -1);
  const planned = scheduledDates(opts.days, windowFrom, windowTo);
  const done = new Set(opts.doneDates);
  const doneCount = planned.filter((d) => done.has(d)).length;
  const percent = planned.length ? Math.round((doneCount / planned.length) * 100) : null;
  if (elapsed < length) return { advance: false, percent, daysLeft: length - elapsed };
  return { advance: percent !== null && percent >= PASS_PERCENT, percent, daysLeft: 0 };
}

/** Пас аз тамом кардани марҳилаи 2 → «миёна», пас аз марҳилаи 3 → «пешрафта» */
export function levelOfferAfter(finishedStage: number, level: Level): Level | null {
  if (finishedStage === 2 && level === "beginner") return "intermediate";
  if (finishedStage === 3 && level !== "advanced") return "advanced";
  return null;
}

/** Рӯзҳои пешниҳодшуда барои сатҳи нав: рӯзҳои ҳозира нигоҳ дошта, кам бошад — илова */
export function adjustDays(current: number[], need: number, defaults: number[]): number[] {
  const set = [...new Set(current)].sort((a, b) => a - b);
  for (const d of [...defaults, 1, 2, 3, 4, 5, 6, 7]) {
    if (set.length >= need) break;
    if (!set.includes(d)) set.push(d);
  }
  return set.slice(0, need).sort((a, b) => a - b);
}

/**
 * Пешниҳоди ҳафтаи сабук: агар 2 ҳафта ё зиёдтар тренировка набуд.
 * lastDone — охирин тренировкаи иҷрошуда (ё санаи сабти ном, агар ҳеҷ набуд).
 */
export function shouldOfferDeload(opts: {
  today: string; lastActivity: string; deloadUntil: string | null; offeredOn: string | null;
}): boolean {
  if (daysBetween(opts.lastActivity, opts.today) < 14) return false;
  if (opts.deloadUntil && daysBetween(opts.today, opts.deloadUntil) >= 0) return false;
  if (opts.offeredOn && daysBetween(opts.lastActivity, opts.offeredOn) >= 0) return false;
  return true;
}

/** Тренировкаи бо «Ҳолам бад шуд» қатъшуда (нақшаи рӯз дар база) */
export const isStopped = (plan: unknown): boolean => (plan as { stopped?: unknown } | null)?.stopped === true;
/** Филтри PostgREST барои тақвим: иҷрошуда ё қатъшуда */
export const DONE_OR_STOPPED = "status.eq.done,plan->>stopped.eq.true";

export type DayMark = "done" | "missed" | "today" | "planned" | "rest";
export type MarkedDay = { date: string; dow: number; mark: DayMark; kind: DayKind };
type MarkOptions = {
  today: string; days: number[]; doneDates: string[]; startDate: string; kinds?: Record<number, DayKind>;
  /** Рӯзҳое, ки мизоҷ «Ҳолам бад шуд» гуфта, тренировкаро қатъ кард: ин истироҳат аст, на «гузаронида» */
  stoppedDates?: string[];
};

/**
 * Ҳолати як рӯз. Рӯзи кардиое, ки мизоҷ худаш интихоб накардааст, тавсия аст:
 * иҷро нашавад ҳам, «гузаронида шуд» ҳисоб намешавад.
 */
export function dayMark(date: string, o: MarkOptions): MarkedDay {
  const dow = isoDow(date);
  const own = o.days.includes(dow);
  const kind: DayKind = o.kinds?.[dow] ?? (own ? "strength" : "rest");
  let mark: DayMark;
  if (o.doneDates.includes(date)) mark = "done";
  else if (kind === "rest" || o.stoppedDates?.includes(date)) mark = "rest";
  else if (!own) mark = date === o.today ? "today" : date > o.today ? "planned" : "rest";
  else if (date === o.today) mark = "today";
  else if (daysBetween(date, o.today) > 0) mark = daysBetween(o.startDate, date) >= 0 ? "missed" : "rest";
  else mark = "planned";
  return { date, dow, mark, kind };
}

/** Рӯзи охирини машқ (дар 7 рӯзи гузашта), агар он гузаронида шуда бошад. Ҳолам бад шуд ва истироҳат ҳисоб намешаванд. */
export function lastMissed(o: MarkOptions): MarkedDay | null {
  for (let i = 1; i <= 7; i++) {
    const d = dayMark(addDays(o.today, -i), o);
    if (d.mark === "missed") return d;
    if (d.mark === "done" || o.stoppedDates?.includes(d.date)) return null;
  }
  return null;
}

/** Аз ин вақт мизоҷ ҳангоми сабти ном бандҳои аҳдро қабул мекунад («рӯзи навбатӣ бармегардам») */
export const PLEDGE_SINCE = "2026-12-24T21:05:00Z";
export const hasPledge = (createdAt: string): boolean => Date.parse(createdAt) >= Date.parse(PLEDGE_SINCE);

/** Ҳафтаи ҷорӣ (душанбе–якшанбе) барои нишон додан */
export function weekMarks(o: MarkOptions): MarkedDay[] {
  const monday = addDays(o.today, 1 - isoDow(o.today));
  return Array.from({ length: 7 }, (_, i) => dayMark(addDays(monday, i), o));
}
