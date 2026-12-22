/** Экрани «Имрӯз»: кори навбатии рӯз чист? Функсияи тоза, то як тугмаи асосӣ ҳамеша кори дурустро нишон диҳад. */
import type { Meal } from "./nutrition";

export const MAIN_MEALS = ["breakfast", "lunch", "dinner"] as const satisfies readonly Meal[];
export type MainMeal = (typeof MAIN_MEALS)[number];

/** Аз кадом соат вақти ҳамин хӯрок аст */
const FROM_HOUR: Record<MainMeal, number> = { breakfast: 5, lunch: 11, dinner: 17 };

/** Хӯроки асосии ҳамин соат (шабона — наҳорӣ) */
export function mealAt(hour: number): MainMeal {
  return hour >= FROM_HOUR.dinner ? "dinner" : hour >= FROM_HOUR.lunch ? "lunch" : "breakfast";
}

export type NextStep =
  | { kind: "start" } | { kind: "continue" } | { kind: "weigh" }
  | { kind: "meal"; meal: MainMeal }
  /** ҳоло коре нест, навбатӣ — ин хӯрок */
  | { kind: "wait"; meal: MainMeal }
  | { kind: "done" };

/**
 * Тартиб: тренировка (то иҷро нашавад) → вазн дар рӯзи вазнкашӣ → хӯроки ҳамин вақт.
 * Хӯроки гузашта, ки навишта нашудааст, талаб карда намешавад: онро дар «Хӯрок» навиштан мумкин аст.
 */
export function nextStep(o: {
  workout: "none" | "planned" | "started" | "done"; weighDue: boolean; hour: number; logged: ReadonlySet<Meal>; menu: boolean;
}): NextStep {
  if (o.workout === "started") return { kind: "continue" };
  if (o.workout === "planned") return { kind: "start" };
  if (o.weighDue) return { kind: "weigh" };
  if (!o.menu) return { kind: "done" };
  const open = MAIN_MEALS.filter((m) => o.hour >= FROM_HOUR[m]);
  const now = open[open.length - 1];
  if (now && !o.logged.has(now)) return { kind: "meal", meal: now };
  const later = MAIN_MEALS.find((m) => o.hour < FROM_HOUR[m] && !o.logged.has(m));
  return later ? { kind: "wait", meal: later } : { kind: "done" };
}
