import { describe, expect, it } from "vitest";
import fixture from "../training/__fixtures__/library.json";
import { FIGURE_DEFS, renderFigure, renderStatic } from "./model";
import { ALL_FIGURES as FIGURES } from "./all";

const slugs = (fixture.exercises as { slug: string }[]).map((e) => e.slug);

describe("расмҳои машқ", () => {
  it("барои ҳар машқи китобхона расм ҳаст", () => {
    expect(slugs.filter((s) => !FIGURES[s])).toEqual([]);
  });

  it("ҳар расм SVG-и дуруст аст (бе NaN, бо анимация ва варианти беҳаракат)", () => {
    for (const [slug, fig] of Object.entries(FIGURES)) {
      const moving = renderFigure(fig), still = renderStatic(fig);
      for (const svg of [moving, still]) {
        expect(svg, slug).toMatch(/^<svg viewBox="[-\d. ]+"/);
        expect(svg, slug).not.toMatch(/NaN|Infinity|undefined/);
      }
      expect(still, slug).not.toContain("<animate");
      if (!fig.hold) expect(moving, slug).toContain("<animate");
    }
  });

  it("одамча аз замин поён намеравад ва дар кадр мемонад", () => {
    for (const [slug, fig] of Object.entries(FIGURES)) {
      const vb = renderFigure(fig).match(/viewBox="([-\d. ]+)"/)![1].split(" ").map(Number);
      expect(vb[3], slug).toBeGreaterThan(60);
      expect(vb[1] + vb[3], slug).toBeLessThanOrEqual(180);
    }
  });

  it("фигураи зан: ҳар қисме, ки расм мехоҳад, дар FIGURE_DEFS ҳаст, ва буғумҳо ҳамонанд", () => {
    const ids = new Set([...FIGURE_DEFS.matchAll(/<g id="(vz-w-[^"]+)"/g)].map((m) => m[1]));
    expect(ids.size).toBe(28);
    expect(FIGURE_DEFS).not.toMatch(/NaN|undefined/);
    for (const [slug, fig] of Object.entries(FIGURES)) {
      const svg = renderFigure(fig), uses = [...svg.matchAll(/<use class="fw" href="#([^"]+)"/g)].map((m) => m[1]);
      expect(uses.length, slug).toBeGreaterThan(15);
      expect(uses.filter((x) => !ids.has(x)), slug).toEqual([]);
      // сари ба паҳлӯ гардонидашуда (look) дар худи расм навишта мешавад, на аз FIGURE_DEFS
      const inline = svg.match(/<g class="fw">/g)?.length ?? 0;
      expect(svg.match(/<g class="fm">/g)!.length, slug).toBe(uses.length + inline);
    }
  });
});
