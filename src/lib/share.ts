/** Расми натиҷа барои дӯстон: чӣ нишон додан мумкин аст. Функсияи тоза, бе база. */
import { tooFast } from "./review";

export type ShareFacts = {
  /** null: танҳо тренировкаҳо нишон дода мешаванд */
  kg: { lost: number; from: number; to: number } | null;
  weeks: number;
  workouts: number;
};

const MIN_KG = 1;
const MIN_WORKOUTS = 3;

/**
 * Вазн танҳо вақте ба расм меравад, ки натиҷа ҳақиқӣ ва бехатар бошад: на барои мизоҷе, ки аввал бояд
 * ба духтур равад, на аз доира поён ва на бо суръати хатарнок. null — ҳоло чизе барои нишон додан нест.
 */
export function shareFacts(o: { startKg: number; nowKg: number; days: number; workouts: number; hideKg: boolean }): ShareFacts | null {
  const lost = Math.round((o.startKg - o.nowKg) * 10) / 10;
  const kg = !o.hideKg && lost >= MIN_KG && !tooFast(lost, o.days) ? { lost, from: o.startKg, to: o.nowKg } : null;
  if (!kg && o.workouts < MIN_WORKOUTS) return null;
  return { kg, weeks: Math.max(1, Math.round(o.days / 7)), workouts: o.workouts };
}
