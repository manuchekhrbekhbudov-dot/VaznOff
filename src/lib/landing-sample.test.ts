import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import library from "./training/__fixtures__/library.json";
import { DAILY_DEFICIT, KCAL_PER_KG_FAT, dailyTargets, estimateGoal } from "./energy";
import { LANDING_SAMPLE, LANDING_STAGE, SAMPLE_MAN as man } from "./landing-sample";
import { buildWeekMenu, type FoodRow } from "./nutrition";
import { addDays, buildDayPlan, type LibExercise, type LibSubstitute, type TrainingProfile } from "./training/plan";

const exercises = library.exercises as unknown as LibExercise[];

describe("намунаи саҳифаи аввал = натиҷаи худи барнома", () => {
  it("машқи рӯз", () => {
    const profile = {
      sex: man.sex,
      age: man.age, level: "beginner", stage: 2, location: "home", home_equipment: ["dumbbell"], pain_areas: [], light: false, no_jump: false,
      weight_kg: man.startKg, training_days: man.trainingDays,
    } as unknown as TrainingProfile;
    const plan = buildDayPlan(profile, { date: "2026-12-21", stageWeek: 2, weights: {}, deload: false, fatigueCut: false },
      exercises, library.substitutes as unknown as LibSubstitute[]);
    if (plan.kind !== "workout") throw new Error("рӯзи истироҳат");
    const main = plan.sections.find((s) => s.key === "main")!, cardio = plan.sections.find((s) => s.key === "cardio")!.items[0];
    expect(LANDING_SAMPLE.workout).toEqual({
      title: plan.title, minutes: plan.minutes, kcal: plan.kcal,
      moves: main.items.map((i) => ({ slug: i.slug, name: i.name, sets: i.sets, reps: i.reps, kg: i.weight_kg })),
      cardio: { name: cardio.name, reps: cardio.reps },
    });
  });

  it("се хӯроки рӯз: грамм ва ккал", () => {
    const targets = dailyTargets({ sex: man.sex, weightKg: man.startKg, heightCm: man.heightCm, age: man.age, trainingDays: man.trainingDays.length, goalKg: man.goalKg });
    const day = buildWeekMenu({ foods: foodsJson as unknown as FoodRow[], date: "2026-12-25", targets, seed: "namuna-94" }).find((d) => d.date === "2026-12-25")!;
    expect(LANDING_SAMPLE.dishes).toEqual((["breakfast", "lunch", "dinner"] as const).map((meal) => {
      const d = day.meals.find((x) => x.meal === meal)!;
      return { meal, slug: d.dish!.slug, name: d.dish!.name, grams: d.grams, kcal: d.kcal };
    }));
  });

  it("вазн: аз формула, на рақами аз худ бофта", () => {
    const eta = estimateGoal({ sex: man.sex, startKg: man.startKg, goalKg: man.goalKg, heightCm: man.heightCm, age: man.age, trainingDays: man.trainingDays.length })!;
    expect([LANDING_SAMPLE.weeks, LANDING_SAMPLE.weekly]).toEqual([eta.weeks, eta.perWeekKg]);
    const week = (DAILY_DEFICIT * 7) / KCAL_PER_KG_FAT;
    expect(LANDING_SAMPLE.weights).toEqual(LANDING_SAMPLE.weights.map((_, i) => ({ date: addDays("2026-10-04", i * 7), kg: Math.round((man.startKg - week * i) * 10) / 10 })));
  });

  it("машқҳои саҳна: ном аз китобхона, бе ҷаҳиш", () => {
    for (const s of LANDING_STAGE) {
      const e = exercises.find((x) => x.slug === s.slug);
      expect(e?.name_tj, s.slug).toBe(s.name);
      expect(e?.high_impact, s.slug).toBe(false);
    }
  });
});
