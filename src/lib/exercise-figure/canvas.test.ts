import { describe, expect, it } from "vitest";
import { readFigure, type Drawing } from "./canvas";
import { ALL_FIGURES } from "./all";
import { FIGURE_DEFS, renderFigure } from "./model";
import { stageSvg } from "./stage";

/** Чизҳое, ки canvas.ts мефаҳмад. Агар дар расмҳо чизи нав пайдо шавад, ин ҷо маълум мешавад, на дар телефони мизоҷ */
const TAGS = ["svg", "g", "defs", "use", "path", "line", "rect", "circle", "ellipse", "animate", "animateTransform"];
const STYLES = ["fill", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap", "paint-order", "opacity"];
const MOVES = ["transform", "d", "stroke-dashoffset", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "rx", "ry", "r", "width", "height"];
/** Филтри стикер ва нақши нуқтаҳо: canvas.ts онҳоро худаш мекашад */
const parts = FIGURE_DEFS.replace(/<(filter|pattern)[\s\S]*?<\/\1>/g, "").replace(/^<svg[^>]*>/, "<svg>");
const slugs = Object.keys(ALL_FIGURES), texts: [string, string][] = [...slugs.map((s): [string, string] => [s, renderFigure(ALL_FIGURES[s])]), ["қисмҳои зан", parts]];
const colors = new Proxy({}, { get: () => "#123456" }) as Record<string, string>;

/** Шумораи шаклҳо дар ҳамаи гурӯҳҳо */
const shapes = (items: Drawing["items"]): number => items.reduce((n, x) => n + ("kids" in x ? shapes(x.kids) : 1), 0);
/** Ҳар гурӯҳ як ҳаракат дорад: canvas.ts танҳо якумашро мегирад */
const moves = (items: Drawing["items"]): number => Math.max(0, ...items.map((x) => ("kids" in x ? Math.max(x.tracks.length, moves(x.kids)) : 0)));
const strange = (find: RegExp, known: string[]) => [...new Set(texts.flatMap(([s, svg]) => [...svg.matchAll(find)].map((m) => m[1].trim()).filter((x) => !known.includes(x)).map((x) => `${s}: ${x}`)))];

describe("одамча дар canvas", () => {
  it("ҳамаи қисмҳои ҳамаи расмҳо маълуманд", () => {
    expect(strange(/<([a-zA-Z]+)[\s/>]/g, TAGS)).toEqual([]);
    expect(strange(/(?:style="|;)\s*([a-z-]+):/g, STYLES)).toEqual([]);
    expect(strange(/attributeName="([^"]+)"/g, MOVES)).toEqual([]);
  });

  it.each([["мард", false], ["зан", true]] as const)("ҳар расм хонда мешавад: %s", (_, woman) => {
    for (const [s, svg] of texts.slice(0, -1)) {
      const pic = readFigure(svg, { colors, woman, parts: woman ? FIGURE_DEFS : "" });
      expect(shapes(pic.items), s).toBeGreaterThan(20);
      expect(moves(pic.items), s).toBeLessThan(2);
      expect(pic.box.length === 4 && pic.box.every(Number.isFinite), s).toBe(true);
      // ягон рақами вайрон (NaN) ба расм намерасад
      expect(JSON.stringify(pic.items, (_k, v) => (typeof v === "number" && !Number.isFinite(v) ? "NaN!" : v)).includes("NaN!"), s).toBe(false);
    }
  });

  it("зан мӯй ва либоси худро дорад, мард аз они худро", () => {
    const n = (woman: boolean) => shapes(readFigure(renderFigure(ALL_FIGURES.squat_bw), { colors, woman, parts: woman ? FIGURE_DEFS : "" }).items);
    expect(n(true)).not.toBe(n(false));
  });

  it("саҳнаи саҳифаи аввал ҳам хонда мешавад", () => {
    for (const s of ["lateral_raise", "goblet_squat", "hammer_curl"]) expect(shapes(readFigure(stageSvg(s), { colors, woman: false, parts: "" }).items), s).toBeGreaterThan(20);
  });
});
