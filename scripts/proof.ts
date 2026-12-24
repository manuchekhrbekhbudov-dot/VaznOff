/**
 * docs/PROOF.md: исботи қисми 7. Ҳамон функсияҳое кор мекунанд, ки дар сайт ҳастанд.
 *   npm run docs:proof
 */
import { writeFileSync } from "node:fs";
import foodsJson from "../tests/fixtures/foods.json";
import library from "../src/lib/training/__fixtures__/library.json";
import { answerQuestion } from "../src/lib/chat";
import { chatContext } from "../src/lib/chat-context";
import { dailyTargets, estimateGoal, weeklyLossKg } from "../src/lib/energy";
import { dec } from "../src/lib/format";
import { bmi } from "../src/lib/health";
import { heavyReasons } from "../src/lib/heavy";
import { MEALS, MEAL_LABEL, buildWeekMenu, foodHeavyReasons, indexFoods, type FoodRow } from "../src/lib/nutrition";
import { addDays, buildDayPlan, mustNotJump, type LibExercise, type LibSubstitute, type Pain, type TrainingProfile } from "../src/lib/training/plan";
import { bodySchema } from "../src/lib/validation";

const foods = foodsJson as unknown as FoodRow[];
const index = indexFoods(foods);
const exercises = library.exercises as unknown as LibExercise[];
const subs = library.substitutes as unknown as LibSubstitute[];
const MON = "2026-12-21";
const DOW = ["Душанбе", "Сешанбе", "Чоршанбе", "Панҷшанбе", "Ҷумъа", "Шанбе", "Якшанбе"];
const n1 = (x: number) => (Math.round(x * 10) / 10).toString().replace(".", ",");
const out: string[] = ["# Исбот", "", "Ин файл худкор сохта мешавад: `npm run docs:proof`. Рақамҳо натиҷаи худи коди сайт ҳастанд.", ""];

/* 1. Ҳамаи хӯрокҳои меню */
const menu = foods.filter((f) => f.on_menu);
const heavyMenu = menu.filter((f) => foodHeavyReasons(f, (Number(f.kcal_100) * f.portion_g) / 100, f.portion_g, 2000, index).length);

/* 2. 1000 менюи тасодуфӣ: ҳар вазн, қад, синну сол */
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
let meals = 0, heavy = 0, maxDensity = 0, maxShare = 0;
for (let i = 0; i < 1000; i++) {
  const heightCm = int(155, 198), goalKg = Math.ceil(18.5 * (heightCm / 100) ** 2) + int(0, 35);
  const t = dailyTargets({ sex: "male", weightKg: goalKg + int(3, 70), heightCm, age: int(18, 80), trainingDays: int(2, 6), goalKg });
  for (const d of buildWeekMenu({ foods, date: addDays("2026-01-05", int(0, 700)), targets: t, seed: `исбот-${i}` })) for (const m of d.meals) {
    meals++;
    const f = m.dish ? index.get(m.dish.food_id) : null;
    maxDensity = Math.max(maxDensity, m.kcal / m.grams);
    maxShare = Math.max(maxShare, m.kcal / t.kcal);
    if (!f || heavyReasons({ name: f.name_tj, alt: f.name_alt, fried: f.fried, kcal: m.kcal, grams: m.grams, ingredients: [...m.dish!.ingredients, ...m.sides].map((x) => x.name) }, t.kcal).length) heavy++;
  }
}
out.push("## 1. Хӯрокҳо аз isHeavy()", "", "| Санҷиш | Чандто | Вазнин |", "|---|---|---|",
  `| Хӯрокҳои меню (${MEALS.map((m) => `${MEAL_LABEL[m]}: ${menu.filter((f) => f.meal_tags.includes(m)).length}`).join(", ")}) | ${menu.length} | **${heavyMenu.length}** |`,
  `| 1000 ҳафтаи тасодуфӣ | ${meals} хӯрок | **${heavy}** |`, "",
  `Зичтарин хӯрок: ${maxDensity.toFixed(2).replace(".", ",")} ккал дар 1 г (ҳад 1,5). Калонтарин порция: ${Math.round(maxShare * 100)}% калорияи рӯз (ҳад 40%).`, "",
  "Тести сахттар `src/lib/heavy.test.ts` ба ҳамон 1000 ҳафта интихоби тасодуфии мизоҷ ва тренерро ҳам илова мекунад, аз ҷумла оши палав ва самбӯса.", "");

/* 3. Панҷ корбари намунавӣ */
type Man = { title: string; age: number; kg: number; cm: number; goal: number; pain?: Pain[] };
const MEN: Man[] = [
  { title: "95 кг, 30 сола", age: 30, kg: 95, cm: 180, goal: 80 },
  { title: "125 кг, 45 сола, дарди зону", age: 45, kg: 125, cm: 178, goal: 95, pain: ["knee"] },
  { title: "75 кг, 22 сола", age: 22, kg: 75, cm: 172, goal: 68 },
  { title: "17 сола", age: 17, kg: 90, cm: 175, goal: 75 },
  { title: "Мақсад бо BMI аз 18,5 паст", age: 28, kg: 80, cm: 180, goal: 55 },
];
out.push("## 2. Панҷ корбари намунавӣ", "", "Қад ва вазни мақсад дар супориш набуданд, онҳоро барои намуна ман гузоштам.", "");
for (const m of MEN) {
  out.push(`### ${m.title}`, "", `Қад ${m.cm} см, BMI ${n1(bmi(m.kg, m.cm))}, мақсад ${m.goal} кг.`, "");
  const r = bodySchema.safeParse({ sex: "male", age: String(m.age), height_cm: String(m.cm), start_weight: String(m.kg), goal_weight: String(m.goal) });
  if (!r.success) { out.push(`**Қабул нашуд, нақша дода нашуд.** Ҷавоби сайт: «${r.error.issues[0].message}»`, ""); continue; }
  const t = dailyTargets({ sex: "male", weightKg: m.kg, heightCm: m.cm, age: m.age, trainingDays: 3, goalKg: m.goal });
  const eta = estimateGoal({ sex: "male", startKg: m.kg, goalKg: m.goal, heightCm: m.cm, age: m.age, trainingDays: 3 });
  const pain_areas = m.pain ?? [], no_jump = mustNotJump({ bmi: bmi(m.kg, m.cm), pain_areas, light: false });
  const p: TrainingProfile = { sex: "male", age: m.age, level: "beginner", stage: 2, location: "gym", home_equipment: [], pain_areas, light: false, no_jump, weight_kg: m.kg, training_days: [1, 3, 5] };
  const first = DOW.flatMap((name, i) => {
    const d = buildDayPlan({ ...p, stage: 1 }, { date: addDays(MON, i), stageWeek: 1, weights: {}, deload: false, fatigueCut: false }, exercises, subs);
    return d.kind === "rest" ? [] : [{ name, minutes: d.minutes }];
  });
  out.push(`- Калория: ${t.kcal} ккал дар рӯз (камбуд ${Math.round(t.deficit)}), сафеда ${t.proteinMin}–${t.proteinMax} г, об ${n1(t.water.min)}–${n1(t.water.max)} л.`,
    `- Суръат: ≈ ${dec(weeklyLossKg(t.deficit), 2)} кг дар ҳафта${eta ? `, то мақсад ≈ ${eta.weeks} ҳафта` : ""}.`,
    `- Ҷаҳиш, берпи ва ресмон: ${no_jump ? "**манъ**" : "иҷозат"}.`,
    `- Ду ҳафтаи аввал: ${first.map((d) => `${d.name} ${d.minutes} дақ.`).join(", ")} Ҷадвали поён аз ҳафтаи сеюм аст.`, "", "| Рӯз | Машқ | Кардио | ≈ ккал |", "|---|---|---|---|");
  const used = new Set<string>();
  DOW.forEach((name, i) => {
    const d = buildDayPlan(p, { date: addDays(MON, i), stageWeek: 1, weights: {}, deload: false, fatigueCut: false }, exercises, subs);
    if (d.kind === "rest") { out.push(`| ${name} | ${d.message} | – | – |`); return; }
    const list = (k: string[]) => d.sections.filter((s) => k.includes(s.key)).flatMap((s) => s.items);
    for (const x of d.sections.flatMap((s) => s.items)) used.add(x.slug);
    out.push(`| ${name}: ${d.title}, ${d.minutes} дақ. | ${list(["main"]).map((x) => `${x.name} ${x.sets} × ${x.reps}`).join("; ") || "–"} | ${list(["hiit", "cardio"]).map((x) => `${x.name}, ${x.reps}`).join("; ") || "–"} | ${d.kcal ?? "–"} |`);
  });
  const jump = exercises.filter((e) => used.has(e.slug) && e.high_impact), hurt = exercises.filter((e) => used.has(e.slug) && e.stresses.some((s) => pain_areas.includes(s)));
  if (no_jump) out.push("", `Санҷиш: машқи ҷаҳишдор ${jump.length}, машқе, ки ба ҷои дард зиён мекунад ${hurt.length}.`);
  const day = buildWeekMenu({ foods, date: MON, targets: t, seed: m.title })[0];
  out.push("", "| Хӯроки душанбе | Ном | Грамм | ккал |", "|---|---|---|---|",
    ...day.meals.map((x) => `| ${MEAL_LABEL[x.meal]} | ${x.dish!.name}${x.sides.length ? ` + ${x.sides.map((s) => s.name).join(", ")}` : ""} | ${x.grams} | ${x.kcal} |`),
    `| Ҷамъ | сафеда ${day.protein} г, сабзавот ва мева ${day.produce} г, намак ≈ ${n1(day.salt)} г | | ${day.kcal} |`, "");
}

/* 4. Чат: айнан ҳамон функсия, ки дар /chat ҷавоб медиҳад */
const man = MEN[0];
const targets = dailyTargets({ sex: "male", weightKg: man.kg, heightCm: man.cm, age: man.age, trainingDays: 3, goalKg: man.goal });
const profile: TrainingProfile = { sex: "male", age: man.age, level: "beginner", stage: 2, location: "gym", home_equipment: [], pain_areas: [], light: false, no_jump: mustNotJump({ bmi: bmi(man.kg, man.cm), pain_areas: [], light: false }), weight_kg: man.kg, training_days: [1, 3, 5] };
const c = chatContext({
  p: { sex: "male", targets, weeklyKg: weeklyLossKg(targets.deficit), eta: estimateGoal({ sex: "male", startKg: man.kg, goalKg: man.goal, heightCm: man.cm, age: man.age, trainingDays: 3, from: new Date(MON) }), currentWeight: man.kg, goalKg: man.goal, height_cm: man.cm, medical: [], askHealth: false },
  foods, week: buildWeekMenu({ foods, date: MON, targets, seed: man.title }), date: MON, seed: man.title, hour: 13,
  plan: buildDayPlan(profile, { date: MON, stageWeek: 1, weights: {}, deload: false, fatigueCut: false }, exercises, subs), done: false, time: "18:00", library: exercises, profile,
});
out.push("## 3. Чат", "", `Мизоҷ: ${man.title}. Чат бо қоидаҳо ҷавоб медиҳад, ҳоло ба ягон AI пайваст нест.`, "");
for (const q of ["ош хӯрам мешавад?", "3 рӯз гурусна монам?"]) {
  const a = answerQuestion(q, c);
  out.push(`**Савол: ${q}**`, "", ...a.text.flatMap((x) => [`> ${x}`, ">"]),
    ...(a.offers ?? []).map((o) => `> - ${o.name}, ${o.grams} г, ${o.kcal} ккал`), ...(a.source ? [">", `> Манбаъ: [${a.source.name}](${a.source.url})`] : []), "");
}
writeFileSync("docs/PROOF.md", out.join("\n"));
console.log(`docs/PROOF.md: меню ${menu.length}, вазнин ${heavyMenu.length}; ${meals} хӯроки тасодуфӣ, вазнин ${heavy}`);
if (heavyMenu.length || heavy) process.exit(1);
