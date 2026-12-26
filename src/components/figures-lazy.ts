import { once } from "@/lib/net";

/**
 * 269 одамча калонанд (≈ 30 КБ). Дар рӯйхат ва дар экрани калон онҳо танҳо вақте бор мешаванд,
 * ки лозим шаванд, ва як бор барои ҳамаи саҳифаҳо.
 */
export type Figures = typeof import("./ExerciseFigure");
export const loadFigures = once((): Promise<Figures> => import("./ExerciseFigure"));
