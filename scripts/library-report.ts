/** Ҳисоботи HTML-и китобхонаи машқҳо ва хӯрокҳо барои санҷиш: npx tsx --env-file=.env.local scripts/library-report.ts docs/stage0-library.html */
import { createClient } from "@supabase/supabase-js";
import { writeFileSync } from "node:fs";
import { requireEnv } from "./env";

const db = createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SERVICE_ROLE_KEY"));
const out = process.argv[2] ?? "docs/stage0-library.html";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const L: Record<string, string> = {
  legs: "Пой", chest: "Сина", back: "Пушт", shoulders: "Китф", arms: "Даст", core: "Шикам", full_body: "Тамоми бадан",
  gym: "Зал", dumbbell: "Гантел", band: "Резинка", pullup_bar: "Турник", none: "Бе асбоб",
  beginner: "Навомӯз", intermediate: "Миёна", advanced: "Пешрафта", big: "Калон", small: "Хурд",
  knee: "зону", shoulder: "китф", breakfast: "наҳорӣ", lunch: "нисфирӯзӣ", dinner: "шом", snack: "газак",
  strength: "Қувва", cardio: "Кардио", hiit: "HIIT",
};
const t = (k: string) => L[k] ?? k;

async function main() {
  const { data: ex } = await db.from("exercises").select("*").order("id");
  const { data: subs } = await db.from("exercise_substitutes").select("exercise_id, pain, substitute:substitute_id(name_tj)");
  const { data: foods } = await db.from("foods").select("*").order("id");
  const { data: items } = await db.from("food_recipe_items").select("recipe_id, grams, ingredient:ingredient_id(name_tj, kcal_100)");
  const byId = new Map(foods!.map((f) => [f.id, f]));

  const exRows = ex!.map((e, i) => {
    const s = subs!.filter((x) => x.exercise_id === e.id)
      .map((x) => `${esc((x.substitute as unknown as { name_tj: string }).name_tj)}${x.pain ? ` <small>(дарди ${t(x.pain)})</small>` : ""}`).join("<br>");
    return `<tr><td>${i + 1}</td><td><b>${esc(e.name_tj)}</b><br><small>${esc(e.name_alt)}</small></td><td>${t(e.muscle_group)}</td>
      <td>${t(e.equipment)}</td><td>${t(e.level)}</td><td>${t(e.size)}${e.high_impact ? "<br><small>ҷаҳиш/HIIT</small>" : ""}</td>
      <td class="tech">${esc(e.technique)}</td><td>${s}</td></tr>`;
  }).join("");

  const fRow = (f: Record<string, unknown>, i: number) => {
    const recipe = f.is_recipe
      ? items!.filter((x) => x.recipe_id === f.id).map((x) => {
          const ing = x.ingredient as unknown as { name_tj: string; kcal_100: number | null };
          return `${esc(ing.name_tj)} — ${x.grams} г${ing.kcal_100 == null ? ' <b class="warn">(рақам нест)</b>' : ""}`;
        }).join("<br>") + `<br><small>Вазни тайёр: ${f.recipe_yield_g} г</small><br>`
      : "";
    const empty = f.kcal_100 == null;
    return `<tr class="${empty ? "empty" : ""}"><td>${i + 1}</td><td><b>${esc(f.name_tj)}</b><br><small>${esc(f.name_alt)}</small></td>
      <td>${empty ? '<b class="warn">холӣ — админ пур кунад</b>' : `${f.kcal_100} ккал<br><small>С ${f.protein_100} · Ч ${f.fat_100} · К ${f.carb_100}</small>`}</td>
      <td>${f.portion_g} г ${f.portion_label ? `<small>(${esc(f.portion_label)})</small>` : ""}<br>${f.kcal_portion ?? "—"} ккал</td>
      <td>${(f.meal_tags as string[]).map(t).join(", ") || "<small>компонент</small>"}</td>
      <td class="tech">${recipe}<small>${esc(f.source)}${f.needs_verification ? ' · <b class="warn">тасдиқ лозим</b>' : ""}</small></td></tr>`;
  };
  const products = foods!.filter((f) => !f.is_recipe);
  const recipes = foods!.filter((f) => f.is_recipe);
  void byId;

  const html = `<!DOCTYPE html><html lang="tg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>VaznOff — Марҳилаи 0: китобхона</title><style>
body{font-family:Inter,Roboto,system-ui,sans-serif;margin:0;padding:16px;color:#0f172a;background:#f8fafc}
h1{font-size:22px;margin:0 0 4px}h2{margin-top:28px;font-size:18px}.lead{color:#475569;margin:0 0 12px}
.logo{font-weight:800;font-size:20px}.logo b{color:#16a34a}
table{border-collapse:collapse;width:100%;background:#fff;font-size:13px}td,th{border:1px solid #e2e8f0;padding:6px;vertical-align:top;text-align:left}
th{background:#f1f5f9;position:sticky;top:0}.tech{max-width:360px;color:#334155}small{color:#64748b}.warn{color:#b45309}tr.empty{background:#fffbeb}
.wrap{overflow-x:auto}</style></head><body>
<div class="logo">Vazn<b>Off</b></div>
<h1>Марҳилаи 0 — китобхонаи машқҳо ва хӯрокҳо</h1>
<p class="lead">Машқҳо: ${ex!.length} · Хӯрокҳо: ${foods!.length} (маҳсулот ${products.length}, хӯрокҳои тайёр ${recipes.length}). С — сафеда, Ч — чарб, К — карбогидрат (г дар 100 г). Видео ва аксҳои машқҳо холӣ мебошанд — админ пур мекунад.</p>
<h2>Машқҳо</h2><div class="wrap"><table><tr><th>#</th><th>Ном</th><th>Мушак</th><th>Асбоб</th><th>Сатҳ</th><th>Андоза</th><th>Техника</th><th>Ивазкунанда</th></tr>${exRows}</table></div>
<h2>Хӯрокҳои тайёр (аз рецепт ҳисоб шудаанд)</h2><div class="wrap"><table><tr><th>#</th><th>Ном</th><th>Дар 100 г</th><th>Порсия</th><th>Хӯрокхӯрӣ</th><th>Рецепт ва манбаъ</th></tr>${recipes.map(fRow).join("")}</table></div>
<h2>Маҳсулоти оддӣ</h2><div class="wrap"><table><tr><th>#</th><th>Ном</th><th>Дар 100 г</th><th>Порсия</th><th>Хӯрокхӯрӣ</th><th>Манбаъ</th></tr>${products.map(fRow).join("")}</table></div>
</body></html>`;
  writeFileSync(out, html);
  console.log(`Ҳисобот: ${out}`);
}
main();
