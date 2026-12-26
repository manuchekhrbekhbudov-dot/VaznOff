import { describe, expect, it } from "vitest";
import { ALL_FIGURES as FIGURES } from "../exercise-figure/all";
import { COOLDOWN_STEPS, warmupSteps } from "./plan";
import { STEP_HOW, stepFigure } from "./step-figures";

/** Ҳамаи қадамҳо: муқаррарӣ ва кӯтоҳ, бо дарди зону ва бе он */
const steps = [...new Set([
  ...[false, true].flatMap((short) => [warmupSteps({ pain_areas: [] }, short), warmupSteps({ pain_areas: ["knee"] }, short)].flat()),
  ...COOLDOWN_STEPS,
])];

describe("одамчаҳои гармкунӣ ва кашиш", () => {
  it("ҳар қадам одамча дорад", () => {
    expect(steps.length).toBeGreaterThanOrEqual(12);
    for (const s of steps) {
      const slug = stepFigure(s);
      expect(slug, s).not.toBeNull();
      expect(FIGURES[slug!], s).toBeDefined();
    }
  });

  it("ҳар ҳаракати нав «чӣ тавр иҷро кунем» дорад", () => {
    for (const s of steps) {
      const slug = stepFigure(s)!;
      if (/^(wu_|cd_)/.test(slug)) expect(STEP_HOW[slug]?.length, s).toBeGreaterThanOrEqual(2);
    }
  });
});
