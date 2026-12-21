import { describe, expect, it } from "vitest";
import { earnedBadges, goalProgress, measureDeltas, nextMeasureDate, sleepWarning, weightInsights, workoutStreak } from "./progress";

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
  it("ҳафтаи аввал ҳисоб намешавад", () => {
    const r = weightInsights({ weights: [{ date: "2026-01-01", kg: 100 }, { date: "2026-01-07", kg: 96 }], measures: [], startDate: "2026-01-01", weeklyPct: 1, today: "2026-01-07" });
    expect(r).toEqual([]);
  });
  it("зиёда аз 2 % дар ҳафта — огоҳӣ", () => {
    const r = weightInsights({ weights: [{ date: "2026-01-08", kg: 100 }, { date: "2026-01-15", kg: 97.5 }], measures: [], startDate: "2026-01-01", weeklyPct: 1, today: "2026-01-15" });
    expect(r[0].tone).toBe("warn");
  });
  it("мақсад иҷро нашуд — паёми меҳрубон бо саволҳо", () => {
    const r = weightInsights({ weights: [{ date: "2026-01-08", kg: 100 }, { date: "2026-01-15", kg: 99.8 }], measures: [], startDate: "2026-01-01", weeklyPct: 1, today: "2026-01-15" });
    expect(r[0].title).toMatch(/мақсад 1 кг буд/);
    expect(r[0].text).toMatch(/тренировкаҳо/);
  });
  it("вазн истод, камар борик шуд — рӯҳбаландӣ", () => {
    const r = weightInsights({
      weights: [{ date: "2026-01-01", kg: 100 }, { date: "2026-01-15", kg: 99.9 }],
      measures: [
        { date: "2026-01-01", waist: 100, chest: null, arm: null, thigh: null, neck: null },
        { date: "2026-01-15", waist: 98.5, chest: null, arm: null, thigh: null, neck: null },
      ],
      startDate: "2025-12-01", weeklyPct: 1, today: "2026-01-15",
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
  });
  it("3 шаби пай дар пай камтар аз 6 соат", () => {
    expect(sleepWarning([{ day: "2026-01-03", sleep: 5 }, { day: "2026-01-02", sleep: 5.5 }, { day: "2026-01-01", sleep: 4 }])).toBe(true);
    expect(sleepWarning([{ day: "2026-01-03", sleep: 5 }, { day: "2026-01-02", sleep: 7 }, { day: "2026-01-01", sleep: 4 }])).toBe(false);
    expect(sleepWarning([{ day: "2026-01-04", sleep: 5 }, { day: "2026-01-02", sleep: 5 }, { day: "2026-01-01", sleep: 4 }])).toBe(false);
  });
});
