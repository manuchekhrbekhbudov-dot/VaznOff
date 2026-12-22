import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import { dishSvg } from "./dish-art";
import { DISH_ART_FILES } from "./dish-art-files";

type Row = { id: number; slug: string; portion_label: string | null; on_menu: boolean; parts: { food_id: number; grams: number }[] };
const foods = foodsJson as unknown as Row[];
const slugOf = new Map(foods.map((f) => [f.id, f.slug]));
const menu = foods.filter((f) => f.on_menu);
const art = (f: Row) => dishSvg({ slug: f.slug, label: f.portion_label, parts: f.parts.map((p) => ({ slug: slugOf.get(p.food_id)!, grams: Number(p.grams) })) });

describe("расми хӯрокҳо", () => {
  it("ҳар хӯроки меню расм дорад ва файлҳо бо рӯйхат як хеланд", () => {
    for (const f of menu) expect(DISH_ART_FILES.has(f.slug), f.slug).toBe(true);
    expect(readdirSync("public/dishes").sort()).toEqual([...DISH_ART_FILES].map((s) => `${s}.svg`).sort());
  });
  it.each(menu)("$slug: расм аз рӯи рецепти ҳозира (агар не: node --experimental-strip-types scripts/dish-art.mjs)", (f) => {
    const file = `public/dishes/${f.slug}.svg`;
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file, "utf8")).toBe(art(f));
  });
  it.each(menu)("$slug: табақ холӣ нест", (f) => {
    const svg = art(f);
    expect((svg.match(/<use /g) ?? []).length, "порчаҳо").toBeGreaterThan(5);
    expect(svg).not.toMatch(/NaN|undefined/);
  });
  it("ҳар хӯрок расми худашро дорад", () => {
    expect(new Set(menu.map(art)).size).toBe(menu.length);
  });
});
