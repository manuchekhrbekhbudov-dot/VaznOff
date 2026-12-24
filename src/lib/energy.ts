/**
 * Энергия: сарфи рӯзона, норми калория ва муҳлати расидан ба мақсад.
 * Функсияҳои тоза, бе вобастагӣ ба база. Манбаъҳо бо линк: docs/SOURCES.md
 *   — BMR: Mifflin–St Jeor (1990)
 *   — камбуд 500 ккал/рӯз; тренер метавонад то 750 (AHA/ACC/TOS 2013: 500 ё 750)
 *   — ҳеҷ гоҳ камтар аз 1500 ккал барои мард ва 1200 барои зан (AHA/ACC/TOS 2013: мард 1500–1800, зан 1200–1500)
 *   — сафеда 1,2–1,6 г барои ҳар кг вазни мақсад (мета-анализҳо)
 *   — об: EFSA 2010, мард 2,5 л ва зан 2 л дар рӯз ҳамроҳи хӯрок
 */
import type { Sex } from "./health";

export const KCAL_FLOOR: Record<Sex, number> = { male: 1500, female: 1200 };
export const DAILY_DEFICIT = 500;
export const MIN_DEFICIT = 300;
export const MAX_DEFICIT = 750;
export const KCAL_PER_KG_FAT = 7700;

export type MealKey = "breakfast" | "lunch" | "dinner" | "snack";
export const MEAL_KEYS: MealKey[] = ["breakfast", "lunch", "dinner", "snack"];
/** Тақсими калория: 25 / 35 / 25 / 15 % */
export const MEAL_SPLIT: Record<MealKey, number> = { breakfast: 0.25, lunch: 0.35, dinner: 0.25, snack: 0.15 };

/** Коэффисиенти фаъолият: бе тренировка 1,2; то 3 рӯз 1,375; 4 рӯз ва зиёд 1,55 */
export function activityFactor(trainingDays: number): number {
  return trainingDays >= 4 ? 1.55 : trainingDays >= 1 ? 1.375 : 1.2;
}

/** BMR бо формулаи Mifflin–St Jeor */
export function bmrOf(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "female" ? -161 : 5);
}

/**
 * Камбуди рӯзона. Муқаррарӣ 500 ккал. Агар тренер суръати ҳафтаинаро (% аз вазн) гузошта бошад,
 * он ба ккал табдил меёбад, вале ҳамеша дар доираи бехатари 300–750 мемонад.
 */
export function plannedDeficit(weightKg: number, trainerPct?: number | null): number {
  if (trainerPct == null) return DAILY_DEFICIT;
  const wanted = ((weightKg * trainerPct) / 100) * KCAL_PER_KG_FAT / 7;
  return Math.round(Math.min(MAX_DEFICIT, Math.max(MIN_DEFICIT, wanted)));
}

/** Суръатҳое, ки тренер интихоб карда метавонад: танҳо онҳое, ки камбудашон аз ҳам фарқ дорад */
export function paceChoices(weightKg: number): { pct: number; deficit: number; weeklyKg: number }[] {
  const out: { pct: number; deficit: number; weeklyKg: number }[] = [];
  for (let i = 5; i <= 15; i++) {
    const deficit = plannedDeficit(weightKg, i / 10);
    if (!out.some((x) => x.deficit === deficit)) out.push({ pct: i / 10, deficit, weeklyKg: weeklyLossKg(deficit) });
  }
  return out;
}

/** Камбуди ккал/рӯз → кг дар ҳафта */
export function weeklyLossKg(deficit: number): number {
  return Math.round(((deficit * 7) / KCAL_PER_KG_FAT) * 100) / 100;
}

export type Targets = {
  bmr: number; tdee: number; deficit: number; kcal: number; floored: boolean; maintenance: boolean;
  /** ккал, ки барои суст кардани камшавии аз ҳад тез илова шудааст (ниг. pace.ts) */
  bonus: number;
  protein: number; proteinMin: number; proteinMax: number; fat: number; carb: number;
  water: { min: number; max: number };
  meals: Record<MealKey, number>;
};

export function dailyTargets(o: {
  sex: Sex;
  weightKg: number; heightCm: number; age: number; trainingDays: number; goalKg: number;
  trainerPct?: number | null; maintenance?: boolean; bonus?: number;
}): Targets {
  const bmr = bmrOf(o.sex, o.weightKg, o.heightCm, o.age);
  const tdee = bmr * activityFactor(o.trainingDays);
  const maintenance = !!o.maintenance || o.weightKg <= o.goalKg;
  const planned = maintenance ? 0 : plannedDeficit(o.weightKg, o.trainerPct);
  // илова ҳеҷ гоҳ аз камбуд зиёд намешавад: норм аз сарфи рӯзона боло намеравад
  const bonus = Math.min(planned, Math.max(0, o.bonus ?? 0));
  const floor = KCAL_FLOOR[o.sex];
  const raw = tdee - planned + bonus;
  const floored = raw < floor;
  // ба боло яклухт мекунем, то камбуд ҳеҷ гоҳ аз нақша зиёд нашавад
  const kcal = Math.ceil(Math.max(floor, raw) / 10) * 10;
  const goal = Math.min(o.goalKg, o.weightKg);
  const protein = Math.round(1.4 * goal);
  const fat = Math.round((kcal * 0.275) / 9);
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const meals = Object.fromEntries(MEAL_KEYS.map((m) => [m, Math.round((kcal * MEAL_SPLIT[m]) / 10) * 10])) as Record<MealKey, number>;
  return {
    bmr: Math.round(bmr), tdee: Math.round(tdee), deficit: Math.round(tdee - kcal), kcal, floored, maintenance, bonus,
    protein, proteinMin: Math.round(1.2 * goal), proteinMax: Math.round(1.6 * goal), fat, carb,
    water: { min: 2, max: 2.5 },
    meals,
  };
}

/**
 * Санаи тахминии расидан ба мақсад: ҳар ҳафта аз рӯи камбуди воқеӣ (бо ҳисоби ҳадди поёни калория).
 * Агар синну сол ва рӯзҳои тренировка маълум набошанд, камбуди нақшавӣ гирифта мешавад.
 */
export function estimateGoal(o: {
  sex: Sex;
  startKg: number; goalKg: number; heightCm: number; age?: number | null; trainingDays?: number | null;
  trainerPct?: number | null; from?: Date;
}): { weeks: number; date: Date; perWeekKg: number } | null {
  if (!(o.goalKg < o.startKg)) return null;
  const deficitAt = (kg: number) => {
    const planned = plannedDeficit(kg, o.trainerPct);
    if (o.age == null || o.trainingDays == null) return planned;
    const tdee = bmrOf(o.sex, kg, o.heightCm, o.age) * activityFactor(o.trainingDays);
    return Math.max(100, tdee - Math.max(KCAL_FLOOR[o.sex], tdee - planned));
  };
  let w = o.startKg;
  let weeks = 0;
  while (w > o.goalKg + 1e-9 && weeks < 520) {
    w -= (deficitAt(w) * 7) / KCAL_PER_KG_FAT;
    weeks++;
  }
  const date = new Date((o.from ?? new Date()).getTime() + weeks * 7 * 86400000);
  return { weeks, date, perWeekKg: weeklyLossKg(deficitAt(o.startKg)) };
}
