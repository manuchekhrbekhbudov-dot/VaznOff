/**
 * docs/SOURCES.md-ро аз src/lib/sources.ts ва базаи маҳаллӣ месозад.
 *   npm run docs:sources
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { RULE_GROUPS } from "../src/lib/sources";

const rows = (sql: string): string[][] =>
  execFileSync("docker", ["exec", "supabase_db_VaznOff", "psql", "-U", "postgres", "-tA", "-F", "\t", "-c", sql], { encoding: "utf8" })
    .trim().split("\n").filter(Boolean).map((l) => l.split("\t"));
const num = (x: string) => x.replace(/\.0+$/, "").replace(".", ",");
const cell = (x: string) => x.replace(/\|/g, "\\|");

const out: string[] = [
  "# Манбаъҳои рақамҳо", "",
  "Ин файл худкор сохта мешавад: `npm run docs:sources`. Ҳамин рӯйхат дар сайт: `/sources`.", "",
  "Маҳсулот бо файли расмии SR Legacy аз fdc.nal.usda.gov ва MET-и машқҳо бо pacompendium.com муқоиса шуд: ҳама баробаранд. Меъёрҳои WHO дар www.who.int хонда шуданд.",
  "PubMed барномаро намегузорад, бинобар ин мақолаҳои он аз натиҷаҳои ҷустуҷӯ ва матни кушодаи PMC санҷида шуданд, на дар худи саҳифа.",
  "Рақами NDB маҳсулотро дар USDA муайян мекунад.", "",
];
for (const g of RULE_GROUPS) {
  out.push(`## ${g.title}`, "", "| Чӣ | Рақам ё қоида | Манбаъ | Эзоҳ |", "|---|---|---|---|");
  for (const r of g.rules) out.push(`| ${cell(r.what)} | **${cell(r.value)}** | ${r.sources.map((s) => `[${s.name}](${s.url})`).join("; ")} | ${cell(r.note ?? "")} |`);
  out.push("");
}
out.push("## MET-и машқҳо (2024 Compendium of Physical Activities)", "", "| Машқ | MET | Рамз | Номи расмӣ |", "|---|---|---|---|");
for (const [name, met, code, title] of rows("select name_tj, met, met_code, met_name from public.exercises where active and verified order by met desc, met_code, name_tj")) {
  out.push(`| ${cell(name)} | ${num(met)} | ${code} | ${cell(title)} |`);
}
out.push("", "## Маҳсулот (USDA FoodData Central, SR Legacy), барои 100 г", "",
  "| Маҳсулот | ккал | сафеда, г | чарб, г | карбогидрат, г | NDB |", "|---|---|---|---|---|---|");
for (const [name, k, p, f, c, ndb, url] of rows("select name_tj, kcal_100, protein_100, fat_100, carb_100, coalesce(usda_ndb::text, ''), source_url from public.foods where active and verified and source_url is not null and kcal_100 is not null order by category, name_tj")) {
  out.push(`| ${cell(name)} | ${num(k)} | ${num(p)} | ${num(f)} | ${num(c)} | [${ndb || "USDA"}](${url}) |`);
}
out.push("", "## Нишон дода намешавад (манбаъ ёфт нашуд)", "");
const hidden = rows("select name_tj from public.foods where not verified order by 1").map(([n]) => n);
out.push(hidden.length ? hidden.map((n) => `- ${n}`).join("\n") : "Нест.", "");
writeFileSync("docs/SOURCES.md", out.join("\n"));
console.log(`docs/SOURCES.md: ${out.length} сатр`);
