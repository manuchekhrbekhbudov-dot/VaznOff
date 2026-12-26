import { describe, expect, it } from "vitest";
import { searchByName } from "../search";
import fixture from "./__fixtures__/library.json";
import type { LibExercise } from "./plan";
import { SECTION_KEYS, sectionOf } from "./sections";

const lib = fixture.exercises as LibExercise[];
const rows = lib.map((e) => ({ slug: e.slug, name: e.name_tj, alt: e.name_alt }));
const find = (q: string) => searchByName(rows, q).map((r) => r.slug);

describe("китобхонаи машқҳо", () => {
  it("ҳар машқ дар як бахш аст ва бахши холӣ нест", () => {
    for (const e of lib) expect(SECTION_KEYS, e.slug).toContain(sectionOf(e));
    for (const k of SECTION_KEYS) expect(lib.filter((e) => sectionOf(e) === k).length, k).toBeGreaterThanOrEqual(5);
  });
  it("кардио аз рӯи навъ, на аз рӯи мушак", () => {
    expect(sectionOf(lib.find((e) => e.slug === "jump_squat") ?? lib.find((e) => e.category === "hiit" && e.muscle_group === "legs")!)).toBe("cardio");
    expect(sectionOf(lib.find((e) => e.slug === "calf_stretch")!)).toBe("warm");
    expect(sectionOf(lib.find((e) => e.slug === "one_leg_stand")!)).toBe("balance");
  });
  it("ҷустуҷӯ бо тоҷикӣ (бе ҳарфҳои махсус ҳам), русӣ ва англисӣ", () => {
    expect(find("планка")).toContain("plank");
    expect(find("ПЛАНКА")).toContain("side_plank");
    expect(find("squat")).toContain("squat_bw");
    expect(find("кашиши соқ")).toContain("calf_stretch");
    expect(find("кашиши сок")).toContain("calf_stretch");
    expect(find("")).toEqual([]);
    expect(find("ъъъ")).toEqual([]);
  });
});
