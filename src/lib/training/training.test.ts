import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/library.json";
import {
  REST_MESSAGE, addDays, availableEquipment, buildDayPlan, defaultDose, focusFor, holdSeconds, isSafeFor, isStepEachSide, isoDow, mustNotJump, swapReps, weekKinds, warmupSteps,
  type DayKind, type DayPlan, type Equipment, type LibExercise, type LibSubstitute, type Pain, type TrainingProfile,
} from "./plan";
import { RIR_RULE, baseRange, exerciseRange, nextRepsBonus, nextWeight, undoRating, weightWarning } from "./dumbbell";
import { MET_STRETCH, MET_WARMUP, activeSeconds, kcalOf } from "./energy";
import { activityDays } from "./week";
import { adjustDays, checkStage, dayMark, hasPledge, lastMissed, isStopped, levelOfferAfter, shouldOfferDeload, weekMarks } from "./progress";
import { itemLine } from "./text";

const lib = fixture.exercises as LibExercise[];
const subs = fixture.substitutes as LibSubstitute[];
const bySlug = (s: string) => lib.find((e) => e.slug === s)!;

// 2026-12-21 — душанбе
const MON = "2026-12-21";
const DAYS = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
const base: TrainingProfile = {
  sex: "male", age: 32, level: "beginner", stage: 2, location: "home", home_equipment: ["dumbbell"],
  pain_areas: [], light: false, no_jump: false, weight_kg: 95, training_days: [1, 3, 5],
};
const ctx = { date: MON, stageWeek: 1, weights: {}, deload: false, fatigueCut: false };

const dayPlan = (p: Partial<TrainingProfile>, c: Partial<typeof ctx> = {}) => buildDayPlan({ ...base, ...p }, { ...ctx, ...c }, lib, subs);
function workout(p: Partial<TrainingProfile>, c: Partial<typeof ctx> = {}) {
  const plan = dayPlan(p, c);
  if (plan.kind !== "workout") throw new Error("рӯзи истироҳат");
  return plan;
}
type Workout = Extract<DayPlan, { kind: "workout" }>;
const main = (p: Workout) => p.sections.find((s) => s.key === "main")!;
const section = (p: Workout, key: string) => p.sections.find((s) => s.key === key);

describe("вазни гантел", () => {
  it("ҷадвали синну сол", () => {
    expect(baseRange(22, "advanced")).toEqual({ min: 24, max: 32 });
    expect(baseRange(40, "beginner")).toEqual({ min: 8, max: 10 });
    expect(baseRange(70, "intermediate")).toEqual({ min: 5, max: 7 });
  });
  it("китф ва бозу нисф, пой +1–2", () => {
    expect(exerciseRange(30, "intermediate", { size: "small", muscle_group: "arms" }, "male")).toEqual({ min: 7, max: 10 });
    expect(exerciseRange(30, "intermediate", { size: "big", muscle_group: "legs" }, "male")).toEqual({ min: 15, max: 22 });
    expect(exerciseRange(30, "intermediate", { size: "big", muscle_group: "chest" }, "male")).toEqual({ min: 14, max: 20 });
  });
  it("+2 / +1 / 56+ ҳамеша +1, «Душвор» кам", () => {
    expect(nextWeight(10, "easy", 30, { size: "big", muscle_group: "legs" }, "male")).toBe(12);
    expect(nextWeight(5, "easy", 30, { size: "small", muscle_group: "arms" }, "male")).toBe(6);
    expect(nextWeight(10, "easy", 58, { size: "big", muscle_group: "legs" }, "male")).toBe(11);
    expect(nextWeight(10, "ok", 30, { size: "big", muscle_group: "legs" }, "male")).toBe(10);
    expect(nextWeight(10, "hard", 30, { size: "big", muscle_group: "legs" }, "male")).toBe(8);
    expect(nextWeight(1, "hard", 30, { size: "small", muscle_group: "arms" }, "male")).toBe(1);
    expect(nextWeight(10, "easy", 30, { size: "big", muscle_group: "chest" }, "male", true)).toBe(8);
  });
  it("зан: гантели аввал сабуктар, қадамҳо ҳамеша 1 кг", () => {
    expect(exerciseRange(30, "beginner", { size: "big", muscle_group: "chest" }, "female")).toEqual({ min: 5, max: 6 });
    expect(exerciseRange(30, "beginner", { size: "big", muscle_group: "legs" }, "female")).toEqual({ min: 7, max: 8 });
    expect(nextWeight(6, "easy", 30, { size: "big", muscle_group: "legs" }, "female")).toBe(7);
    expect(nextWeight(6, "hard", 30, { size: "big", muscle_group: "legs" }, "female")).toBe(5);
    for (const age of [18, 30, 50, 80]) for (const level of ["beginner", "intermediate", "advanced"] as const)
      for (const g of ["legs", "chest", "back", "shoulders", "arms"]) {
        const ex = { size: "big" as const, muscle_group: g };
        const w = exerciseRange(age, level, ex, "female"), m = exerciseRange(age, level, ex, "male");
        expect(w.min).toBeGreaterThanOrEqual(1);
        expect(w.max).toBeGreaterThan(w.min);
        expect(w.min).toBeLessThanOrEqual(m.min);
      }
  });
  it("огоҳиҳо", () => {
    expect(weightWarning(12, { min: 10, max: 12 })).toBeNull();
    expect(weightWarning(14, { min: 10, max: 12 })).toBe("above_norm");
    expect(weightWarning(15, { min: 10, max: 12 })).toBe("too_heavy");
  });
  it("вазн аз рӯи захираи қувва, на танҳо синну сол: баҳо онро зиёд ё кам мекунад", () => {
    expect(RIR_RULE).toMatch(/10–12 бор тоза/);
    expect(RIR_RULE).toMatch(/2–3 бор қувва мемонад/);
    let w = baseRange(30, "beginner").min;
    for (const r of ["easy", "easy", "ok", "hard"] as const) w = nextWeight(w, r, 30, { size: "big", muscle_group: "chest" }, "male");
    expect(w).toBe(12); // 10 → 12 → 14 → 14 → 12
  });
  it("бе вазн: такрор зиёд мешавад", () => {
    expect(nextRepsBonus(0, "easy")).toBe(2);
    expect(nextRepsBonus(10, "easy")).toBe(10);
    expect(nextRepsBonus(0, "hard")).toBe(-2);
  });
  it("баҳоро боз пахш кардан ё иваз кардан ду бор ҳисоб намешавад", () => {
    const rate = (now: number, was: "easy" | "ok" | "hard" | null, next: "easy" | "ok" | "hard") => nextRepsBonus(undoRating(now, was), next);
    const once = rate(4, null, "easy");
    expect(once).toBe(6);
    expect(rate(once, "easy", "easy")).toBe(6);
    expect(rate(once, "easy", "ok")).toBe(4);
    expect(rate(once, "easy", "hard")).toBe(2);
    expect(rate(rate(4, null, "hard"), "hard", "easy")).toBe(6);
    expect(undoRating(4, undefined)).toBe(4);
  });
});

describe("ҳафта: 3 рӯз қувва + 20 дақ. кардио, 2 рӯз 45 дақ. кардио, 2 рӯз истироҳат", () => {
  const count = (k: Record<number, DayKind>) => ["strength", "cardio", "rest"].map((x) => Object.values(k).filter((v) => v === x).length);
  const sets = (n: number, from = 1): number[][] => (n === 0 ? [[]] : from > 7 ? [] : [...sets(n - 1, from + 1).map((s) => [from, ...s]), ...sets(n, from + 1)]);
  it("барои ҳар интихоби рӯзҳо (аз 3 то 7)", () => {
    for (const n of [3, 4, 5, 6, 7]) for (const days of sets(n)) for (const stage of [2, 3, 4]) {
      const k = weekKinds(days, stage);
      expect(count(k), days.join()).toEqual([3, 2, 2]);
      // рӯзҳои қувва танҳо аз рӯзҳои интихобшуда
      for (let d = 1; d <= 7; d++) if (k[d] === "strength") expect(days).toContain(d);
    }
  });
  it("рӯзҳои қувва то ҳадди имкон дур аз ҳам", () => {
    expect(weekKinds([1, 2, 3, 5, 6], 3)).toMatchObject({ 1: "strength", 3: "strength", 5: "strength" });
  });
  it("навкор, 2 ҳафтаи аввал: танҳо 3 рӯз, 20–30 дақиқа, бе кардио", () => {
    expect(count(weekKinds([1, 3, 5], 1))).toEqual([3, 0, 4]);
    // рӯзҳои иловагиро худи мизоҷ интихоб кардааст: дар онҳо 25 дақиқа роҳгардӣ
    for (const n of [4, 5]) for (const days of sets(n)) {
      const k = weekKinds(days, 1);
      expect(count(k), days.join()).toEqual([3, n - 3, 7 - n]);
      expect(Object.keys(k).map(Number).filter((d) => k[d] !== "rest")).toEqual(days);
    }
    expect([[1, 3, 5], [1, 2, 3, 5, 6]].map((d) => [activityDays(d, 1), activityDays(d, 2)])).toEqual([[3, 3], [3, 5]]);
    const walk = workout({ stage: 1, training_days: [1, 2, 3, 5, 6] }, { date: DAYS[1] });
    expect([walk.focus, walk.minutes]).toEqual(["cardio", 25]);
    for (const stageWeek of [1, 2]) for (const date of [DAYS[0], DAYS[2], DAYS[4]]) for (const location of ["home", "gym"] as const) for (const weight_kg of [70, 130]) {
      const w = workout({ stage: 1, location, weight_kg, no_jump: weight_kg > 100 }, { date, stageWeek });
      expect(w.minutes).toBeGreaterThanOrEqual(20);
      expect(w.minutes).toBeLessThanOrEqual(30);
      expect(w.sections.map((s) => s.key)).toEqual(["warmup", "main", "cooldown"]);
      expect(main(w).items.every((i) => i.weight_kg === null && ["none", "pullup_bar"].includes(i.equipment))).toBe(true);
    }
  });
  it("рӯзи қувва: гармкунӣ, машқҳо, 20 дақиқа кардио, кашиш", () => {
    for (const level of ["beginner", "intermediate", "advanced"] as const) for (const location of ["home", "gym"] as const) {
      const w = workout({ level, location });
      expect(w.sections.map((s) => s.key)).toEqual(["warmup", "main", "cardio", "cooldown"]);
      expect(section(w, "cardio")!.minutes).toBe(20);
      expect(w.minutes).toBe(w.sections.reduce((s, x) => s + x.minutes, 0));
      expect(w.minutes).toBeLessThanOrEqual(80);
    }
  });
  it("рӯзи кардио: 45 дақиқа роҳгардии тез ё велосипед", () => {
    const kinds = weekKinds(base.training_days, 2);
    const cardio = DAYS.filter((_, i) => kinds[i + 1] === "cardio");
    expect(cardio).toHaveLength(2);
    for (const date of cardio) {
      const w = workout({}, { date });
      expect(w.focus).toBe("cardio");
      expect(w.minutes).toBe(45);
      expect(["brisk_walk", "bike_outdoor", "stationary_bike"]).toContain(w.sections[0].items[0].slug);
    }
    const withBike = cardio.map((date) => workout({ home_equipment: ["bike"] }, { date }).sections[0].items[0].slug);
    expect(new Set(withBike).size).toBe(2);
  });
  it("рӯзи истироҳат: фаъол", () => {
    const rest = DAYS.filter((_, i) => weekKinds(base.training_days, 2)[i + 1] === "rest");
    for (const date of rest) expect(dayPlan({}, { date })).toEqual({ kind: "rest", date, message: REST_MESSAGE });
    expect(REST_MESSAGE).toMatch(/30 дақиқа пиёдагардии ором/);
  });
});

describe("самти рӯз", () => {
  it("рӯзҳои ҷудо: тамоми бадан; ҳамсоя: поён ва боло навбат", () => {
    expect([1, 3, 5].map((d) => focusFor(base, d))).toEqual(["full", "full", "full"]);
    const f = [1, 2, 3].map((d) => focusFor({ ...base, training_days: [1, 2, 3] }, d));
    expect(f).toEqual(["lower", "upper", "lower"]);
    // якшанбе ва душанбе ҳам ҳамсояанд
    expect(focusFor({ ...base, training_days: [7, 1, 4] }, 7)).not.toBe(focusFor({ ...base, training_days: [7, 1, 4] }, 1));
  });
  it("марҳилаи 4: боло, поён, тамоми бадан: ҳар мушак 2 бор", () => {
    const p = { ...base, stage: 4, training_days: [1, 3, 5, 6] };
    const k = weekKinds(p.training_days, 4);
    const f = [1, 2, 3, 4, 5, 6, 7].filter((d) => k[d] === "strength").map((d) => focusFor(p, d));
    expect(f).toHaveLength(3);
    for (const half of ["upper", "lower"]) expect(f.filter((x) => x === half || x === "full").length).toBeGreaterThanOrEqual(2);
  });
  it("дар ҳафта ҳамаи гурӯҳҳои мушак", () => {
    const groups = new Set([DAYS[0], DAYS[2], DAYS[4]].flatMap((date) => main(workout({}, { date })).items.map((i) => i.muscle_group)));
    for (const g of ["legs", "chest", "back", "shoulders", "arms", "core"]) expect(groups).toContain(g);
  });
});

describe("марҳилаҳо", () => {
  it("марҳилаи 1: 4–5 машқи бе асбоб, 2 × 12–15", () => {
    const w1 = main(workout({ stage: 1 })), w2 = main(workout({ stage: 1 }, { stageWeek: 2 }));
    expect([w1.items.length, w2.items.length]).toEqual([4, 5]);
    expect(w1.items[0]).toMatchObject({ sets: 2, reps: "12–15", rest_sec: 60 });
  });
  it("марҳилаи 2: 3 × 10–12, гантел аз диапазон", () => {
    const items = main(workout({})).items;
    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ slug: "goblet_squat", sets: 3, reps: "10–12", weight_kg: 11, range: { min: 11, max: 14 } });
    expect(items.filter((i) => i.dumbbell).length).toBeGreaterThanOrEqual(3);
  });
  it("марҳилаи 3: даврӣ, 40/20", () => {
    const m = main(workout({ stage: 3, level: "intermediate" }));
    expect(m).toMatchObject({ format: "circuit", rounds: 3 });
    expect(m.items).toHaveLength(7);
    expect(m.items[0].reps).toBe("40 с кор / 20 с истироҳат");
    expect(main(workout({ stage: 3, level: "intermediate" }, { stageWeek: 4 })).rounds).toBe(4);
  });
  it("марҳилаи 4: 4 × 8–12, 10 дақиқа HIIT + 10 дақиқа кардио, HIIT на ду рӯз пай дар пай", () => {
    const p = { stage: 4, level: "advanced" as const, location: "gym" as const, training_days: [1, 2, 4, 6] };
    const strong = DAYS.map((date) => dayPlan(p, { date })).filter((x): x is Workout => x.kind === "workout" && x.focus !== "cardio");
    expect(strong).toHaveLength(3);
    expect(main(strong[0]).items[0]).toMatchObject({ sets: 4, reps: "8–12" });
    const hiit = strong.filter((w) => section(w, "hiit"));
    expect(hiit.length).toBeGreaterThan(0);
    for (const w of hiit) expect([section(w, "hiit")!.minutes, section(w, "cardio")!.minutes]).toEqual([10, 10]);
    const dows = hiit.map((w) => isoDow(w.date));
    for (const d of dows) expect(dows).not.toContain((d % 7) + 1);
  });
  it("машқҳои асосӣ ҳар ҳафта мемонанд, дигарон иваз мешаванд", () => {
    const a = main(workout({})).items.map((i) => i.slug), b = main(workout({}, { date: "2026-12-28" })).items.map((i) => i.slug);
    expect(b.slice(0, 3)).toEqual(a.slice(0, 3));
    expect(b).not.toEqual(a);
  });
  it("«Хеле хаста» → 20% кӯтоҳтар", () => {
    const full = workout({ level: "intermediate" }), cut = workout({ level: "intermediate" }, { fatigueCut: true });
    expect(cut.minutes / full.minutes).toBeLessThanOrEqual(0.85);
    expect(cut.minutes / full.minutes).toBeGreaterThanOrEqual(0.6);
    expect(section(cut, "cardio")!.minutes).toBe(15);
  });
  it("ҳафтаи сабук: вазн 20% камтар", () => {
    const g = bySlug("goblet_squat");
    expect(main(workout({}, { deload: true, weights: { [g.id]: { weight_kg: 20, reps_bonus: 0 } } })).items[0].weight_kg).toBe(16);
  });
  it("бе асбоб: «Осон» → такрор зиёд", () => {
    const sq = bySlug("squat_bw");
    const items = main(workout({ stage: 1, home_equipment: [] }, { weights: { [sq.id]: { weight_kg: null, reps_bonus: 2 } } })).items;
    expect(items.find((i) => i.slug === "squat_bw")?.reps).toBe("14–17");
  });
});

describe("≈ккал аз рӯи MET", () => {
  it("MET-ҳои супориш (Compendium 2024)", () => {
    const want: Record<string, number> = {
      jump_rope: 11.8, burpee: 11, kettlebell_swing: 9.8, stair_climb: 9.3, running: 8.5, uphill_walk: 7, brisk_walk: 4.8, goblet_squat: 3.5,
    };
    for (const [slug, met] of Object.entries(want)) expect(Number(bySlug(slug).met), slug).toBe(met);
  });
  it("ҳар машқи китобхона: MET, мушакҳо, хато, варианти осон ва хонагӣ", () => {
    for (const e of lib) {
      // дар барнома танҳо машқҳое, ки калория месӯзанд; 1.0 (қариб ҳеҷ) танҳо дар китобхона
      expect(Number(e.met), e.slug).toBeGreaterThanOrEqual(e.plan_use === "none" ? 1 : 2);
      expect(Number(e.met), e.slug).toBeLessThanOrEqual(12);
      for (const x of [e.muscles, e.mistake, e.easy_variant, e.home_variant]) expect(x?.length ?? 0, e.slug).toBeGreaterThanOrEqual(3);
    }
  });
  it("ккал = MET × вазн × соат, танҳо вақти кор", () => {
    expect(kcalOf(4.8, 100, 45 * 60)).toBe(360);
    expect(activeSeconds(3, "10–12")).toBe(132); // 3 × 11 × 4 с
    expect(activeSeconds(3, "10–12", true)).toBe(264);
    expect(activeSeconds(3, "30–45 с")).toBe(113);
    expect(activeSeconds(4, "40 с кор / 20 с истироҳат")).toBe(160); // истироҳат ҳисоб нест
    expect(activeSeconds(1, "20 дақиқа")).toBe(1200);
    expect(kcalOf(null, 100, 60)).toBeNull();
    const w = workout({});
    for (const i of main(w).items) expect(i.kcal).toBe(kcalOf(i.met, 95, activeSeconds(i.sets, i.reps, i.each_side)));
    expect(section(w, "warmup")!.kcal).toBe(kcalOf(MET_WARMUP, 95, 600));
    expect(section(w, "cooldown")!.kcal).toBe(kcalOf(MET_STRETCH, 95, 300));
    expect(w.kcal).toBe(w.sections.reduce((s, x) => s + (x.kcal ?? 0), 0));
  });
  it("одами вазнинтар бештар сарф мекунад", () => {
    expect(workout({ weight_kg: 125 }).kcal!).toBeGreaterThan(workout({ weight_kg: 75 }).kcal!);
  });
  it("матни машқ", () => {
    const w = workout({});
    expect(itemLine(main(w).items[0], main(w))).toBe("3 × 10–12, гантел 11 кг");
    expect(itemLine(section(w, "cardio")!.items[0], section(w, "cardio")!)).toBe("20 дақиқа");
  });
});

describe("бехатарӣ: BMI аз 30 боло, дарди зону ё миён", () => {
  const JUMPS = ["burpee", "jump_rope", "jumping_jack", "high_knees", "squat_jump", "mountain_climber", "running", "stair_climb"];
  it("кай ҷаҳиш манъ аст", () => {
    const j = (bmi: number, pain_areas: Pain[] = [], light = false) => mustNotJump({ bmi, pain_areas, light });
    expect([j(29.9), j(30), j(24, ["knee"]), j(24, ["back"]), j(24, ["shoulder"]), j(24, [], true)]).toEqual([false, true, true, true, false, true]);
  });
  it("бе ҷаҳиш, берпи ва ресмон; ба ҷояш роҳгардӣ, роҳ ба боло, велосипед, эллипсоид", () => {
    const seen = new Set<string>();
    for (const location of ["gym", "home"] as const) for (const pain_areas of [[], ["knee"], ["back"]] as Pain[][])
      for (const stage of [1, 2, 3, 4]) for (const level of ["beginner", "intermediate", "advanced"] as const)
        for (let week = 0; week < 4; week++) for (const day of DAYS) {
          const date = new Date(Date.parse(day) + week * 7 * 86400000).toISOString().slice(0, 10);
          const plan = dayPlan({ stage, level, location, pain_areas, no_jump: true, home_equipment: ["dumbbell", "rope", "bike", "kettlebell"], training_days: [1, 3, 5, 6] }, { date });
          if (plan.kind !== "workout") continue;
          for (const s of plan.sections) for (const i of s.items) {
            const e = bySlug(i.slug);
            expect(e.high_impact, i.slug).toBe(false);
            expect(JUMPS, i.slug).not.toContain(i.slug);
            for (const pain of pain_areas) expect(e.stresses, i.slug).not.toContain(pain);
            if (s.key === "cardio") seen.add(i.slug);
          }
        }
    for (const slug of ["brisk_walk", "uphill_walk", "stationary_bike", "elliptical"]) expect(seen).toContain(slug);
  });
  it("ҳар нақшаи тасодуфӣ: машқи безарар, асбоби худи мизоҷ, на аз сатҳаш баланд", () => {
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 16807) % 2147483647; return seed % n; };
    const LEVELS = ["beginner", "intermediate", "advanced"] as const;
    const EQUIP: Equipment[] = ["dumbbell", "kettlebell", "band", "pullup_bar", "rope", "bike"];
    for (let i = 0; i < 1500; i++) {
      const pain_areas = (["knee", "back", "shoulder"] as Pain[]).filter(() => rnd(4) === 0);
      const light = rnd(6) === 0, bmi = 20 + rnd(25);
      const p: TrainingProfile = {
        sex: i % 2 ? "female" : "male", age: 18 + rnd(62), level: LEVELS[rnd(3)], stage: 1 + rnd(4), location: rnd(2) ? "gym" : "home", home_equipment: EQUIP.filter(() => rnd(2) === 0),
        pain_areas, light, no_jump: mustNotJump({ bmi, pain_areas, light }), weight_kg: 60 + rnd(120), training_days: [1, 2, 3, 4, 5, 6, 7].filter(() => rnd(3) > 0),
      };
      const plan = buildDayPlan(p, { ...ctx, date: DAYS[rnd(7)], stageWeek: 1 + rnd(6), fatigueCut: rnd(5) === 0 }, lib, subs);
      if (plan.kind === "rest") continue;
      const equip = availableEquipment(p);
      expect(plan.sections.length).toBeGreaterThan(0);
      for (const s of plan.sections) {
        expect(new Set(s.items.map((x) => x.slug)).size).toBe(s.items.length);
        for (const it of s.items) {
          const e = bySlug(it.slug);
          expect(isSafeFor(p, e), `${it.slug} ${JSON.stringify(p)}`).toBe(true);
          expect(equip.has(e.equipment), it.slug).toBe(true);
          expect(LEVELS.indexOf(e.level), it.slug).toBeLessThanOrEqual(LEVELS.indexOf(p.level));
          expect(it.sets).toBeGreaterThan(0);
          expect(it.kcal, it.slug).toBeGreaterThan(0);
        }
        if (s.key === "hiit") expect(p.light).toBe(false);
      }
    }
  });
  it("дарди зону: гармкунӣ низ бе нишасту хез", () => {
    expect(warmupSteps({ pain_areas: ["knee"] }).join(" ")).not.toContain("Нишасту хез");
    expect(warmupSteps({ pain_areas: ["knee"] }).join(" ")).toContain("Кӯпрук аз кос");
    const ok = warmupSteps({ pain_areas: [] }).join(" ");
    expect(ok).toContain("Нишасту хез");
    expect(ok).not.toMatch(/[A-Za-z]/);
  });
  it("дарди зону: машқ иваз мешавад ва номи аввала маълум аст", () => {
    expect(main(workout({ pain_areas: ["knee"], no_jump: true })).items.some((i) => i.replaced_from)).toBe(true);
  });
  it("бе асбоб: танҳо вазни бадан", () => {
    const items = main(workout({ home_equipment: [] })).items;
    expect(items.every((i) => i.equipment === "none" && i.weight_kg === null)).toBe(true);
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
  it("рӯзи кардио низ қайд мешавад, рӯзҳои пеш аз сабти ном не", () => {
    const o = { today: "2026-12-23", days: [1, 3, 5], doneDates: ["2026-12-22"], startDate: "2026-12-22", kinds: weekKinds([1, 3, 5], 2) };
    expect(dayMark("2026-12-22", o)).toMatchObject({ mark: "done" });
    expect(dayMark("2026-12-21", o).mark).not.toBe("missed");
    expect(dayMark("2026-12-23", o)).toMatchObject({ mark: "today", kind: "strength" });
  });
  it("«Ҳолам бад шуд» истироҳат аст, на «гузаронида»", () => {
    const o = { today: "2026-12-23", days: [1, 3, 5], doneDates: [], startDate: "2026-12-01" };
    expect(dayMark("2026-12-21", o).mark).toBe("missed");
    expect(dayMark("2026-12-21", { ...o, stoppedDates: ["2026-12-21"] }).mark).toBe("rest");
    expect(dayMark("2026-12-23", { ...o, stoppedDates: ["2026-12-23"] }).mark).toBe("rest");
    expect([isStopped({ kind: "rest", stopped: true }), isStopped({ kind: "workout" }), isStopped(null)]).toEqual([true, false, false]);
  });
  it("ҳафта: иҷро, гузаронда, имрӯз", () => {
    const marks = weekMarks({ today: "2026-12-23", days: [1, 3, 5], doneDates: [], startDate: "2026-12-01" });
    expect(marks.map((m) => m.mark)).toEqual(["missed", "rest", "today", "rest", "planned", "rest", "rest"]);
    expect(isoDow("2026-12-20")).toBe(7);
  });
});

describe("аҳд: баъди гузаронидан бозгашт", () => {
  const o = { today: "2026-12-25", days: [1, 3, 5], doneDates: ["2026-12-21"], startDate: "2026-12-14" };
  it("танҳо рӯзи охирини машқ ба ҳисоб меравад", () => {
    expect(lastMissed(o)?.date).toBe("2026-12-23");
    expect(lastMissed({ ...o, doneDates: ["2026-12-23"] })).toBeNull();
    // «Ҳолам бад шуд» гуноҳ нест
    expect(lastMissed({ ...o, stoppedDates: ["2026-12-23"] })).toBeNull();
    // пеш аз сабти ном чизе гузаронида нашудааст
    expect(lastMissed({ ...o, doneDates: [], startDate: "2026-12-24" })).toBeNull();
  });
  it("аҳди навро танҳо мизоҷони нав қабул кардаанд", () => {
    expect([hasPledge("2026-12-20T10:00:00+00:00"), hasPledge("2026-12-26T10:00:00+00:00")]).toEqual([false, true]);
  });
});

describe("нақшаи зан", () => {
  it("дар хона турник ва гиря нест, ҳатто агар пештар қайд шуда бошанд", () => {
    const home_equipment: Equipment[] = ["dumbbell", "kettlebell", "band", "pullup_bar", "rope", "bike"];
    expect([...availableEquipment({ sex: "female", location: "home", home_equipment })].sort()).toEqual(["band", "bike", "dumbbell", "none", "rope"]);
    expect(availableEquipment({ sex: "male", location: "home", home_equipment }).size).toBe(7);
    for (const stage of [1, 2, 3, 4]) for (const level of ["beginner", "intermediate", "advanced"] as const) for (const date of DAYS) {
      const d = dayPlan({ sex: "female", stage, level, home_equipment, training_days: [1, 2, 3, 5, 6] }, { date });
      if (d.kind !== "workout") continue;
      for (const s of d.sections) for (const i of s.items) expect(["kettlebell", "pullup_bar"], i.slug).not.toContain(i.equipment);
    }
  });
  it("дар рӯзҳои «тамоми бадан» машқи пой ва сурин бештар аст, вале дар ҳафта ҳамаи гурӯҳҳо ҳастанд", () => {
    const week = (sex: "male" | "female") => DAYS.flatMap((date) => {
      const d = dayPlan({ sex, training_days: [1, 3, 5] }, { date, stageWeek: 2 });
      return d.kind === "workout" ? d.sections.filter((s) => s.key === "main").flatMap((s) => s.items) : [];
    });
    const legsOf = (l: { muscle_group: string }[]) => l.filter((x) => x.muscle_group === "legs").length;
    const w = week("female"), m = week("male");
    expect(w).toHaveLength(m.length);
    expect(legsOf(w)).toBeGreaterThan(legsOf(m));
    for (const g of ["legs", "chest", "back", "core"]) expect(w.some((x) => x.muscle_group === g), g).toBe(true);
    expect(w.some((x) => x.muscle_group === "shoulders" || x.muscle_group === "arms")).toBe(true);
  });
});

describe("китобхонаи калон: 200 машқи нав", () => {
  const fresh = lib.filter((e) => e.source_url);
  it("200 машқи нав, 45-тоаш дар барнома ҳамчун ёрирасон, боқимонда танҳо дар китобхона", () => {
    expect(fresh).toHaveLength(200);
    expect(fresh.filter((e) => e.plan_use === "extra")).toHaveLength(45);
    expect(fresh.filter((e) => e.plan_use === "all")).toEqual([]);
    // кашиш, мувозинат, кардио ва HIIT-и нав ба барномаи худкор намераванд
    for (const e of fresh) if (e.plan_use === "extra") expect(["strength", "core"], e.slug).toContain(e.category);
  });
  it("машқи асосии мизоҷ бо машқи нав иваз намешавад", () => {
    const old = lib.filter((e) => !e.source_url);
    const oldIds = new Set(old.map((e) => e.id));
    const oldSubs = subs.filter((s) => oldIds.has(s.exercise_id) && oldIds.has(s.substitute_id));
    const cores: Record<string, number> = { full: 3, upper: 2, lower: 1 };
    let days = 0;
    for (const sex of ["male", "female"] as const) for (const level of ["beginner", "intermediate", "advanced"] as const) for (const stage of [1, 2, 3, 4])
      for (const [location, home_equipment] of [["gym", []], ["home", []], ["home", ["dumbbell"]], ["home", ["band"]]] as [TrainingProfile["location"], Equipment[]][])
        for (const pain_areas of [[], ["knee"], ["back"], ["shoulder"]] as Pain[][]) for (const training_days of [[1, 3, 5], [1, 2, 3, 4, 5]]) {
          const p = { ...base, sex, level, stage, location, home_equipment, pain_areas, training_days, no_jump: pain_areas.includes("knee") || pain_areas.includes("back") };
          for (let d = 0; d < 7; d++) {
            const c = { ...ctx, date: addDays("2026-12-28", d), stageWeek: 2 };
            const now = buildDayPlan(p, c, lib, subs), was = buildDayPlan(p, c, old, oldSubs);
            if (now.kind !== "workout" || was.kind !== "workout") { expect(now.kind).toBe(was.kind); continue; }
            const n = cores[now.focus];
            if (!n) continue;
            days++;
            expect(main(now).items.slice(0, n).map((i) => i.slug)).toEqual(main(was).items.slice(0, n).map((i) => i.slug));
          }
        }
    expect(days).toBeGreaterThan(2000);
  });
  it("миқдор: сония, такрор ва дақиқа", () => {
    expect(holdSeconds(bySlug("plank"))).toEqual([30, 45]);
    expect(holdSeconds(bySlug("knee_plank"))).toEqual([20, 30]);
    expect(holdSeconds(bySlug("squat_bw"))).toBeNull();
    expect(defaultDose(bySlug("squat_bw"))).toEqual({ sets: 3, reps: "10–12", rest: 75 });
    expect(defaultDose(bySlug("calf_stretch"))).toEqual({ sets: 2, reps: "30 с", rest: 15 });
    expect(defaultDose(bySlug("brisk_walk"))).toEqual({ sets: 1, reps: "20 дақиқа", rest: 60 });
    expect(isStepEachSide(bySlug("calf_stretch"), "30 с")).toBe(true);
    expect(isStepEachSide(bySlug("lunge_bw"), "10–12")).toBe(true);
    expect(isStepEachSide(bySlug("lunge_bw"), "40 с кор / 20 с истироҳат")).toBe(false);
    for (const e of fresh) expect(activeSeconds(defaultDose(e).sets, defaultDose(e).reps), e.slug).toBeGreaterThan(0);
  });
  it("«Иваз кардан»: аз планка ба пресс такрор мешавад, на сония", () => {
    expect(swapReps("30–45 с", bySlug("crunch"))).toBe("10–12");
    expect(swapReps("10–12", bySlug("plank"))).toBe("30–45 с");
    expect(swapReps("10–12", bySlug("knee_plank"))).toBe("20–30 с");
    expect(swapReps("12–15", bySlug("crunch"))).toBe("12–15");
    expect(swapReps("40 с кор / 20 с истироҳат", bySlug("plank"))).toBe("40 с кор / 20 с истироҳат");
    expect(swapReps("20 дақиқа", bySlug("brisk_walk"))).toBe("20 дақиқа");
  });
  it("машқи ивазкунанда ҳамон ҷойи дардро бор намекунад ва аз ҳамон навъ аст", () => {
    const byId = new Map(lib.map((e) => [e.id, e]));
    for (const s of subs) {
      const a = byId.get(s.exercise_id)!, b = byId.get(s.substitute_id)!;
      if (s.pain) expect(b.stresses, `${a.slug} → ${b.slug}`).not.toContain(s.pain);
    }
    for (const e of fresh) {
      const own = subs.filter((s) => s.exercise_id === e.id);
      expect(own.length, e.slug).toBeGreaterThan(0);
      for (const pain of e.stresses) expect(own.some((s) => s.pain === pain), `${e.slug}: дарди ${pain}`).toBe(true);
    }
  });
});
