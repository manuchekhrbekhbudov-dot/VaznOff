/** Матнҳои кӯтоҳи машқ: ҳаҷм ва вазн. Функсияҳои тоза, ҳам барои сервер, ҳам барои телефон. */
import { workRest } from "../clock";
import { dec } from "../format";
import type { PlanItem, PlanSection } from "./plan";

/** «3 × 10–12», «4 давр × 40 с», «20 дақиқа» */
export function itemVolume(item: PlanItem, section: PlanSection): string {
  const wr = workRest(item.reps);
  if (wr) return `${section.rounds ?? item.sets} давр × ${wr.work} с`;
  if (section.key === "cardio" || section.format === "steady") return item.reps;
  return `${item.sets} × ${item.reps}${item.each_side ? " ҳар тараф" : ""}`;
}

/** «гантел 12 кг»; null — машқ бе вазн */
export function itemLoad(item: PlanItem): string | null {
  if (!item.uses_weight) return null;
  return item.weight_kg == null ? "вазнро худатон интихоб кунед" : `${item.dumbbell ? "гантел" : "вазн"} ${dec(item.weight_kg)} кг`;
}

export function itemLine(item: PlanItem, section: PlanSection): string {
  return [itemVolume(item, section), itemLoad(item)].filter(Boolean).join(", ");
}
