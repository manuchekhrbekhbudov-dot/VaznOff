import { describe, expect, it } from "vitest";
import { earnedBadges, goalProgress, measureDeltas, nextMeasureDate, nextWorkoutBadge, sleepWarning, weightInsights, workoutStreak } from "./progress";

describe("пешрафт", () => {
  it("роҳ то мақсад", () => {
    expect(goalProgress(100, 95, 80)).toEqual({ lost: 5, left: 15, pct: 25, reached: false });
    expect(goalProgress(100, 79.5, 80).reached).toBe(true);
    expect(goalProgress(100, 102, 80).pct).toBe(0);
  });
  it("фарқи андозаҳо аз аввал", () => {
    const d = measureDeltas([
      { date: "2026-01-15", waist: 100, chest: null, arm: 35, thigh: null, neck: null },
      { date: "2026-01-01", waist: 104, chest: 110, arm: 35, thigh: null, neck: null },
    ]);
    expect(d.waist).toEqual({ first: 104, last: 100, diff: -4 });
    expect(d.chest).toEqual({ first: 110, last: 110, diff: 0 });
    expect(d.thigh).toBeUndefined();
  });
  it("андозагирӣ ҳар 14 рӯз", () => {
    expect(nextMeasureDate(null, "2026-01-10")).toEqual({ due: true, inDays: 0 });
    expect(nextMeasureDate("2026-01-01", "2026-01-10")).toEqual({ due: false, inDays: 5 });
    expect(nextMeasureDate("2026-01-01", "2026-01-15").due).toBe(true);
  });
  const w = (list: [string, number][]) => list.map(([date, kg]) => ({ date, kg }));
  const insights = (o: Partial<Parameters<typeof weightInsights>[0]>) =>
    weightInsights({ weights: [], measures: [], startDate: "2026-01-01", weeklyKg: 0.45, today: "2026-01-15", ...o });
  it("ҳафтаи аввал ҳисоб намешавад", () => {
    expect(insights({ weights: w([["2026-01-01", 100], ["2026-01-07", 96]]), today: "2026-01-07" })).toEqual([]);
  });
  it("зиёда аз 1 кг дар ҳафта — огоҳӣ, на офарин", () => {
    const [a] = insights({ weights: w([["2026-01-08", 100], ["2026-01-15", 98.4]]) });
    expect(a).toMatchObject({ tone: "warn", title: "Ин ҳафта аз 1 кг зиёд кам шуд" });
    expect(a.text).toMatch(/^1,6 кг/);
    expect(a.text).toMatch(/хӯрокро аз норм кам накунед/);
    // баъди мақсад норма аллакай бе камбуд аст: зиёд кардани онро ваъда намедиҳем
    expect(insights({ weights: w([["2026-01-08", 100], ["2026-01-15", 98.4]]), weeklyKg: 0, keeping: true })[0].text).not.toMatch(/зиёд мекунем/);
    // бемор: норма ҳисоб намешавад, ба духтур мефиристем
    expect(insights({ weights: w([["2026-01-08", 100], ["2026-01-15", 98.4]]), medical: true })[0].text).toMatch(/духтур/);
  });
  it("мақсади ҳафта иҷро шуд ё нашуд: бе таъна", () => {
    expect(insights({ weights: w([["2026-01-08", 100], ["2026-01-15", 99.4]]) })[0]).toMatchObject({ tone: "success" });
    const [a] = insights({ weights: w([["2026-01-08", 100], ["2026-01-15", 99.8]]) });
    expect(a).toMatchObject({ tone: "info", title: "Ин ҳафта 0,2 кг кам шуд, мақсад 0,5 кг буд" });
    expect(a.text).toMatch(/муқаррарӣ/);
  });
  it("бе мақсади ҳафта (нигоҳ доштани вазн) паёми мақсад нест", () => {
    expect(insights({ weeklyKg: 0, weights: w([["2026-01-08", 80], ["2026-01-15", 79.8]]) })).toEqual([]);
  });
  it("баъди мақсад вазни истода мушкилӣ нест", () => {
    const still = { weights: w([["2026-01-01", 80], ["2026-01-15", 79.9]]), startDate: "2025-12-01", weeklyKg: 0 };
    expect(insights(still)).toHaveLength(1);
    expect(insights({ ...still, keeping: true })).toEqual([]);
  });
  it("вазн истод, камар борик шуд — рӯҳбаландӣ", () => {
    const r = insights({
      weights: w([["2026-01-01", 100], ["2026-01-15", 99.9]]), startDate: "2025-12-01",
      measures: [
        { date: "2026-01-01", waist: 100, chest: null, arm: null, thigh: null, neck: null },
        { date: "2026-01-15", waist: 98.5, chest: null, arm: null, thigh: null, neck: null },
      ],
    });
    expect(r.some((x) => /камар борик шуд/.test(x.title))).toBe(true);
  });
  it("силсила: истироҳат намешиканад, гузаронидан мешиканад", () => {
    expect(workoutStreak([
      { date: "2026-01-05", status: "done" }, { date: "2026-01-03", status: "done" },
      { date: "2026-01-01", status: "missed" }, { date: "2025-12-30", status: "done" },
    ])).toBe(2);
  });
  it("нишонҳо", () => {
    expect(earnedBadges(31, 10.2, false).map((b) => b.kind)).toEqual(["workouts_7", "workouts_30", "kg_5", "kg_10"]);
    expect(earnedBadges(0, 0, true).map((b) => b.kind)).toEqual(["goal_reached"]);
    expect(earnedBadges(31, 10.2, true).map((b) => b.art)).toEqual(["medal", "medal", "scale", "scale", "trophy"]);
    expect([nextWorkoutBadge(0), nextWorkoutBadge(28), nextWorkoutBadge(100)]).toEqual([{ at: 7, left: 7 }, { at: 30, left: 2 }, null]);
  });
  it("3 шаби пай дар пай камтар аз 6 соат", () => {
    expect(sleepWarning([{ day: "2026-01-03", sleep: 5 }, { day: "2026-01-02", sleep: 5.5 }, { day: "2026-01-01", sleep: 4 }])).toBe(true);
    expect(sleepWarning([{ day: "2026-01-03", sleep: 5 }, { day: "2026-01-02", sleep: 7 }, { day: "2026-01-01", sleep: 4 }])).toBe(false);
    expect(sleepWarning([{ day: "2026-01-04", sleep: 5 }, { day: "2026-01-02", sleep: 5 }, { day: "2026-01-01", sleep: 4 }])).toBe(false);
  });
});
