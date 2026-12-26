/**
 * Хӯрок: менюи ҳафта, «Иваз кардан», сабт ва маслиҳат (қисми 3-и супориш).
 * Ба меню танҳо хӯрокҳои санҷидашуда (`on_menu` ва `verified`) медароянд ва ҳар порция аз
 * isHeavy() мегузарад. Рақамҳо аз базаи хӯрокҳо гирифта мешаванд, дар ин ҷо ягон рақами хӯрок нест.
 */
import type { Sex } from "./health";
import { KCAL_FLOOR, MEAL_KEYS, type MealKey, type Targets } from "./energy";
import { heavyReasons, nameReasons, type HeavyReason } from "./heavy";
import { searchByName } from "./search";
import { addDays, isoDow } from "./training/plan";

export type Meal = MealKey;
export const MEALS = MEAL_KEYS;
export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: "Наҳорӣ", lunch: "Хӯроки нисфирӯзӣ", dinner: "Шом", snack: "Газак",
};

/** Як хӯрок дар ҳафта на зиёда аз ин */
export const WEEKLY_LIMIT = 2;
/** «Иваз кардан»: фарқи калория на зиёда аз 10 % */
export const SWAP_TOLERANCE = 0.1;
export const SWAP_COUNT = 3;
/** Бо «Таомҳои дигар» то ин қадар таомро варақ задан мумкин */
export const SWAP_MAX = 12;
/** Таоми нав дар «Иваз кардан» то ду ҳафта баъди ба меню даромадан нишонаи «Нав» дорад */
export const isNewDish = (f: Pick<FoodRow, "menu_from">, today: string) => !!f.menu_from && today < addDays(f.menu_from, 14);
/** WHO: намак то 5 г, сабзавот ва мева аз 400 г дар рӯз */
export const SALT_MAX_G = 5;
export const PRODUCE_MIN_G = 400;
/** Намак = натрий × 2,5 (WHO: 5 г намак = 2 г натрий) */
const SALT_PER_SODIUM = 2.5;

export type RecipePart = { food_id: number; grams: number };
export type FoodRow = {
  id: number; slug: string; name_tj: string; name_alt?: string | null; category: string; meal_tags: Meal[];
  kcal_100: number | null; protein_100: number | null; fat_100: number | null; carb_100: number | null;
  portion_g: number; portion_label: string | null; variant: string | null; variant_group: string | null;
  // сутунҳои нав: то миграция ба база нарасад, вуҷуд надоранд
  verified?: boolean; on_menu?: boolean; fried?: boolean;
  fiber_100?: number | null; sugar_100?: number | null; sodium_mg_100?: number | null;
  raw_factor?: number | null; raw_label?: string | null;
  /** душанбее, ки аз он таом ба менюи худкор медарояд; холӣ = аз аввал */
  menu_from?: string | null;
  cook_minutes?: number | null; steps?: string[] | null; image_url?: string | null;
  parts?: RecipePart[];
};
export type FoodIndex = ReadonlyMap<number, FoodRow>;
/**
 * Рӯйхати умумии сервер (memo.ts) яхкардашуда аст ва иваз намешавад, пас чизҳои аз он ҳисобшударо нигоҳ медорем:
 * вагарна ҳар кушодани «Имрӯз» ва «Хӯрок» садҳо номро аз нав месанҷид.
 */
const LISTS = new WeakMap<readonly FoodRow[], { index: FoodIndex; fits: Map<string, Fit> }>();
function listOf(foods: readonly FoodRow[]) {
  const make = () => ({ index: new Map(foods.map((f) => [f.id, f])) as FoodIndex, fits: new Map<string, Fit>() });
  if (!Object.isFrozen(foods)) return make();
  let list = LISTS.get(foods);
  if (!list) LISTS.set(foods, list = make());
  return list;
}
export const indexFoods = (foods: readonly FoodRow[]): FoodIndex => listOf(foods).index;
/** Ҳамон индекс аз рӯи slug, як бор сохта мешавад */
const SLUGS = new WeakMap<FoodIndex, Map<string, FoodRow>>();
function slugIndex(index: FoodIndex): Map<string, FoodRow> {
  let m = SLUGS.get(index);
  if (!m) SLUGS.set(index, m = new Map([...index.values()].map((f) => [f.slug, f])));
  return m;
}

export type Ingredient = { slug: string; name: string; grams: number; hint: string | null };
export type MenuItem = {
  food_id: number; slug: string; name: string; mult: number; grams: number; label: string;
  kcal: number; protein: number; fat: number; carb: number; fiber: number; salt: number;
  /** сабзавот ва мева (бе картошка), г */
  produce: number;
  minutes: number | null; image: string | null; ingredients: Ingredient[]; steps: string[];
};

const n = (v: number | null | undefined) => Number(v ?? 0);
const r1 = (x: number) => Math.round(x * 10) / 10;
/** WHO картошкаро ба «400 г сабзавот ва мева» ҳисоб намекунад */
const isProduce = (f: FoodRow) => (f.category === "vegetable" || f.category === "fruit") && !f.slug.startsWith("potato");

// ---------------------------------------------------------------- матнҳо

/** 2.25 → «2¼», 0.5 → «½» */
export function multText(mult: number): string {
  const whole = Math.floor(mult + 1e-9);
  const frac = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" }[Math.round((mult - whole) * 4) / 4 as 0 | 0.25 | 0.5 | 0.75] ?? "";
  return `${whole || ""}${frac}` || "0";
}

/**
 * Миқдор бо ченаки хона: «1 дона» × 1,3 → «≈ 1¼ дона», «2 дона» × 1,5 → «3 дона».
 * Грамм ҳамеша дақиқ аст, ин танҳо ёрӣ барои касест, ки тарозуи хӯрок надорад.
 */
export function countText(mult: number, label: string | null): string | null {
  const m = /^(\d+(?:[.,]\d+)?|[½¼¾])(?:–(\d+))?\s+(\S.*)$/.exec(label ?? "");
  if (!m || !(mult > 0)) return null;
  const num = (t: string) => ({ "½": 0.5, "¼": 0.25, "¾": 0.75 } as Record<string, number>)[t] ?? Number(t.replace(",", "."));
  const a = num(m[1]), b = m[2] ? num(m[2]) : a;
  const x = ((a + b) / 2) * mult;
  const r = x >= 3 ? Math.round(x) : Math.max(0.25, Math.round(x * 4) / 4);
  return `${Math.abs(r - x) > 0.02 ? "≈ " : ""}${x >= 3 ? r : multText(r)} ${m[3]}`;
}

/** Грамм барои навиштан: 5 г қадам, равған 1 г, намак 0,1 г */
const roundGrams = (g: number) => (g < 2 ? r1(g) : g < 20 ? Math.round(g) : Math.round(g / 5) * 5);

function ingredientHint(f: FoodRow, grams: number): string | null {
  if (f.slug === "salt") return grams < 0.5 ? "дар нӯги корд" : grams < 1.1 ? "≈ ⅛ қошуқи хурд" : "≈ ¼ қошуқи хурд";
  if (f.slug === "water") return null;
  if (f.raw_factor && f.raw_label) return `≈ ${roundGrams(grams * n(f.raw_factor))} г ${f.raw_label}`;
  const text = countText(grams / n(f.portion_g), f.portion_label);
  return text ? (text.startsWith("≈") ? text : `≈ ${text}`) : null;
}

// ---------------------------------------------------------------- як порция

export function makeItem(f: FoodRow, mult: number, index: FoodIndex): MenuItem {
  const grams = n(f.portion_g) * mult;
  const k = (v: number | null | undefined) => (n(v) * grams) / 100;
  const parts = (f.parts ?? []).flatMap((p) => {
    const food = index.get(p.food_id);
    return food ? [{ food, grams: n(p.grams) * mult }] : [];
  });
  return {
    food_id: f.id, slug: f.slug, name: f.name_tj, mult, grams: Math.round(grams),
    label: f.on_menu ? `${f.portion_label ?? "1 порсия"} · ${Math.round(grams)} г` : `${Math.round(grams)} г`,
    kcal: Math.round(k(f.kcal_100)), protein: r1(k(f.protein_100)), fat: r1(k(f.fat_100)), carb: r1(k(f.carb_100)),
    fiber: r1(k(f.fiber_100)), salt: Math.round((k(f.sodium_mg_100) * SALT_PER_SODIUM) / 10) / 100,
    produce: Math.round(parts.length ? parts.filter((p) => isProduce(p.food)).reduce((s, p) => s + p.grams, 0) : isProduce(f) ? grams : 0),
    minutes: f.cook_minutes ?? null, image: f.image_url ?? null,
    ingredients: parts.map(({ food, grams: g }) => ({ slug: food.slug, name: food.name_tj, grams: roundGrams(g), hint: ingredientHint(food, g) })),
    steps: f.steps ?? [],
  };
}

/** Як таом дар ҳафта чанд бор: одатан 2. Ҷигар танҳо 1 бор, чун витамини A дар он хеле зиёд аст (NHS). */
export function weeklyLimit(f: FoodRow, index: FoodIndex): number {
  const liver = [f.slug, ...(f.parts ?? []).map((p) => index.get(p.food_id)?.slug ?? "")].some((s) => s.includes("liver"));
  return liver ? 1 : WEEKLY_LIMIT;
}

/** Сабабҳои номӣ барои хӯроки яхкардашуда: як бор барои ҳар рӯйхат */
const NAMED = new WeakMap<FoodRow, { index: FoodIndex; reasons: readonly HeavyReason[] }>();
function namedReasons(f: FoodRow, index: FoodIndex): readonly HeavyReason[] {
  const hit = NAMED.get(f);
  if (hit?.index === index) return hit.reasons;
  const reasons = nameReasons({
    name: f.name_tj, alt: f.name_alt, fried: f.fried, ingredients: (f.parts ?? []).map((p) => index.get(p.food_id)?.name_tj ?? ""),
  });
  if (Object.isFrozen(f)) NAMED.set(f, { index, reasons });
  return reasons;
}

/** Санҷиши хӯроки база дар андозаи додашуда */
export function foodHeavyReasons(f: FoodRow, kcal: number, grams: number, dayKcal: number, index: FoodIndex): HeavyReason[] {
  return heavyReasons({ name: f.name_tj, kcal, grams }, dayKcal, namedReasons(f, index));
}

/**
 * Хӯрокҳое, ки ба меню дохил шуда метавонанд. Бо `monday` — танҳо онҳое, ки то ин ҳафта дар меню буданд:
 * таоми нав аз душанбеи оянда медарояд, то менюи ҳафтае, ки барояш бозор шудааст, иваз нашавад.
 */
export function menuPool(foods: readonly FoodRow[], meal?: Meal, monday?: string): FoodRow[] {
  return foods.filter((f) => f.on_menu && f.verified !== false && f.kcal_100 != null && n(f.kcal_100) > 0
    && (!meal || f.meal_tags.includes(meal)) && (!monday || !f.menu_from || f.menu_from <= monday));
}

// ---------------------------------------------------------------- порция барои норми вақти хӯрок

const STEP = 0.02;
const MAX_MULT = 2;
/** Агар як табақ кофӣ набошад: чизи оддии ҷудогона, то табақ аз ҳад калон ва шӯр нашавад */
const SIDES: Record<Meal, { slug: string; min: number; max: number }[]> = {
  breakfast: [{ slug: "apple", min: 90, max: 200 }, { slug: "yogurt_plain", min: 100, max: 250 }],
  lunch: [{ slug: "buckwheat_cooked", min: 80, max: 250 }, { slug: "apple", min: 90, max: 200 }],
  dinner: [{ slug: "potato_boiled", min: 100, max: 250 }, { slug: "apple", min: 90, max: 200 }],
  snack: [{ slug: "apple", min: 90, max: 200 }, { slug: "yogurt_plain", min: 100, max: 200 }],
};
const stepMult = (x: number, max: number) => Math.min(max, Math.max(0.5, Math.round(x / STEP) * STEP));
const fix = (x: number) => Math.round(x * 100) / 100;

/** Табақ то кадом андоза калон мешавад (`comfort`) ва иловаҳо чӣ қадар зиёд мешаванд (`side`) */
export type Fit = { comfort: number; side: number };

/** Табақ + иловаҳо, то ба норми вақти хӯрок расад */
export function fitMeal(dish: FoodRow, target: number, meal: Meal, index: FoodIndex, fit: Fit): { dish: MenuItem; sides: MenuItem[] } {
  const per = (n(dish.kcal_100) * n(dish.portion_g)) / 100;
  let mult = fix(stepMult(target / per, fit.comfort));
  const sides: MenuItem[] = [];
  let rest = target - per * mult;
  if (rest > per * STEP / 2) {
    const bySlug = slugIndex(index);
    const has = new Set((dish.parts ?? []).map((p) => index.get(p.food_id)?.slug));
    for (const s of SIDES[meal]) {
      const f = bySlug.get(s.slug);
      if (!f || f.verified === false || !f.kcal_100) continue;
      // агар ин чиз аллакай дар табақ бошад, илова хурдтар мешавад
      const max = Math.round((s.max * fit.side * (has.has(s.slug) ? 0.5 : 1)) / 10) * 10;
      const grams = Math.min(max, Math.round((rest / n(f.kcal_100)) * 10) * 10);
      if (grams < s.min) continue;
      const item = makeItem({ ...f, on_menu: false }, grams / n(f.portion_g), index);
      sides.push({ ...item, label: [`${grams} г`, countText(grams / n(f.portion_g), f.portion_label)].filter(Boolean).join(" · ") });
      rest -= item.kcal;
    }
    // чизе, ки илова пур карда натавонист, ба худи табақ мегузарад: норма бояд пурра бошад
    mult = fix(stepMult(mult + rest / per, MAX_MULT));
  }
  return { dish: makeItem(dish, mult, index), sides };
}

/**
 * Андозаи табақ барои мизоҷ. Одатан табақ то 1,4 баробар калон мешавад. Агар бо ин сафеда аз
 * 1,6 г/кг гузарад (мизоҷи сабуктар ва фаъол), табақ хурдтар мемонад ва боқимондаро себ, гречка
 * ё картошка пур мекунад. Барои нормаи хеле калон (аз 2400 ккал) иловаҳо калонтар мешаванд.
 * Аз рӯи таомҳои ҳамон ҳафта (`monday`) ҳисоб мешавад: таоми нав порцияи ин ҳафтаро дигар намекунад.
 */
export function fitFor(foods: readonly FoodRow[], targets: Targets, index = indexFoods(foods), monday?: string): Fit {
  const { fits } = listOf(foods);
  const key = [monday ?? "", targets.kcal, targets.proteinMax, ...MEALS.map((m) => targets.meals[m])].join("|");
  const known = fits.get(key);
  if (known) return known;
  const fit = findFit(foods, targets, index, monday);
  if (fits.size >= 2000) fits.clear();
  fits.set(key, fit);
  return fit;
}

function findFit(foods: readonly FoodRow[], targets: Targets, index: FoodIndex, monday?: string): Fit {
  const side = Math.max(1, Math.round((targets.kcal / 2400) * 10) / 10);
  const pools = MEALS.map((meal) => ({ meal, pool: menuPool(foods, meal, monday) })).filter((x) => x.pool.length);
  let fit: Fit = { comfort: 1.4, side };
  for (const comfort of [1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1, 0.95, 0.9]) {
    fit = { comfort, side };
    const protein = pools.reduce((sum, { meal, pool }) => sum + pool.reduce((s, f) => {
      const m = fitMeal(f, targets.meals[meal], meal, index, fit);
      return s + m.dish.protein + m.sides.reduce((x, i) => x + i.protein, 0);
    }, 0) / pool.length, 0);
    if (protein <= targets.proteinMax) break;
  }
  return fit;
}

// ---------------------------------------------------------------- менюи ҳафта

export type MenuPick = {
  date: string; meal: Meal; food_id: number | null; custom_name: string | null; custom_kcal: number | null;
  grams: number | null; set_by: "client" | "trainer"; note: string | null;
};
export type MenuMeal = {
  meal: Meal; target: number; source: "auto" | "client" | "trainer"; note: string | null;
  dish: MenuItem | null; custom: { name: string; kcal: number; grams: number } | null; sides: MenuItem[];
  kcal: number; grams: number; protein: number; fat: number; carb: number; salt: number; produce: number;
};
export type DayMenu = { date: string; meals: MenuMeal[]; kcal: number; protein: number; salt: number; produce: number };

/** FNV-1a: интихоби такроршаванда (ҳамон рӯз ҳамон меню) */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export const mondayOf = (date: string) => addDays(date, 1 - isoDow(date));
const weekNo = (monday: string) => Math.floor(Date.parse(`${monday}T00:00:00Z`) / (7 * 86400000));

/** Тартиби хӯрокҳо барои мизоҷ; ҳар ҳафта 7 ҷой пеш меравад, то ҳафтаҳо якхела набошанд */
function weekOrder(pool: FoodRow[], meal: Meal, monday: string, seed: string): FoodRow[] {
  const list = pool.slice().sort((a, b) => hash(`${seed}|${meal}|${a.slug}`) - hash(`${seed}|${meal}|${b.slug}`) || a.id - b.id);
  const off = list.length ? (weekNo(monday) * 7) % list.length : 0;
  return [...list.slice(off), ...list.slice(0, off)];
}

type Cand = { food: FoodRow; protein: number; salt: number; produce: number; source: string; starch: string };

function candidate(food: FoodRow, target: number, meal: Meal, index: FoodIndex, dayKcal: number, fit: Fit): Cand | null {
  const m = fitMeal(food, target, meal, index, fit);
  const all = [m.dish, ...m.sides];
  const kcal = all.reduce((s, i) => s + i.kcal, 0), grams = all.reduce((s, i) => s + i.grams, 0);
  if (foodHeavyReasons(food, kcal, grams, dayKcal, index).length) return null;
  const parts = (food.parts ?? []).flatMap((p) => { const f = index.get(p.food_id); return f ? [{ f, g: n(p.grams) }] : []; });
  const top = (key: "protein_100" | "carb_100") =>
    parts.map((p) => ({ s: p.f.slug, v: n(p.f[key]) * p.g })).sort((a, b) => b.v - a.v)[0]?.s.split("_")[0] ?? "";
  return {
    food, protein: all.reduce((s, i) => s + i.protein, 0), salt: all.reduce((s, i) => s + i.salt, 0),
    produce: all.reduce((s, i) => s + i.produce, 0), source: top("protein_100"), starch: top("carb_100"),
  };
}

type DaySet = Partial<Record<Meal, Cand>>;

/** «Нархи» рӯз: 0 = сафеда дар доираи 1,2–1,6 г/кг, намак то 5 г, сабзавоту мева аз 400 г, бе такрор */
function dayCost(set: DaySet, basis: Targets): number {
  const all = Object.values(set);
  const sum = (key: "protein" | "salt" | "produce") => all.reduce((t, c) => t + c[key], 0);
  const p = sum("protein");
  const { breakfast: b, lunch: l, dinner: d, snack: s } = set;
  return Math.max(0, basis.proteinMin - p, p - basis.proteinMax) * 2
    + (sum("salt") > SALT_MAX_G ? 20 + (sum("salt") - SALT_MAX_G) * 60 : 0)
    + Math.max(0, PRODUCE_MIN_G - sum("produce")) / 5
    + (l && d && l.source === d.source ? 8 : 0) + (l && d && l.starch === d.starch ? 4 : 0)
    + (b && s && b.source === s.source ? 4 : 0);
}

/** Рӯзе, ки ба ҳадди сафеда ё сабзавот намерасад (танҳо дар нормаи хеле паст, 1200–1350 ккал) */
function short(set: DaySet, basis: Targets): boolean {
  const all = Object.values(set);
  return all.reduce((t, c) => t + c.protein, 0) < basis.proteinMin - 0.5 || all.reduce((t, c) => t + c.produce, 0) < PRODUCE_MIN_G;
}

/** Агар иваз кардани як хӯрок кофӣ набошад, ду хӯрок якҷоя иваз мешавад, то рӯз ба ҳад расад */
function repairDay(set: DaySet, options: Record<Meal, Cand[]>, basis: Targets): DaySet {
  let best = set;
  // то се давр: ҳар давр ҷуфти беҳтаринро мегирад, ҳатто агар ҳоло то ҳад нарасад
  for (let round = 0; round < 3 && short(best, basis); round++) {
    const from = best;
    let cost = Infinity;
    MEALS.forEach((a, n) => MEALS.slice(n + 1).forEach((b) => {
      options[a].forEach((x, i) => options[b].forEach((y, j) => {
        const next = { ...from, [a]: x, [b]: y };
        const c = dayCost(next, basis) + (i + j) * 0.1 + (short(next, basis) ? 50 : 0);
        if (c < cost) { best = next; cost = c; }
      }));
    }));
  }
  return best;
}

/**
 * Менюи ҳафта (душанбе–якшанбе). Барои ҳар рӯз чор хӯрок ҳамон тавр интихоб мешавад, ки якҷоя
 * сафеда, намак ва сабзавот дар доираи меъёр бошанд. Дар менюи худкор як хӯрок ҳафтае як бор
 * меояд; бо «Иваз кардан» — на зиёда аз 2 бор.
 *
 * `basis` — норми аввали ҳафта: хӯрокҳо аз рӯи он интихоб мешаванд, порцияҳо аз рӯи `targets`.
 * Пас, агар вазни нав навишта шавад, танҳо грамм иваз мешавад, на худи хӯрок (бозор аллакай шудааст).
 */
export function buildWeekMenu(o: {
  foods: readonly FoodRow[]; date: string; targets: Targets; basis?: Targets; seed: string; picks?: readonly MenuPick[];
}): DayMenu[] {
  const index = indexFoods(o.foods);
  const monday = mondayOf(o.date);
  const basis = o.basis ?? o.targets;
  const fit = fitFor(o.foods, basis, index, monday);
  const orders = Object.fromEntries(MEALS.map((meal) => [
    meal,
    weekOrder(menuPool(o.foods, meal, monday), meal, monday, o.seed)
      .map((f) => candidate(f, basis.meals[meal], meal, index, basis.kcal, fit)).filter((c): c is Cand => !!c),
  ])) as Record<Meal, Cand[]>;
  const used = new Set<number>(), again = new Set<number>();
  const days: DayMenu[] = [];

  for (let d = 0; d < 7; d++) {
    const date = addDays(monday, d);
    const options = Object.fromEntries(MEALS.map((meal) => {
      const free = orders[meal].filter((c) => !used.has(c.food.id));
      return [meal, free.length ? free : orders[meal]];
    })) as Record<Meal, Cand[]>;
    let set: DaySet = {};
    for (const meal of MEALS) if (options[meal][0]) set[meal] = options[meal][0];
    // навбат ба навбат ҳар вақти хӯрокро беҳтар мекунем; ҷои хӯрок дар навбат ҳам каме вазн дорад
    for (let round = 0; round < 4; round++) {
      let changed = false;
      for (const meal of MEALS) {
        const ranked = options[meal]
          .map((c, i) => ({ c, cost: dayCost({ ...set, [meal]: c }, basis) + i * 0.7 }))
          .sort((x, y) => x.cost - y.cost);
        if (ranked[0] && ranked[0].c !== set[meal]) { set[meal] = ranked[0].c; changed = true; }
      }
      if (!changed) break;
    }
    if (short(set, basis)) {
      set = repairDay(set, options, basis);
      // охири ҳафта хӯрокҳои серсафеда тамом шуда метавонанд: он гоҳ як хӯрок бори дуюм меояд (WEEKLY_LIMIT)
      if (short(set, basis)) set = repairDay(set, Object.fromEntries(MEALS.map((m) => [m, orders[m].filter((c) => !again.has(c.food.id) && !(used.has(c.food.id) && weeklyLimit(c.food, index) === 1))])) as Record<Meal, Cand[]>, basis);
    }
    for (const c of Object.values(set)) (used.has(c.food.id) ? again : used).add(c.food.id);

    const meals = MEALS.map((meal) => buildMeal(meal, set[meal]?.food ?? null, date, o.targets, index, o.picks ?? [], fit));
    const total = (key: "kcal" | "protein" | "salt" | "produce") => meals.reduce((t, m) => t + m[key], 0);
    days.push({ date, meals, kcal: total("kcal"), protein: Math.round(total("protein")), salt: r1(total("salt")), produce: total("produce") });
  }
  return days;
}

function buildMeal(meal: Meal, auto: FoodRow | null, date: string, targets: Targets, index: FoodIndex, picks: readonly MenuPick[], fit: Fit): MenuMeal {
  const target = targets.meals[meal];
  const base = { meal, target, note: null, custom: null } as const;
  const sumUp = (items: MenuItem[]) => {
    const t = (key: "kcal" | "grams" | "protein" | "fat" | "carb" | "salt" | "produce") => items.reduce((s, i) => s + i[key], 0);
    return { kcal: t("kcal"), grams: t("grams"), protein: r1(t("protein")), fat: r1(t("fat")), carb: r1(t("carb")), salt: Math.round(t("salt") * 100) / 100, produce: t("produce") };
  };
  const pick = picks.find((x) => x.date === date && x.meal === meal);
  if (pick?.custom_name && pick.custom_kcal != null && pick.grams != null) {
    const kcal = n(pick.custom_kcal), grams = n(pick.grams);
    // пешниҳоди тренер аз нав санҷида мешавад: норма шояд дигар шуда бошад
    if (!heavyReasons({ name: pick.custom_name, kcal, grams }, targets.kcal).length) {
      return {
        ...base, source: pick.set_by, note: pick.note, dish: null, sides: [], custom: { name: pick.custom_name, kcal, grams },
        kcal, grams, protein: 0, fat: 0, carb: 0, salt: 0, produce: 0,
      };
    }
  }
  const chosen = pick?.food_id != null ? index.get(pick.food_id) : undefined;
  if (pick && chosen && chosen.verified !== false && chosen.kcal_100 != null && (pick.set_by === "trainer" || chosen.on_menu)) {
    const fitted = pick.grams != null
      ? { dish: makeItem(chosen, n(pick.grams) / n(chosen.portion_g), index), sides: [] as MenuItem[] }
      : fitMeal(chosen, target, meal, index, fit);
    const s = sumUp([fitted.dish, ...fitted.sides]);
    if (!foodHeavyReasons(chosen, s.kcal, s.grams, targets.kcal, index).length) {
      return { ...base, source: pick.set_by, note: pick.note, ...fitted, ...s };
    }
  }
  if (!auto) return { ...base, source: "auto", dish: null, sides: [], ...sumUp([]) };
  const fitted = fitMeal(auto, target, meal, index, fit);
  return { ...base, source: "auto", ...fitted, ...sumUp([fitted.dish, ...fitted.sides]) };
}

/** Чанд бор хӯрок дар менюи ҳафта ҳаст (бе ҷои додашуда) */
export function timesInWeek(week: readonly DayMenu[], foodId: number, except?: { date: string; meal: Meal }): number {
  let c = 0;
  for (const d of week) for (const m of d.meals) {
    if (m.dish?.food_id === foodId && !(except && d.date === except.date && m.meal === except.meal)) c++;
  }
  return c;
}

/** total, totalGrams: табақ ҳамроҳи иловаҳо */
export type SwapOption = MenuItem & { total: number; totalGrams: number };

/**
 * «Иваз кардан»: хӯрокҳои дигари ҳамон вақт, фарқи калория то 10 %, дар ҳафта на зиёда аз 2 бор (ҷигар 1),
 * на вазнин. Аввал онҳое, ки ин ҳафта ҳоло набуданд. Таоми нав дар ин ҷо дарҳол ҳаст.
 */
export function swapOptions(o: {
  foods: readonly FoodRow[]; week: readonly DayMenu[]; date: string; meal: Meal; targets: Targets; basis?: Targets; seed: string; max?: number;
}): SwapOption[] {
  const index = indexFoods(o.foods);
  const fit = fitFor(o.foods, o.basis ?? o.targets, index, mondayOf(o.date));
  const now = o.week.find((d) => d.date === o.date)?.meals.find((m) => m.meal === o.meal);
  if (!now || !now.kcal) return [];
  // хӯроки худи тренер метавонад аз ҳиссаи ин вақт камтар ё бештар бошад: ивазҳо ба он баробар мешаванд
  const aim = now.custom ? now.kcal : now.target;
  return menuPool(o.foods, o.meal)
    .filter((f) => f.id !== now.dish?.food_id)
    .map((f) => ({ f, times: timesInWeek(o.week, f.id, { date: o.date, meal: o.meal }) }))
    .filter((x) => x.times < weeklyLimit(x.f, index))
    .flatMap(({ f, times }) => {
      const m = fitMeal(f, aim, o.meal, index, fit);
      const all = [m.dish, ...m.sides];
      const total = all.reduce((s, i) => s + i.kcal, 0), grams = all.reduce((s, i) => s + i.grams, 0);
      if (Math.abs(total - now.kcal) > now.kcal * SWAP_TOLERANCE) return [];
      if (foodHeavyReasons(f, total, grams, o.targets.kcal, index).length) return [];
      return [{ item: { ...m.dish, total, totalGrams: grams }, times, order: hash(`${o.seed}|${o.date}|${o.meal}|${f.slug}`) }];
    })
    .sort((a, b) => a.times - b.times || a.order - b.order)
    .slice(0, o.max ?? SWAP_COUNT)
    .map((x) => x.item);
}

// ---------------------------------------------------------------- сабти хӯрок

export const PORTION_MULT = { small: 0.5, medium: 1, large: 1.5 } as const;
export type PortionSize = keyof typeof PORTION_MULT | "custom";
export const PORTION_LABEL: Record<keyof typeof PORTION_MULT, string> = { small: "Кам (½)", medium: "Миёна (1)", large: "Зиёд (1½)" };

export function portionSizeOf(mult: number): PortionSize {
  return mult === 0.5 ? "small" : mult === 1 ? "medium" : mult === 1.5 ? "large" : "custom";
}

export type Advice = { tone: "info" | "warn" | "success"; title: string; text: string };

/**
 * Маслиҳат баъди хӯрдан. Танбеҳ нест: на гуруснагӣ, на машқи «ҷазо», хӯроки навбатӣ муқаррарӣ.
 */
export function eatingAdvice(o: { eaten: number; target: number; dinnerLogged: boolean; hour: number; sex: Sex }): Advice[] {
  const over = o.eaten - o.target;
  if (over > 50) {
    return [{ tone: "info", title: `Имрӯз ${Math.round(over)} ккал аз норм зиёд шуд`,
      text: "Як рӯз ҳеҷ чизро вайрон намекунад. Хӯроки навбатиро муқаррарӣ хӯред: гурусна намонед, машқи иловагӣ ҳам лозим нест." }];
  }
  const dayDone = o.dinnerLogged || o.hour >= 21;
  if (dayDone && o.eaten > 0 && o.eaten < KCAL_FLOOR[o.sex]) {
    return [{ tone: "warn", title: "Имрӯз кам хӯрдед",
      text: o.sex === "female"
        ? `Навиштед: ${Math.round(o.eaten)} ккал. Барои зан аз ${KCAL_FLOOR.female} ккал кам хӯрдан хуб нест: мушак кам мешавад ва гуруснагӣ зиёд. Газаки аз менюро хӯред ё чизеро, ки фаромӯш кардед, нависед.`
        : `Навиштед: ${Math.round(o.eaten)} ккал. Барои мард аз ${KCAL_FLOOR.male} ккал кам хӯрдан хуб нест: мушак кам мешавад ва гуруснагӣ зиёд. Газаки аз менюро хӯред ё чизеро, ки фаромӯш кардед, нависед.` }];
  }
  if (o.dinnerLogged && o.eaten > 0 && Math.abs(over) <= 100) {
    return [{ tone: "success", title: "Имрӯз дар доираи норм хӯрдед", text: "Ҳамин тавр идома диҳед." }];
  }
  return [];
}

/** Ҷустуҷӯи хӯрок дар «Чӣ хӯрдед» */
export const searchFoods = <T extends { name: string; alt?: string | null }>(foods: readonly T[], query: string, limit = 8): T[] => searchByName(foods, query, limit);
