/**
 * Нақшаи ҳафта: кадом рӯз қувва, кадом рӯз кардио, кадом рӯз истироҳат.
 * Файли ҷудо, то формаи сабти ном тамоми генератори тренировкаро бор накунад.
 */
export type DayKind = "strength" | "cardio" | "rest";
export const STRENGTH_DAYS = 3;
export const CARDIO_DAYS = 2;
export const CARDIO_DAY_MINUTES = 45;
/** Ду ҳафтаи аввал (марҳилаи 1): роҳгардии кӯтоҳ */
export const INTRO_CARDIO_MINUTES = 25;
/** Мизоҷ шумора ва худи рӯзҳоро худаш интихоб мекунад: на камтар аз 3 рӯзи қувва, на зиёда аз 5 (2 рӯз истироҳат мемонад) */
export const MIN_TRAINING_DAYS = STRENGTH_DAYS;
export const MAX_TRAINING_DAYS = STRENGTH_DAYS + CARDIO_DAYS;

/** Рӯзҳо барои ҳисоби сарфи калория: дар марҳилаи 1 рӯзҳои иловагӣ танҳо 25 дақиқа роҳгардианд, фаъолияти миёнаро зиёд намекунанд */
export const activityDays = (days: readonly number[], stage: number): number => (stage === 1 ? Math.min(STRENGTH_DAYS, days.length) : days.length);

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

/** Нақшаи ҳафта: 3 рӯз қувва, 2 рӯз кардио, 2 рӯз истироҳат. Дар марҳилаи 1 кардио танҳо дар рӯзҳои иловагии худи мизоҷ. */
export function weekKinds(trainingDays: readonly number[], stage: number): Record<number, DayKind> {
  const days = [...new Set(trainingDays)].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  const out: Record<number, DayKind> = { 1: "rest", 2: "rest", 3: "rest", 4: "rest", 5: "rest", 6: "rest", 7: "rest" };
  const strength = spread(days, STRENGTH_DAYS);
  for (const d of strength) out[d] = "strength";
  // аввал рӯзҳое, ки худи мизоҷ интихоб кардааст, баъд рӯзҳои озод
  const own = days.filter((d) => !strength.includes(d)).slice(0, CARDIO_DAYS);
  for (const d of own) out[d] = "cardio";
  if (stage === 1) return out;
  const free = [7, 6, 5, 4, 3, 2, 1].filter((d) => out[d] === "rest");
  const rest = spread(free, Math.max(0, free.length - (CARDIO_DAYS - own.length)));
  for (const d of free) if (!rest.includes(d)) out[d] = "cardio";
  return out;
}
