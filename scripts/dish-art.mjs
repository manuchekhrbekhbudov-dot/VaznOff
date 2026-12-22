/**
 * Расми хӯрокҳоро дар public/dishes/ месозад (node scripts/dish-art.mjs).
 * Маълумот аз tests/fixtures/foods.json: баъди ҳар тағйири хӯрокҳо аввал scripts/fixtures.sh, баъд ин.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dishSvg } from "../src/lib/dish-art.ts";

const foods = JSON.parse(readFileSync("tests/fixtures/foods.json", "utf8"));
const slugOf = new Map(foods.map((f) => [f.id, f.slug]));
/** Чизҳои оддие, ки ба хӯрок илова мешаванд */
const SIDES = ["apple", "yogurt_plain", "buckwheat_cooked", "potato_boiled"];

const files = new Map();
for (const f of foods) {
  if (f.on_menu) files.set(f.slug, dishSvg({ slug: f.slug, label: f.portion_label, parts: f.parts.map((p) => ({ slug: slugOf.get(p.food_id), grams: Number(p.grams) })) }));
  else if (SIDES.includes(f.slug)) files.set(f.slug, dishSvg({ slug: f.slug, label: f.slug === "yogurt_plain" ? "1 коса" : "1 табақ", parts: [{ slug: f.slug, grams: 160 }] }));
}

const dir = "public/dishes";
mkdirSync(dir, { recursive: true });
for (const old of readdirSync(dir)) if (!files.has(old.replace(/\.svg$/, ""))) rmSync(`${dir}/${old}`);
for (const [slug, svg] of files) writeFileSync(`${dir}/${slug}.svg`, svg);
const version = createHash("sha256").update([...files.values()].join("")).digest("hex").slice(0, 8);
writeFileSync("src/lib/dish-art-files.ts", `/** Файли худкор: scripts/dish-art.mjs. Бо даст иваз накунед. */
export const DISH_ART_VERSION = "${version}";
export const DISH_ART_FILES: ReadonlySet<string> = new Set([
${[...files.keys()].sort().map((s) => `  "${s}",`).join("\n")}
]);
`);
console.log(`${files.size} расм, нусхаи ${version}`);
