import { describe, expect, it } from "vitest";
import {
  DAILY_DEFICIT, KCAL_FLOOR, KCAL_PER_KG_FAT, MAX_DEFICIT, MEAL_KEYS, MIN_DEFICIT, activityFactor, bmrOf, dailyTargets,
  estimateGoal, paceChoices, plannedDeficit, weeklyLossKg,
} from "./energy";

const base = { sex: "male" as const, weightKg: 105, heightCm: 178, age: 35, trainingDays: 3, goalKg: 85 };

describe("калорияи рӯзона", () => {
  it("формулаи Mifflin–St Jeor барои мард", () => {
    expect(bmrOf("male", 80, 180, 30)).toBe(10 * 80 + 6.25 * 180 - 5 * 30 + 5);
  });
  it("фаъолият аз 1,2 то 1,55", () => {
    expect([0, 1, 3, 4, 7].map(activityFactor)).toEqual([1.2, 1.375, 1.375, 1.55, 1.55]);
  });
  it("(10×вазн + 6,25×қад − 5×синну сол + 5) × фаъолият − 500", () => {
    // (1050 + 1112,5 − 175 + 5) × 1,375 − 500 = 2239,7
    const t = dailyTargets(base);
    expect(t.kcal).toBe(2240);
    expect(t.deficit).toBeLessThanOrEqual(DAILY_DEFICIT);
    expect(t.deficit).toBeGreaterThan(DAILY_DEFICIT - 10);
  });
  it("формулаи Mifflin–St Jeor барои зан: 166 ккал камтар аз мард", () => {
    expect(bmrOf("female", 80, 165, 30)).toBe(10 * 80 + 6.25 * 165 - 5 * 30 - 161);
    // (800 + 1031,25 − 150 − 161) × 1,375 − 500 = 1590,3
    const t = dailyTargets({ sex: "female", weightKg: 80, heightCm: 165, age: 30, trainingDays: 3, goalKg: 65 });
    expect(t.kcal).toBe(1600);
    expect(dailyTargets({ sex: "male", weightKg: 80, heightCm: 165, age: 30, trainingDays: 3, goalKg: 65 }).kcal - t.kcal).toBe(220);
  });
  it("ҳеҷ гоҳ камтар аз ҳад (мард 1500, зан 1200): ҳар қад, вазн, синну сол ва суръати тренер", () => {
    for (const weightKg of [50, 60, 80, 120, 250]) for (const heightCm of [140, 165, 200]) for (const age of [18, 45, 90])
      for (const sex of ["male", "female"] as const) for (const trainingDays of [0, 1, 5]) for (const trainerPct of [null, 0.5, 1.5]) {
        const t = dailyTargets({ sex, weightKg, heightCm, age, trainingDays, goalKg: weightKg - 5, trainerPct });
        expect(t.kcal).toBeGreaterThanOrEqual(KCAL_FLOOR[sex]);
        if (!t.floored) expect(t.deficit).toBeLessThanOrEqual(MAX_DEFICIT);
      }
    const low = dailyTargets({ sex: "male", weightKg: 60, heightCm: 160, age: 70, trainingDays: 1, goalKg: 55 });
    expect(low.kcal).toBe(1500);
    expect(dailyTargets({ sex: "female", weightKg: 50, heightCm: 150, age: 70, trainingDays: 1, goalKg: 45 }).kcal).toBe(1200);
    expect(low.floored).toBe(true);
  });
  it("сафеда 1,2–1,6 г ба 1 кг вазни мақсад", () => {
    const t = dailyTargets(base);
    expect([t.proteinMin, t.protein, t.proteinMax]).toEqual([102, 119, 136]);
  });
  it("вақтҳои хӯрок 25/35/25/15 ва якҷоя тамоми норм", () => {
    const t = dailyTargets(base);
    expect(MEAL_KEYS.map((m) => t.meals[m])).toEqual([560, 780, 560, 340]);
    expect(Math.abs(MEAL_KEYS.reduce((s, m) => s + t.meals[m], 0) - t.kcal)).toBeLessThanOrEqual(20);
  });
  it("ҳар вақти хӯрок аз 40% рӯз кам аст", () => {
    for (const w of [60, 90, 130, 200]) {
      const t = dailyTargets({ ...base, weightKg: w, goalKg: w - 5 });
      for (const m of MEAL_KEYS) expect(t.meals[m] / t.kcal).toBeLessThan(0.4);
    }
  });
  it("ба мақсад расид: камбуд нест", () => {
    const t = dailyTargets({ ...base, weightKg: 84 });
    expect(t.maintenance).toBe(true);
    expect(t.kcal).toBeGreaterThanOrEqual(t.tdee);
  });
  it("камшавии аз ҳад тез: норм зиёд мешавад, вале на болотар аз сарфи рӯз", () => {
    const t = dailyTargets(base);
    expect(dailyTargets({ ...base, bonus: 150 }).kcal - t.kcal).toBe(150);
    expect(dailyTargets({ ...base, bonus: 5000 }).kcal).toBeLessThanOrEqual(Math.ceil(t.tdee / 10) * 10);
  });
});

describe("суръат ва муҳлат", () => {
  it("тренер танҳо дар доираи 300–750 ккал интихоб мекунад", () => {
    expect(plannedDeficit(100)).toBe(500);
    expect(plannedDeficit(60, 0.5)).toBeGreaterThanOrEqual(MIN_DEFICIT);
    expect(plannedDeficit(200, 1.5)).toBe(MAX_DEFICIT);
    for (const kg of [55, 80, 110, 180]) {
      const list = paceChoices(kg);
      expect(new Set(list.map((x) => x.deficit)).size).toBe(list.length);
      for (const x of list) {
        expect(x.deficit).toBeGreaterThanOrEqual(MIN_DEFICIT);
        expect(x.deficit).toBeLessThanOrEqual(MAX_DEFICIT);
        expect(x.weeklyKg).toBeLessThan(1);
      }
    }
  });
  it("500 ккал дар рӯз ≈ 0,45 кг дар ҳафта", () => {
    expect(weeklyLossKg(500)).toBe(0.45);
  });
  it("санаи мақсад: 98 → 82 кг ≈ 35 ҳафта, суръат ҳеҷ гоҳ аз 1 кг зиёд нест", () => {
    const from = new Date("2026-01-01T00:00:00Z");
    const r = estimateGoal({ sex: "male", startKg: 98, goalKg: 82, heightCm: 178, age: 35, trainingDays: 3, from })!;
    expect(r.weeks).toBe(Math.ceil((16 * KCAL_PER_KG_FAT) / (500 * 7)));
    expect(r.perWeekKg).toBe(0.45);
    expect(r.date.toISOString().slice(0, 10)).toBe("2026-09-10");
    const fast = estimateGoal({ sex: "male", startKg: 200, goalKg: 190, heightCm: 180, trainerPct: 1.5 })!;
    expect(10 / fast.weeks).toBeLessThan(1);
  });
  it("агар ҳадди 1500 ккал камбудро хурд кунад, муҳлат дарозтар аст", () => {
    const o = { sex: "male" as const, startKg: 62, goalKg: 57, heightCm: 160, from: new Date("2026-01-01") };
    expect(estimateGoal({ ...o, age: 70, trainingDays: 1 })!.weeks).toBeGreaterThan(estimateGoal(o)!.weeks);
  });
  it("мақсад аз вазн зиёд: null", () => {
    expect(estimateGoal({ sex: "male", startKg: 80, goalKg: 85, heightCm: 180 })).toBeNull();
  });
});
