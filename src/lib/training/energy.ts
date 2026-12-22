/**
 * ≈ ккал-и машқ: MET × вазн (кг) × соат. Танҳо вақти кор ҳисоб мешавад, истироҳат не.
 * MET-ҳо аз 2024 Compendium of Physical Activities (манбаъ: docs/SOURCES.md). Дар сайт ҳамеша бо «≈».
 */

/** 02024: ҳаракатҳои сабук бо вазни бадан */
export const MET_WARMUP = 2.8;
/** 02101: кашиш */
export const MET_STRETCH = 2.3;
/** Фарзия: як такрори ором ≈ 4 сония (2 боло, 2 поён) */
export const SEC_PER_REP = 4;
/** Муқоисаи машқҳо: 10 дақиқаи кор */
export const SEC_PER_MOVE = 600;

/** Вақти кор дар ҳамаи сетҳо, сония: «10–12», «30–45 с», «40 с кор / 20 с истироҳат», «20 дақиқа» */
export function activeSeconds(sets: number, reps: string, eachSide = false): number {
  const m = reps.match(/^\s*(\d+)(?:\s*–\s*(\d+))?\s*(дақиқа|с(?!\p{L}))?/u);
  if (!m) return 0;
  const n = m[2] ? (Number(m[1]) + Number(m[2])) / 2 : Number(m[1]);
  const one = m[3] === "дақиқа" ? n * 60 : m[3] === "с" ? n : n * SEC_PER_REP;
  return Math.round(one * sets * (eachSide ? 2 : 1));
}

export function kcalOf(met: number | null | undefined, weightKg: number, seconds: number): number | null {
  if (!met || !(weightKg > 0) || !(seconds > 0)) return null;
  return Math.round((met * weightKg * seconds) / 3600);
}
