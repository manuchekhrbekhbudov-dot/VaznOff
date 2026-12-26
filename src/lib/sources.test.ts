import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import library from "./training/__fixtures__/library.json";
import { RULE_GROUPS } from "./sources";

const doc = readFileSync("docs/SOURCES.md", "utf8");
const all = RULE_GROUPS.flatMap((g) => g.rules);

describe("ҳар рақам манбаъ дорад", () => {
  it("ҳар қоида: линки https ба манбаи илмӣ ё расмӣ", () => {
    const OK = /^https:\/\/([a-z.-]+\.)?(nih\.gov|who\.int|cdc\.gov|usda\.gov|fao\.org|acsm\.org|heart\.org|pacompendium\.com|doi\.org|nice\.org\.uk|wiley\.com|jamanetwork\.com|gov\.uk|nhs\.uk|smartraveller\.gov\.au)\//;
    for (const r of all) {
      expect(r.sources.length, r.what).toBeGreaterThan(0);
      for (const s of r.sources) expect(s.url, `${r.what}: ${s.name}`).toMatch(OK);
    }
  });
  it("техникаи ҳар машқи нав аз ташкилоти тиббӣ ё касбии варзиш аст", () => {
    const OK = /^https:\/\/([a-z0-9-]+\.)*(nhs\.uk|nhsinform\.scot|nih\.gov|cdc\.gov|aaos\.org|mayoclinic\.org|acefitness\.org|pacompendium\.com|unc\.edu)\//;
    const fresh = library.exercises.filter((e) => e.source_url);
    expect(fresh).toHaveLength(200);
    for (const e of fresh) { expect(e.source_url, e.slug).toMatch(OK); expect(e.source_name?.length ?? 0, e.slug).toBeGreaterThan(5); }
  });
  it("блог ва шабакаи иҷтимоӣ нест", () => {
    expect(all.flatMap((r) => r.sources).filter((s) => /instagram|youtube|blog|wikipedia|facebook|healthline|tiktok/i.test(s.url))).toEqual([]);
  });
  it("қоидаҳои супориш ҳаст", () => {
    const text = all.map((r) => `${r.what}: ${r.value}`).join("\n");
    for (const x of ["мард 1500, зан 1200 ккал", "500 ккал", "1,2–1,6 г", "аз 400 г", "то 5 г", "10%", "18,5", "103"]) expect(text, x).toContain(x);
  });
  it("docs/SOURCES.md бо сайт як аст (npm run docs:sources)", () => {
    for (const r of all) {
      expect(doc, r.what).toContain(`**${r.value.replace(/\|/g, "\\|")}**`);
      for (const s of r.sources) expect(doc).toContain(`(${s.url})`);
    }
    for (const e of library.exercises) expect(doc, e.slug).toContain(`| ${e.name_tj} | ${String(Number(e.met)).replace(".", ",")} |`);
    for (const f of foodsJson as { name_tj: string; verified: boolean }[]) if (!f.verified) expect(doc).toContain(`- ${f.name_tj}`);
  });
});
