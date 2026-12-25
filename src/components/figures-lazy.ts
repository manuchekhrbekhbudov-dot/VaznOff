/**
 * 269 одамча калонанд (≈ 30 КБ). Дар рӯйхат ва дар экрани калон онҳо танҳо вақте бор мешаванд,
 * ки лозим шаванд, ва як бор барои ҳамаи саҳифаҳо.
 */
type Figures = typeof import("./ExerciseFigure");
let mod: Promise<Figures> | undefined;
export const loadFigures = (): Promise<Figures> =>
  (mod ??= import("./ExerciseFigure").catch((e: unknown) => { mod = undefined; throw e; }));
export type { Figures };
