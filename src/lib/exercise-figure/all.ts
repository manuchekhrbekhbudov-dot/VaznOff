import type { Figure } from "./model";
import { FIGURES } from "./poses";
import { MORE_FIGURES } from "./poses-more";

/**
 * Ҳамаи одамчаҳо: 69-тои аввал ва 200-тои нав.
 * Саҳифаи аввали сайт танҳо poses.ts-ро мегирад (stage.ts), то дар браузер сабук монад.
 */
export const ALL_FIGURES: Record<string, Figure> = { ...FIGURES, ...MORE_FIGURES };
