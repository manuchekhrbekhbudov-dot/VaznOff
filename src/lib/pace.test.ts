import { describe, expect, it } from "vitest";
import { dailyTargets } from "./energy";
import { lastTwoWeeks, paceOf } from "./pace";
import type { WeightPoint } from "./progress";

const list = (from: string, kgs: (number | null)[]): WeightPoint[] =>
  kgs.flatMap((kg, i) => (kg == null ? [] : [{ date: new Date(Date.parse(from) + i * 7 * 86400000).toISOString().slice(0, 10), kg }]));
const D = "2026-01-05";

describe("2 ҳафта пай дар пай зиёда аз 1 кг кам шуд → калория зиёд мешавад", () => {
  it("ду ҳафтаи тез: норма зиёд", () => {
    const w = list(D, [100, 98.6, 97.2]);
    const p = paceOf(w, "2026-01-19");
    expect(p).toEqual({ bonus: 450, raisedOn: "2026-01-19", rate: 1.4 }); // (1,4 − 1) × 1100 = 440 → 450
    const base = { sex: "male" as const, weightKg: 97.2, heightCm: 178, age: 35, trainingDays: 3, goalKg: 80 };
    expect(dailyTargets({ ...base, bonus: p.bonus }).kcal).toBeGreaterThan(dailyTargets(base).kcal);
  });
  it("танҳо як ҳафтаи тез ё айнан 1 кг: ҳоло не", () => {
    expect(paceOf(list(D, [100, 99.5, 98]), "2026-01-19").bonus).toBe(0);
    expect(paceOf(list(D, [100, 99, 98]), "2026-01-19").bonus).toBe(0);
    expect(paceOf(list(D, [100, 98]), "2026-01-12").bonus).toBe(0);
  });
  it("баъди зиёдкунӣ 2 ҳафта интизор, баъд, агар боз тез бошад, боз зиёд", () => {
    expect(paceOf(list(D, [100, 98.8, 97.6, 96.4]), "2026-01-26").bonus).toBe(200);
    const more = paceOf(list(D, [100, 98.8, 97.6, 96.4, 95.2]), "2026-02-02");
    expect(more.bonus).toBe(400);
    expect(more.raisedOn).toBe("2026-02-02");
    expect(paceOf(list(D, [100, 97, 94, 91, 88, 85, 82]), "2026-02-16").bonus).toBe(500); // ҳадди боло
  });
  it("суръат муқаррарӣ шуд: илова мемонад, хеле суст шуд: бекор мешавад", () => {
    expect(paceOf(list(D, [100, 98.6, 97.2, 96.4, 95.7]), "2026-02-02").bonus).toBe(450);
    expect(paceOf(list(D, [100, 98.6, 97.2, 97.1, 97]), "2026-02-02").bonus).toBe(0);
  });
  it("4 ҳафта вазн навишта нашуд: илова бекор", () => {
    const w = list(D, [100, 98.6, 97.2]);
    expect(paceOf(w, "2026-02-16").bonus).toBe(450);
    expect(paceOf(w, "2026-02-17").bonus).toBe(0);
  });
  it("рӯзҳои номунтазам ба ҳафта табдил мешаванд", () => {
    const [last, before] = lastTwoWeeks([{ date: "2026-01-01", kg: 100 }, { date: "2026-01-09", kg: 98 }, { date: "2026-01-15", kg: 97 }])!;
    expect(before).toBeCloseTo(1.75, 5);
    expect(last).toBeCloseTo(7 / 6, 5);
    expect(lastTwoWeeks([{ date: "2026-01-01", kg: 100 }])).toBeNull();
  });
});
