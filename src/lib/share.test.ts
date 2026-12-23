import { describe, expect, it } from "vitest";
import { shareFacts } from "./share";

const base = { startKg: 98, nowKg: 93, days: 56, workouts: 24, hideKg: false };
describe("расми натиҷа", () => {
  it("вазн, ҳафтаҳо ва тренировкаҳо", () => {
    expect(shareFacts(base)).toEqual({ kg: { lost: 5, from: 98, to: 93 }, weeks: 8, workouts: 24 });
    expect(shareFacts({ ...base, startKg: 98.3, nowKg: 97.1 })?.kg?.lost).toBe(1.2);
  });
  it("натиҷаи тез, рӯзҳои аввал ва «аввал ба духтур» вазнро нишон намедиҳанд", () => {
    for (const x of [{ days: 13 }, { nowKg: 80 }, { hideKg: true }, { nowKg: 97.5 }, { nowKg: 101 }]) expect(shareFacts({ ...base, ...x })?.kg, JSON.stringify(x)).toBeNull();
  });
  it("агар ҳанӯз натиҷа набошад, тугма ҳам нест", () => {
    expect(shareFacts({ ...base, nowKg: 98, workouts: 2 })).toBeNull();
    expect(shareFacts({ ...base, nowKg: 98, workouts: 3 })).toEqual({ kg: null, weeks: 8, workouts: 3 });
  });
});
