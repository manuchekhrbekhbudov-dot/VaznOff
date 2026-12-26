/**
 * Вазни гантел (дар ҳар даст, кг). Рақамҳои ҷадвал барои мард аст.
 * Барои зан: тамоми тана 50%, пой 60% (Nuzzo 2023: қувваи болои тана 50–60%, пой 60–70%-и мард; мо ҳадди поёнро мегирем).
 * Ҷадвали синну сол танҳо барои САНҶИШИ АВВАЛ аст. Вазни дуруст аз рӯи захираи қувва меёбад (RIR_RULE):
 * 10–12 бори тоза ва боз барои 2–3 бор қувва мемонад. Баъди ҳар машқ баҳои мизоҷ вазнро зиёд ё кам мекунад.
 * Китф ва бозу — нисф; пой — 1–2 кг зиёдтар.
 */
import type { Level, Sex } from "../health";

export type Range = { min: number; max: number };
export type ExerciseKind = { size: "big" | "small"; muscle_group: string };

const TABLE: { maxAge: number; ranges: Record<Level, Range> }[] = [
  { maxAge: 25, ranges: { beginner: { min: 10, max: 12 }, intermediate: { min: 16, max: 22 }, advanced: { min: 24, max: 32 } } },
  { maxAge: 35, ranges: { beginner: { min: 10, max: 12 }, intermediate: { min: 14, max: 20 }, advanced: { min: 22, max: 30 } } },
  { maxAge: 45, ranges: { beginner: { min: 8, max: 10 }, intermediate: { min: 12, max: 16 }, advanced: { min: 18, max: 26 } } },
  { maxAge: 55, ranges: { beginner: { min: 6, max: 8 }, intermediate: { min: 10, max: 14 }, advanced: { min: 14, max: 18 } } },
  { maxAge: 65, ranges: { beginner: { min: 5, max: 7 }, intermediate: { min: 7, max: 10 }, advanced: { min: 10, max: 14 } } },
  { maxAge: 200, ranges: { beginner: { min: 3, max: 5 }, intermediate: { min: 5, max: 7 }, advanced: { min: 7, max: 9 } } },
];

/** Диапазони асосӣ аз рӯи синну сол ва сатҳ */
export function baseRange(age: number, level: Level): Range {
  const row = TABLE.find((r) => age <= r.maxAge) ?? TABLE[TABLE.length - 1];
  return row.ranges[level];
}

const halfKg = (x: number) => Math.max(1, Math.round(x));

/** Диапазон барои машқи мушаххас */
export function exerciseRange(age: number, level: Level, ex: ExerciseKind, sex: Sex): Range {
  const man = manRange(age, level, ex);
  if (sex === "male") return man;
  const k = ex.muscle_group === "legs" ? 0.6 : 0.5;
  const min = halfKg(man.min * k);
  return { min, max: Math.max(min + 1, halfKg(man.max * k)) };
}

function manRange(age: number, level: Level, ex: ExerciseKind): Range {
  const r = baseRange(age, level);
  if (ex.muscle_group === "shoulders" || ex.muscle_group === "arms") {
    return { min: halfKg(r.min / 2), max: halfKg(r.max / 2) };
  }
  if (ex.muscle_group === "legs") return { min: r.min + 1, max: r.max + 2 };
  return r;
}

/** Қадами зиёд кардан пас аз «Осон»: калон +2, хурд +1; зан ва аз 56 сола боло ҳамеша +1 */
export function stepUp(age: number, ex: ExerciseKind, sex: Sex): number {
  if (age >= 56 || sex === "female") return 1;
  return ex.size === "big" ? 2 : 1;
}

/** Қадами кам кардан пас аз «Душвор» ё санҷиши ноком: калон −2, хурд −1; зан ҳамеша −1 */
export function stepDown(ex: ExerciseKind, sex: Sex): number {
  return sex === "male" && ex.size === "big" ? 2 : 1;
}

export const MIN_KG = 1;
export const MAX_KG = 150;

export type Rating = "easy" | "ok" | "hard";

/** Қоидаи интихоби вазн (захираи такрор, RIR 2–3): манбаъ дар docs/SOURCES.md */
export const RIR_RULE = "Вазни дуруст: 10–12 бор тоза мебардоред ва боз барои 2–3 бор қувва мемонад.";
/** Маънои баҳоҳо: боз чанд бор бардошта метавонистед */
export const RATING_HINT: Record<Rating, string> = { easy: "боз 4+ бор", ok: "боз 2–3 бор", hard: "0–1 бор" };

/** Вазни навбатӣ пас аз баҳо */
export function nextWeight(current: number, rating: Rating, age: number, ex: ExerciseKind, sex: Sex, failedTest = false): number {
  let w = current;
  if (failedTest) w -= stepDown(ex, sex);
  else if (rating === "easy") w += stepUp(age, ex, sex);
  else if (rating === "hard") w -= stepDown(ex, sex);
  return Math.max(MIN_KG, Math.min(MAX_KG, w));
}

/** Барои машқҳои бе вазн: «Осон» → +2 такрор, «Душвор» → −2 */
export function nextRepsBonus(current: number, rating: Rating): number {
  const v = rating === "easy" ? current + 2 : rating === "hard" ? current - 2 : current;
  return Math.max(-4, Math.min(10, v));
}

/** Баҳо иваз шуд ё дархост такрор шуд: таъсири баҳои пештараи ҳамин машқ гирифта мешавад, вагарна «Осон» ду бор +4 медод */
export const undoRating = (current: number, was: Rating | null | undefined): number =>
  was ? nextRepsBonus(current, was === "easy" ? "hard" : was === "hard" ? "easy" : "ok") : current;

/** Огоҳиҳо барои вазни интихобшуда */
export function weightWarning(weight: number, range: Range): "too_heavy" | "above_norm" | null {
  if (weight > range.max * 1.2) return "too_heavy";
  if (weight > range.max) return "above_norm";
  return null;
}

export const WARNING_TEXT = {
  too_heavy: "Ин вазн барои шумо вазнин аст, хатари ҷароҳат ҳаст. Боварӣ доред?",
  above_norm: "Вазн аз доираи санҷиш баланд аст: техникаро нигоҳ доред.",
} as const;

/** Ҳафтаи сабук: вазн 20% камтар */
export function deloadWeight(w: number): number {
  return Math.max(MIN_KG, Math.round(w * 0.8));
}
