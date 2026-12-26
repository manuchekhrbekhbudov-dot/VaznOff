/** Маълумоти мизоҷ барои чат: функсияи тоза, то дар сервер, тест ва docs/PROOF.md якхела кор кунад */
import type { ChatContext, ChatDish } from "./chat";
import { KCAL_FLOOR, type Targets } from "./energy";
import type { Sex } from "./health";
import { formatDateTj } from "./labels";
import { MEAL_LABEL, swapOptions, type DayMenu, type FoodRow, type MenuItem, type MenuMeal } from "./nutrition";
import type { MedicalFlag } from "./safety";
import { mealAt } from "./today";
import { availableEquipment, isSafeFor, type DayPlan, type LibExercise, type TrainingProfile } from "./training/plan";

const LEVEL_RANK = { beginner: 1, intermediate: 2, advanced: 3 } as const;

/** Кардиои безарар барои ҳамин одам: дард, ҷаҳиш, сатҳ ва асбоби ӯ ба ҳисоб гирифта мешавад */
export function safeMoves(lib: readonly LibExercise[], p: TrainingProfile): { name: string; met: number }[] {
  const has = availableEquipment(p);
  return lib
    .filter((e) => (e.category === "cardio" || e.category === "hiit") && e.plan_use !== "none" && e.met != null && has.has(e.equipment)
      && LEVEL_RANK[e.level] <= LEVEL_RANK[p.level] && isSafeFor(p, e))
    .sort((a, b) => b.met! - a.met! || a.id - b.id)
    .map((e) => ({ name: e.name_tj, met: e.met! }));
}

const parts = (d: MenuItem) => d.ingredients.map((i) => i.name);

function ofMeal(m: MenuMeal): ChatDish | null {
  if (m.custom) return { meal: m.meal, slug: null, name: m.custom.name, label: MEAL_LABEL[m.meal], grams: m.custom.grams, kcal: m.custom.kcal };
  if (!m.dish || !m.kcal) return null;
  return { meal: m.meal, slug: m.dish.slug, name: m.dish.name, image: m.dish.image, ingredients: parts(m.dish), label: MEAL_LABEL[m.meal], grams: m.grams, kcal: m.kcal };
}

export function chatContext(o: {
  p: {
    sex: Sex; targets: Targets; weekTargets?: Targets; weeklyKg: number; eta: { weeks: number; date: Date } | null;
    /** баъди расидан ба мақсад */
    keep?: { since: string | null; lo: number; hi: number };
    currentWeight: number; goalKg: number; height_cm: number | string; medical: readonly MedicalFlag[]; askHealth: boolean;
  };
  foods: readonly FoodRow[]; week: readonly DayMenu[]; date: string; seed: string; hour: number;
  plan: DayPlan | null; done: boolean; time: string; library: readonly LibExercise[]; profile: TrainingProfile;
}): ChatContext {
  const { p, plan } = o;
  const day = o.week.find((d) => d.date === o.date);
  const menu = (day?.meals ?? []).flatMap((m) => ofMeal(m) ?? []);
  const meal = mealAt(o.hour);
  const now = menu.find((m) => m.meal === meal);
  const swaps: ChatDish[] = o.week.length
    ? swapOptions({ foods: o.foods, week: o.week, date: o.date, meal, targets: p.targets, basis: p.weekTargets, seed: o.seed, max: 2 })
        .map((x) => ({ meal, slug: x.slug, name: x.name, image: x.image, ingredients: parts(x), label: MEAL_LABEL[meal], grams: x.totalGrams, kcal: x.total }))
    : [];
  return {
    kcalFloor: KCAL_FLOOR[p.sex], kcal: p.targets.kcal, protein: p.targets.protein, water: p.targets.water, weeklyKg: p.weeklyKg,
    eta: p.eta && { weeks: p.eta.weeks, date: formatDateTj(p.eta.date) },
    keep: p.keep?.since ? { lo: p.keep.lo, hi: p.keep.hi } : null,
    kg: p.currentWeight, goalKg: p.goalKg, heightCm: Number(p.height_cm), medical: p.medical, askHealth: p.askHealth,
    menu, instead: [...(now ? [now] : []), ...swaps], foods: o.foods,
    workout: !plan ? null : plan.kind === "rest" ? { rest: true, done: o.done, title: "", minutes: 0, kcal: null, time: "" }
      : { rest: false, done: o.done, title: plan.title, minutes: plan.minutes, kcal: plan.kcal ?? null, time: o.time },
    moves: safeMoves(o.library, o.profile),
  };
}
