/**
 * Суръати камшавии вазн (қисми 5): агар 2 ҳафта пай дар пай ҳар ҳафта зиёда аз 1 кг кам шавад,
 * норми калория худкор зиёд мешавад ва тренер хабар мегирад.
 * Ҳолат аз таърихи вазн ҳисоб мешавад, дар база чизи иловагӣ нигоҳ дошта намешавад.
 */
import type { WeightPoint } from "./progress";

/** Аз ин тезтар — хатарнок (CDC: 1–2 фунт, яъне то ≈ 0,9 кг дар ҳафта) */
export const FAST_KG_PER_WEEK = 1;
/** 1 кг дар ҳафта ≈ 7700 / 7 = 1100 ккал дар рӯз */
const KCAL_PER_WEEKLY_KG = 1100;
const MIN_STEP = 100;
const MAX_BONUS = 500;
/** Баъди ҳар зиёдкунӣ 2 ҳафта интизор мешавем, то натиҷа маълум шавад */
const WAIT_DAYS = 14;
/** Агар 4 ҳафта вазн навишта нашуда бошад, илова бекор мешавад */
const STALE_DAYS = 28;

const DAY = 86400000;
const days = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);

/** Нуқтае, ки 5–10 рӯз пеш аз сана аст (наздиктарин ба 7) */
function weekBefore(points: readonly WeightPoint[], date: string): WeightPoint | null {
  let best: WeightPoint | null = null;
  for (const p of points) {
    const d = days(p.date, date);
    if (d < 5 || d > 10) continue;
    if (!best || Math.abs(d - 7) < Math.abs(days(best.date, date) - 7)) best = p;
  }
  return best;
}

/** Камшавӣ дар ду ҳафтаи охир (кг/ҳафта): [охирин, пеш аз он]. Маълумот кам бошад — null. */
export function lastTwoWeeks(points: readonly WeightPoint[]): [number, number] | null {
  const now = points[points.length - 1];
  const w1 = now && weekBefore(points, now.date);
  const w2 = w1 && weekBefore(points, w1.date);
  if (!now || !w1 || !w2) return null;
  return [((w1.kg - now.kg) * 7) / days(w1.date, now.date), ((w2.kg - w1.kg) * 7) / days(w2.date, w1.date)];
}

export type Pace = {
  /** ккал, ки ба норми рӯз илова мешавад */
  bonus: number;
  /** санаи охирин зиёдкунӣ */
  raisedOn: string | null;
  /** камшавии миёнаи ду ҳафта пеш аз он зиёдкунӣ, кг/ҳафта */
  rate: number | null;
};

export function paceOf(points: readonly WeightPoint[], today: string): Pace {
  const list = [...points].filter((p) => p.date <= today).sort((a, b) => a.date.localeCompare(b.date));
  let state: Pace = { bonus: 0, raisedOn: null, rate: null };
  for (let i = 2; i < list.length; i++) {
    const two = lastTwoWeeks(list.slice(0, i + 1));
    if (!two) continue;
    const date = list[i].date;
    const waited = state.raisedOn == null || days(state.raisedOn, date) >= WAIT_DAYS;
    const avg = (two[0] + two[1]) / 2;
    if (waited && two[0] > FAST_KG_PER_WEEK + 1e-6 && two[1] > FAST_KG_PER_WEEK + 1e-6) {
      const add = Math.max(MIN_STEP, Math.round(((avg - FAST_KG_PER_WEEK) * KCAL_PER_WEEKLY_KG) / 50) * 50);
      state = { bonus: Math.min(MAX_BONUS, state.bonus + add), raisedOn: date, rate: Math.round(avg * 10) / 10 };
    } else if (waited && state.bonus > 0 && avg < FAST_KG_PER_WEEK / 2) {
      state = { bonus: 0, raisedOn: null, rate: null };
    }
  }
  const last = list[list.length - 1];
  if (!last || days(last.date, today) > STALE_DAYS) return { bonus: 0, raisedOn: null, rate: null };
  return state;
}
