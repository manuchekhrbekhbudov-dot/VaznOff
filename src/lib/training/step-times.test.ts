import { describe, expect, it } from "vitest";
import { COOLDOWN_STEPS, warmupSteps } from "./plan";
import { stepSegments } from "./step-times";

const sec = (steps: string[], total: number) => stepSegments(steps, total).map((s) => s.ms / 1000);

describe("вақти ҳар ҳаракати гармкунӣ ва кашиш", () => {
  it("гармкунии 10 дақиқа: вақти навишташуда айнан, «2 × 10» боқимондаро мегирад", () => {
    expect(sec(warmupSteps({ pain_areas: [] }), 600)).toEqual([180, 60, 60, 120, 120, 60]);
  });
  it("гармкунии 5 дақиқа", () => {
    expect(sec(warmupSteps({ pain_areas: ["knee"] }, true), 300)).toEqual([120, 60, 60, 60]);
  });
  it("кашиш: «30 сония ҳар пой» ду порча аст, то садо ивази тарафро гӯяд", () => {
    const segs = stepSegments(COOLDOWN_STEPS, 300);
    expect(segs.map((s) => s.ms / 1000)).toEqual([60, 30, 30, 30, 30, 30, 30, 30, 30, 30]);
    expect(segs.filter((s) => s.item === 1).map((s) => s.round)).toEqual([1, 2]);
    expect(new Set(segs.map((s) => s.item)).size).toBe(COOLDOWN_STEPS.length);
  });
  it("ҳеҷ ҳаракат бе вақт намемонад, ҳатто агар вақти қисм кам бошад", () => {
    expect(Math.min(...sec(["Ҳаракати нав — 2 × 10", "Дигар — 3 дақиқа", "Бе шарҳ"], 60))).toBeGreaterThanOrEqual(45);
  });
});
