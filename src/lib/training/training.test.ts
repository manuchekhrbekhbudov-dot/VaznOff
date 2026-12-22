import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/library.json";
import {
  buildDayPlan, focusFor, isoDow, type DayPlan, type LibExercise, type LibSubstitute, type TrainingProfile,
} from "./plan";
import { baseRange, exerciseRange, nextRepsBonus, nextWeight, weightWarning } from "./dumbbell";
import { adjustDays, checkStage, levelOfferAfter, shouldOfferDeload, weekMarks } from "./progress";

const lib = fixture.exercises as LibExercise[];
const subs = fixture.substitutes as LibSubstitute[];
const bySlug = (s: string) => lib.find((e) => e.slug === s)!;

// 2026-12-21 — душанбе
const MON = "2026-12-21";
const base: TrainingProfile = {
  age: 32, level: "beginner", stage: 1, location: "home", home_equipment: ["dumbbell"],
  pain_areas: [], light: false, training_days: [1, 3, 5],
};
const ctx = { date: MON, stageWeek: 1, weights: {}, deload: false, fatigueCut: false };

function workout(p: Partial<TrainingProfile>, c: Partial<typeof ctx> = {}) {
  const plan = buildDayPlan({ ...base, ...p }, { ...ctx, ...c }, lib, subs);
  if (plan.kind !== "workout") throw new Error("рӯзи истироҳат");
  return plan;
}
const main = (p: Extract<DayPlan, { kind: "workout" }>) => p.sections.find((s) => s.key === "main")!;
const minutes = (p: Extract<DayPlan, { kind: "workout" }>) => Object.fromEntries(p.sections.map((s) => [s.key, s.minutes]));

describe("вазни гантел", () => {
  it("ҷадвали синну сол", () => {
    expect(baseRange(22, "advanced")).toEqual({ min: 24, max: 32 });
    expect(baseRange(40, "beginner")).toEqual({ min: 8, max: 10 });
    expect(baseRange(70, "intermediate")).toEqual({ min: 5, max: 7 });
  });
  it("китф ва бозу нисф, пой +1–2", () => {
    expect(exerciseRange(30, "intermediate", { size: "small", muscle_group: "arms" })).toEqual({ min: 7, max: 10 });
    expect(exerciseRange(30, "intermediate", { size: "big", muscle_group: "legs" })).toEqual({ min: 15, max: 22 });
    expect(exerciseRange(30, "intermediate", { size: "big", muscle_group: "chest" })).toEqual({ min: 14, max: 20 });
  });
  it("+2 / +1 / 56+ ҳамеша +1, «Душвор» кам", () => {
    expect(nextWeight(10, "easy", 30, { size: "big", muscle_group: "legs" })).toBe(12);
    expect(nextWeight(5, "easy", 30, { size: "small", muscle_group: "arms" })).toBe(6);
    expect(nextWeight(10, "easy", 58, { size: "big", muscle_group: "legs" })).toBe(11);
    expect(nextWeight(10, "ok", 30, { size: "big", muscle_group: "legs" })).toBe(10);
    expect(nextWeight(10, "hard", 30, { size: "big", muscle_group: "legs" })).toBe(8);
    expect(nextWeight(1, "hard", 30, { size: "small", muscle_group: "arms" })).toBe(1);
    expect(nextWeight(10, "easy", 30, { size: "big", muscle_group: "chest" }, true)).toBe(8);
  });
  it("огоҳиҳо", () => {
    expect(weightWarning(12, { min: 10, max: 12 })).toBeNull();
    expect(weightWarning(14, { min: 10, max: 12 })).toBe("above_norm");
    expect(weightWarning(15, { min: 10, max: 12 })).toBe("too_heavy");
  });
  it("бе вазн: такрор зиёд мешавад", () => {
    expect(nextRepsBonus(0, "easy")).toBe(2);
    expect(nextRepsBonus(10, "easy")).toBe(10);
    expect(nextRepsBonus(0, "hard")).toBe(-2);
  });
});

describe("рӯзҳо ва самт", () => {
  it("рӯзи истироҳат", () => {
    const plan = buildDayPlan(base, { ...ctx, date: "2026-12-22" }, lib, subs);
    expect(plan.kind).toBe("rest");
    if (plan.kind === "rest") expect(plan.message).toContain("30 дақиқа пиёдагардӣ");
  });
  it("рӯзҳои ҷудо — тамоми бадан", () => {
    expect(focusFor(base, 1)).toBe("full");
    expect(focusFor(base, 3)).toBe("full");
  });
  it("рӯзҳои пай дар пай — поён/боло навбат", () => {
    const p = { ...base, level: "intermediate" as const, training_days: [1, 2, 4, 5] };
    expect([1, 2, 4, 5].map((d) => focusFor(p, d))).toEqual(["lower", "upper", "lower", "upper"]);
  });
  it("якшанбе → душанбе ҳам ҳамсоя аст", () => {
    const p = { ...base, training_days: [7, 1, 3] };
    expect(focusFor(p, 7)).not.toBe(focusFor(p, 1));
  });
  it("марҳилаи 4 — ҳамеша тақсим ва ду рӯзи ҳамсоя як хел нестанд", () => {
    const p = { ...base, stage: 4, level: "intermediate" as const, training_days: [1, 2, 4, 5] };
    const f = [1, 2, 4, 5].map((d) => focusFor(p, d));
    expect(f.every((x) => x === "upper" || x === "lower")).toBe(true);
    expect(f[0]).not.toBe(f[1]);
    expect(f[2]).not.toBe(f[3]);
  });
  it("пешрафта: 2 рӯзи сабук аз 5", () => {
    const p = { ...base, level: "advanced" as const, stage: 3, training_days: [1, 2, 3, 5, 6] };
    expect([1, 2, 3, 5, 6].map((d) => focusFor(p, d)).filter((f) => f === "light")).toHaveLength(2);
  });
});

describe("давомнокӣ (қисми 5)", () => {
  it("навомӯз 60 = 10 + 25 + 15 + 10", () => {
    const w = workout({});
    expect(w.minutes).toBe(60);
    expect(minutes(w)).toEqual({ warmup: 10, main: 25, cardio: 15, cooldown: 10 });
  });
  it("миёна 75", () => {
    expect(workout({ level: "intermediate", stage: 2, training_days: [1, 3, 5, 6] }).minutes).toBe(75);
  });
  it("пешрафта: 120 бо HIIT ва 60 дар рӯзи сабук", () => {
    const p = { level: "advanced" as const, stage: 3, location: "gym" as const, training_days: [1, 2, 3, 5, 6] };
    const long = workout(p);
    expect(minutes(long)).toEqual({ warmup: 15, main: 50, hiit: 15, cardio: 25, cooldown: 15 });
    const light = workout(p, { date: "2026-12-22" }); // сешанбе — рӯзи 2-юм
    expect(light.focus).toBe("light");
    expect(light.minutes).toBe(60);
  });
  it("«Хеле хаста» → 20% кӯтоҳтар", () => {
    const w = workout({ level: "intermediate", stage: 2, training_days: [1, 3, 5, 6] }, { fatigueCut: true });
    expect(w.minutes).toBeLessThanOrEqual(65);
    expect(w.minutes).toBeGreaterThanOrEqual(55);
    expect(main(w).items[0].sets).toBe(2);
  });
});

describe("марҳилаҳо (қисми 6)", () => {
  it("марҳилаи 1: 5–6 машқ, бе гантел, 12–15", () => {
    const w1 = workout({}, { stageWeek: 1 });
    expect(main(w1).items).toHaveLength(5);
    expect(main(w1).items.every((i) => i.weight_kg === null && !i.dumbbell)).toBe(true);
    expect(main(w1).items.every((i) => ["none", "pullup_bar"].includes(i.equipment))).toBe(true);
    expect(main(w1).items[0].sets).toBe(2);
    const w2 = workout({}, { stageWeek: 2 });
    expect(main(w2).items).toHaveLength(6);
    expect(main(w2).items[0].sets).toBe(3);
  });
  it("марҳилаи 2: 6 машқ, гантел, 3 × 10–12, вазн аз диапазон", () => {
    const w = workout({ stage: 2 });
    const items = main(w).items;
    expect(items).toHaveLength(6);
    expect(items.filter((i) => i.dumbbell).length).toBeGreaterThanOrEqual(4);
    const squat = items[0];
    expect(squat.slug).toBe("goblet_squat");
    expect(squat.reps).toBe("10–12");
    expect(squat.weight_kg).toBe(11); // пой: 10+1
    expect(squat.range).toEqual({ min: 11, max: 14 });
  });
  it("марҳилаи 3: даврӣ 7 машқ, 40/20, 3 давр", () => {
    const m = main(workout({ stage: 3, level: "intermediate" }));
    expect(m.format).toBe("circuit");
    expect(m.items).toHaveLength(7);
    expect(m.rounds).toBe(3);
    expect(m.items[0].reps).toContain("40 с");
  });
  it("марҳилаи 4: тақсим, 4 × 8–12, HIIT", () => {
    const w = workout({ stage: 4, level: "intermediate", location: "gym", training_days: [1, 3, 5, 6] });
    expect(["upper", "lower"]).toContain(w.focus);
    expect(main(w).items[0].sets).toBe(4);
    expect(main(w).items[0].reps).toBe("8–12");
    expect(w.sections.some((s) => s.key === "hiit")).toBe(true);
  });
  it("машқҳои асосӣ ҳар ҳафта мемонанд, дигарон иваз мешаванд", () => {
    const a = main(workout({ stage: 2 })).items.map((i) => i.slug);
    const b = main(workout({ stage: 2 }, { date: "2026-12-28" })).items.map((i) => i.slug);
    expect(b.slice(0, 3)).toEqual(a.slice(0, 3));
    expect(b).not.toEqual(a);
  });
  it("дар ҳафта ҳамаи гурӯҳҳои мушак", () => {
    const groups = new Set<string>();
    for (const d of ["2026-12-21", "2026-12-23", "2026-12-25"]) {
      main(workout({ stage: 2 }, { date: d })).items.forEach((i) => groups.add(i.muscle_group));
    }
    for (const g of ["legs", "chest", "back", "shoulders", "arms", "core"]) expect(groups).toContain(g);
  });
  it("ҳар машқ: сет × такрор ва истироҳат", () => {
    for (const i of main(workout({ stage: 2 })).items) {
      expect(i.sets).toBeGreaterThan(0);
      expect(i.reps).toMatch(/\d/);
      expect(i.rest_sec).toBeGreaterThan(0);
    }
  });
});

describe("хона, дард ва саломатӣ (қисмҳои 2, 7, 8)", () => {
  it("бе асбоб — танҳо вазни бадан", () => {
    const items = main(workout({ stage: 2, home_equipment: [] })).items;
    expect(items.every((i) => i.equipment === "none")).toBe(true);
    expect(items.every((i) => i.weight_kg === null)).toBe(true);
  });
  it("бе асбоб: «Осон» → такрор зиёд", () => {
    const sq = bySlug("squat_bw");
    const items = main(workout({ home_equipment: [] }, { stageWeek: 2, weights: { [sq.id]: { weight_kg: null, reps_bonus: 2 } } })).items;
    expect(items.find((i) => i.slug === "squat_bw")?.reps).toBe("14–17");
  });
  it("дарди зону → машқҳои зонуро иваз мекунад", () => {
    const w = workout({ stage: 2, pain_areas: ["knee"] });
    const items = main(w).items;
    for (const i of items) expect(bySlug(i.slug).stresses).not.toContain("knee");
    expect(items.some((i) => i.replaced_from)).toBe(true);
    expect(w.sections[0].steps.join(" ")).not.toContain("Нишасту хез");
    expect(w.sections[0].steps.join(" ")).toContain("Кӯпрук аз кос");
    // бе дарди зону — нишасту хез; калимаи англисӣ нест
    const ok = workout({ stage: 2 }).sections[0].steps.join(" ");
    expect(ok).toContain("Нишасту хез");
    expect(ok).not.toMatch(/[A-Za-z]/);
  });
  it("барномаи сабук: бе HIIT ва ҷаҳиш", () => {
    const w = workout({ stage: 4, level: "advanced", light: true, location: "gym", training_days: [1, 3, 5] });
    expect(w.sections.some((s) => s.key === "hiit")).toBe(false);
    for (const s of w.sections) for (const i of s.items) expect(bySlug(i.slug).high_impact).toBe(false);
  });
  it("зал: кардио дар дастгоҳ", () => {
    const w = workout({ location: "gym" });
    expect(w.sections.find((s) => s.key === "cardio")!.items[0].equipment).toBe("gym");
  });
  it("ҳафтаи сабук: вазн 20% камтар", () => {
    const g = bySlug("goblet_squat");
    const w = workout({ stage: 2 }, { deload: true, weights: { [g.id]: { weight_kg: 20, reps_bonus: 0 } } });
    expect(main(w).items[0].weight_kg).toBe(16);
  });
});

describe("гузаштан аз марҳила (80%)", () => {
  const days = [1, 3, 5];
  it("барвақт — не", () => {
    const r = checkStage({ stage: 1, stageStartedOn: "2026-12-21", today: "2026-12-28", days, doneDates: [] });
    expect(r.advance).toBe(false);
    expect(r.daysLeft).toBe(7);
  });
  it("2 ҳафта, 5 аз 6 (83%) — ҳа", () => {
    const done = ["2026-12-21", "2026-12-23", "2026-12-25", "2026-12-28", "2026-12-30"];
    const r = checkStage({ stage: 1, stageStartedOn: "2026-12-21", today: "2027-01-04", days, doneDates: done });
    expect(r.percent).toBe(83);
    expect(r.advance).toBe(true);
  });
  it("4 аз 6 (67%) — не, марҳила давом мекунад", () => {
    const done = ["2026-12-21", "2026-12-23", "2026-12-25", "2026-12-28"];
    const r = checkStage({ stage: 1, stageStartedOn: "2026-12-21", today: "2027-01-04", days, doneDates: done });
    expect(r.advance).toBe(false);
  });
  it("марҳилаи 4 — охирин", () => {
    expect(checkStage({ stage: 4, stageStartedOn: "2026-01-01", today: "2026-12-21", days, doneDates: [] }).advance).toBe(false);
  });
  it("пешниҳоди сатҳ", () => {
    expect(levelOfferAfter(2, "beginner")).toBe("intermediate");
    expect(levelOfferAfter(3, "intermediate")).toBe("advanced");
    expect(levelOfferAfter(1, "beginner")).toBeNull();
    expect(levelOfferAfter(3, "advanced")).toBeNull();
  });
  it("рӯзҳо барои сатҳи нав", () => {
    expect(adjustDays([1, 3, 5], 4, [1, 2, 4, 5])).toEqual([1, 2, 3, 5]);
    expect(adjustDays([1, 2, 3, 5, 6], 4, [1, 2, 4, 5])).toEqual([1, 2, 3, 5]);
  });
});

describe("гузаронидашуда ва баргаштан (қисми 9)", () => {
  it("2 ҳафта бе тренировка → ҳафтаи сабук", () => {
    expect(shouldOfferDeload({ today: "2027-01-10", lastActivity: "2026-12-27", deloadUntil: null, offeredOn: null })).toBe(true);
    expect(shouldOfferDeload({ today: "2027-01-05", lastActivity: "2026-12-27", deloadUntil: null, offeredOn: null })).toBe(false);
    expect(shouldOfferDeload({ today: "2027-01-10", lastActivity: "2026-12-27", deloadUntil: null, offeredOn: "2027-01-10" })).toBe(false);
    expect(shouldOfferDeload({ today: "2027-01-10", lastActivity: "2026-12-27", deloadUntil: "2027-01-12", offeredOn: null })).toBe(false);
  });
  it("ҳафта: иҷро, гузаронда, имрӯз", () => {
    const marks = weekMarks({ today: "2026-12-23", days: [1, 3, 5], doneDates: [], startDate: "2026-12-01" });
    expect(marks.map((m) => m.mark)).toEqual(["missed", "rest", "today", "rest", "planned", "rest", "rest"]);
    expect(isoDow("2026-12-20")).toBe(7);
  });
});
