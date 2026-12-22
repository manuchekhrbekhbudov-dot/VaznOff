import { describe, expect, it } from "vitest";
import type { Meal } from "./nutrition";
import { nextStep } from "./today";

const step = (o: Partial<Parameters<typeof nextStep>[0]>, logged: Meal[] = []) =>
  nextStep({ workout: "none", weighDue: false, hour: 12, logged: new Set(logged), menu: true, ...o });

describe("«Имрӯз»: як кори асосӣ", () => {
  it("тренировка → вазн → хӯроки ҳамин вақт", () => {
    expect(step({ workout: "planned", weighDue: true })).toEqual({ kind: "start" });
    expect(step({ workout: "started" })).toEqual({ kind: "continue" });
    expect(step({ workout: "done", weighDue: true })).toEqual({ kind: "weigh" });
    expect(step({ workout: "done" })).toEqual({ kind: "meal", meal: "lunch" });
  });
  it("хӯрок аз рӯи соат", () => {
    expect([4, 6, 10, 11, 16, 17, 23].map((hour) => step({ hour }))).toEqual([
      { kind: "wait", meal: "breakfast" }, { kind: "meal", meal: "breakfast" }, { kind: "meal", meal: "breakfast" },
      { kind: "meal", meal: "lunch" }, { kind: "meal", meal: "lunch" }, { kind: "meal", meal: "dinner" }, { kind: "meal", meal: "dinner" },
    ]);
  });
  it("навишта шуд: навбатӣ интизор; ҳама тамом: кори имрӯз тамом", () => {
    expect(step({ hour: 9 }, ["breakfast"])).toEqual({ kind: "wait", meal: "lunch" });
    expect(step({ hour: 20 }, ["dinner"])).toEqual({ kind: "done" });
  });
  it("наҳории гузашта талаб карда намешавад", () => {
    expect(step({ hour: 13 }, ["lunch"])).toEqual({ kind: "wait", meal: "dinner" });
  });
  it("бе меню (аввал ба духтур): танҳо вазн", () => {
    expect(step({ menu: false })).toEqual({ kind: "done" });
    expect(step({ menu: false, weighDue: true })).toEqual({ kind: "weigh" });
  });
});
