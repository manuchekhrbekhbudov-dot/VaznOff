/**
 * Нақшаи ҳафта: кадом рӯз қувва, кадом рӯз кардио, кадом рӯз истироҳат.
 * Файли ҷудо, то формаи сабти ном тамоми генератори тренировкаро бор накунад.
 */
export type DayKind = "strength" | "cardio" | "rest";
export const STRENGTH_DAYS = 3;
export const CARDIO_DAYS = 2;
export const CARDIO_DAY_MINUTES = 45;

/** Фосилаҳо байни рӯзҳо (ҳафта давр мезанад), аз хурд ба калон */
function gaps(days: readonly number[]): number[] {
  const s = [...days].sort((a, b) => a - b);
  return s.map((d, i) => (i === s.length - 1 ? s[0] + 7 - d : s[i + 1] - d)).sort((a, b) => a - b);
}
function widerThan(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
function combinations(days: readonly number[], n: number): number[][] {
  if (n === 0) return [[]];
  return days.flatMap((d, i) => combinations(days.slice(i + 1), n - 1).map((rest) => [d, ...rest]));
}
/** n рӯзе, ки аз ҳам дуртаранд */
function spread(days: readonly number[], n: number): number[] {
  let best: number[] = [];
  let g: number[] = [];
  for (const c of combinations(days, Math.min(n, days.length))) {
    const x = gaps(c);
    if (!g.length || widerThan(x, g)) { best = c; g = x; }
  }
  return best;
}

/** Нақшаи ҳафта: 3 рӯз қувва, 2 рӯз кардио, 2 рӯз истироҳат. Дар марҳилаи 1 рӯзи кардио нест. */
export function weekKinds(trainingDays: readonly number[], stage: number): Record<number, DayKind> {
  const days = [...new Set(trainingDays)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  const out: Record<number, DayKind> = { 1: "rest", 2: "rest", 3: "rest", 4: "rest", 5: "rest", 6: "rest", 7: "rest" };
  const strength = spread(days, STRENGTH_DAYS);
  for (const d of strength) out[d] = "strength";
  if (stage === 1) return out;
  // аввал рӯзҳое, ки худи мизоҷ интихоб кардааст, баъд рӯзҳои озод
  const own = days.filter((d) => !strength.includes(d)).slice(0, CARDIO_DAYS);
  for (const d of own) out[d] = "cardio";
  const free = [7, 6, 5, 4, 3, 2, 1].filter((d) => out[d] === "rest");
  const rest = spread(free, Math.max(0, free.length - (CARDIO_DAYS - own.length)));
  for (const d of free) if (!rest.includes(d)) out[d] = "cardio";
  return out;
}
