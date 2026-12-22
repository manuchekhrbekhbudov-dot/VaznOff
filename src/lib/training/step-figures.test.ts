import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FIGURES } from "../exercise-figure/poses";
import { STEP_HOW, stepFigure } from "./step-figures";

// Матнҳои қадамҳо аз худи plan.ts гирифта мешаванд, то қадами нав бе одамча намонад
const src = readFileSync(new URL("./plan.ts", import.meta.url), "utf8");
const block = (name: string) => src.slice(src.indexOf(name), src.indexOf("];", src.indexOf(name)));
const steps = [block("function warmupSteps"), block("const COOLDOWN_STEPS")]
  .flatMap((b) => [...b.matchAll(/"([^"\n]{8,})"/g)].map((m) => m[1]))
  .filter((t) => /[А-Яа-яӣӯқғҳҷ]/.test(t)); // танҳо матни тоҷикӣ (на номи майдонҳо)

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
