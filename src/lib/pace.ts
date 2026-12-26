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

/** Рақами рӯз (аз 1970): фарқи ду рӯз бе ҳисоби сана барои ҳар ҷуфт */
const dayNo = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / 86400000);

/**
 * Ҷои нуқтае, ки 5–10 рӯз пеш аз нуқтаи i аст (наздиктарин ба 7), ё −1. Рӯйхат аз рӯи сана тартиб дорад,
 * барои ҳамин аз i танҳо 10 рӯз қафо меравем: бо таърихи 3-сола ҳисоби пурра 0,3 сония вақт мегирифт.
 */
function weekBefore(at: readonly number[], i: number): number {
  let best = -1;
  for (let j = i - 1; j >= 0 && at[i] - at[j] <= 10; j--) {
    const d = at[i] - at[j];
    if (d >= 5 && (best < 0 || Math.abs(d - 7) <= Math.abs(at[i] - at[best] - 7))) best = j;
  }
  return best;
}

function twoWeeksAt(points: readonly WeightPoint[], at: readonly number[], i: number): [number, number] | null {
  const w1 = i < 0 ? -1 : weekBefore(at, i);
  const w2 = w1 < 0 ? -1 : weekBefore(at, w1);
  if (w2 < 0) return null;
  return [((points[w1].kg - points[i].kg) * 7) / (at[i] - at[w1]), ((points[w2].kg - points[w1].kg) * 7) / (at[w1] - at[w2])];
}

/** Камшавӣ дар ду ҳафтаи охир (кг/ҳафта): [охирин, пеш аз он]. Маълумот кам бошад — null. Нуқтаҳо аз кӯҳна ба нав. */
export function lastTwoWeeks(points: readonly WeightPoint[]): [number, number] | null {
  return twoWeeksAt(points, points.map((p) => dayNo(p.date)), points.length - 1);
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
  const at = list.map((p) => dayNo(p.date));
  let state: Pace = { bonus: 0, raisedOn: null, rate: null };
  let raisedAt = 0;
  for (let i = 2; i < list.length; i++) {
    const two = twoWeeksAt(list, at, i);
    if (!two) continue;
    const waited = state.raisedOn == null || at[i] - raisedAt >= WAIT_DAYS;
    const avg = (two[0] + two[1]) / 2;
    if (waited && two[0] > FAST_KG_PER_WEEK + 1e-6 && two[1] > FAST_KG_PER_WEEK + 1e-6) {
      const add = Math.max(MIN_STEP, Math.round(((avg - FAST_KG_PER_WEEK) * KCAL_PER_WEEKLY_KG) / 50) * 50);
      state = { bonus: Math.min(MAX_BONUS, state.bonus + add), raisedOn: list[i].date, rate: Math.round(avg * 10) / 10 };
      raisedAt = at[i];
    } else if (waited && state.bonus > 0 && avg < FAST_KG_PER_WEEK / 2) {
      state = { bonus: 0, raisedOn: null, rate: null };
    }
  }
  if (!list.length || dayNo(today) - at[at.length - 1] > STALE_DAYS) return { bonus: 0, raisedOn: null, rate: null };
  return state;
}
