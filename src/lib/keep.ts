/**
 * Баъди расидан ба мақсад вазифа дигар мешавад: вазнро дар доираи ±3% нигоҳ доштан.
 * Ҳолат аз таърихи вазн ҳисоб мешавад, дар база чизи иловагӣ нигоҳ дошта намешавад.
 */
import type { WeightPoint } from "./progress";
import type { Tick } from "./scale";

/** Тағйири вазн то 3% «нигоҳ доштан» ҳисоб мешавад (Stevens ва дигарон, 2006) */
export const KEEP_PCT = 3;
/** Канори шкала: каме аз доираи сабз берун, то баромадан аз он намоён бошад */
const EDGE_PCT = 5;

const round1 = (x: number) => Math.round(x * 10) / 10;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/** Доираи вазн баъди мақсад, кг */
export const keepRange = (goalKg: number) => ({ lo: round1(goalKg * (1 - KEEP_PCT / 100)), hi: round1(goalKg * (1 + KEEP_PCT / 100)) });

/** Аз вазни охирин: нигоҳ медорад ё не. null: вазн байни мақсад ва болои доира аст, инро танҳо таърих мегӯяд (keepOf). */
export const keepingNow = (nowKg: number, goalKg: number): boolean | null =>
  nowKg <= goalKg ? true : nowKg > keepRange(goalKg).hi ? false : null;

export type Keep = {
  /** аз кадом рӯз вазнро нигоҳ медорем; null — ҳоло кам мекунем (ё аз нав кам мекунем) */
  since: string | null;
  /** рӯзи аввалине, ки мизоҷ ба мақсад расид; null — ҳоло не ё аз аввал дар мақсад буд */
  reached: WeightPoint | null;
  /** доираи вазн, кг */
  lo: number;
  hi: number;
  /** ҳоло аз доира поён: бештар хӯрдан лозим */
  below: boolean;
};

/**
 * Расид ба мақсад → нигоҳ медорем. Вазн аз доира боло рафт → боз кам мекунем, то аз нав ба мақсад расад.
 * Барои ҳамин фарқи муқаррарии 1–2 кг (об, намак) нақшаро ҳар рӯз иваз намекунад.
 */
export function keepOf(points: readonly WeightPoint[], goalKg: number, startKg: number): Keep {
  const { lo, hi } = keepRange(goalKg);
  let since: string | null = null;
  let reached: WeightPoint | null = null;
  for (const p of points) {
    if (since === null && p.kg <= goalKg) {
      since = p.date;
      if (!reached && startKg > goalKg) reached = p;
    } else if (since !== null && p.kg > hi) {
      since = null;
    }
  }
  const now = points.length ? points[points.length - 1].kg : startKg;
  return { since, reached, lo, hi, below: since !== null && now < lo };
}

/** Чанд ҳафтаи пурра вазн нигоҳ дошта шуд */
export function keptWeeks(since: string, today: string): number {
  return Math.max(0, Math.floor(daysBetween(since, today) / 7));
}

/** Ҷои вазн дар шкалаи нигоҳ доштан, 0..100: мақсад 50, доираи сабз аз 20 то 80 (ниг. .scale-keep дар CSS) */
export function keepPercent(kg: number, goalKg: number): number {
  return Math.min(100, Math.max(0, 50 + ((kg / goalKg - 1) * 5000) / EDGE_PCT));
}

/** Хатчаҳои ҳамин шкала. Калонҳо сето: поёни доира, мақсад ва болои доира. */
export function keepTicks(goalKg: number): Tick[] {
  const { lo, hi } = keepRange(goalKg);
  const major: Record<number, number> = { 20: lo, 50: goalKg, 80: hi };
  return Array.from({ length: 41 }, (_, i) => i * 2.5)
    .map((at) => ({ at, major: at in major, kg: major[at] ?? goalKg * (1 + ((at - 50) * EDGE_PCT) / 5000) }));
}
