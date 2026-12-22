/**
 * Ҳисоби калория ва менюи рӯз (қисми 11 ва 12).
 * Ҳамаи рақамҳои хӯрок ТАНҲО аз базаи хӯрокҳо гирифта мешаванд; хӯроке, ки калория надорад,
 * дар меню истифода намешавад (админ бояд онро пур кунад).
 */
import { addDays, isoDow } from "./training/plan";

export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];
export const MEAL_LABEL: Record<Meal, string> = {
  breakfast: "Наҳорӣ", lunch: "Хӯроки нисфирӯзӣ", dinner: "Шом", snack: "Газак",
};
export const MEAL_ICON: Record<Meal, string> = { breakfast: "🌅", lunch: "☀️", dinner: "🌙", snack: "🍎" };
/** Тақсими калория: 25 / 35 / 25 / 15 % */
export const MEAL_SPLIT: Record<Meal, number> = { breakfast: 0.25, lunch: 0.35, dinner: 0.25, snack: 0.15 };

export const KCAL_FLOOR = 1500;
export const MIN_DEFICIT = 300;
export const MAX_DEFICIT = 1000;
export const KCAL_PER_KG_FAT = 7700;

/** Коэффисиенти фаъолият: то 3 рӯз тренировка — 1,375; 4 ва зиёд — 1,55 */
export function activityFactor(trainingDays: number): number {
  return trainingDays >= 4 ? 1.55 : 1.375;
}

/** BMR бо формулаи Mifflin-St Jeor барои мард */
export function bmrMale(weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
}

export type Targets = {
  bmr: number; tdee: number; deficit: number; kcal: number; floored: boolean; maintenance: boolean;
  protein: number; fat: number; carb: number;
  water: { min: number; max: number };
  meals: Record<Meal, number>;
};

export function dailyTargets(o: {
  weightKg: number; heightCm: number; age: number; trainingDays: number;
  weeklyPct: number; goalKg: number; maintenance?: boolean;
}): Targets {
  const bmr = bmrMale(o.weightKg, o.heightCm, o.age);
  const tdee = bmr * activityFactor(o.trainingDays);
  const maintenance = !!o.maintenance || o.weightKg <= o.goalKg;
  const wanted = (o.weightKg * o.weeklyPct / 100) * KCAL_PER_KG_FAT / 7;
  const deficit = maintenance ? 0 : Math.min(MAX_DEFICIT, Math.max(MIN_DEFICIT, wanted));
  const raw = tdee - deficit;
  const floored = raw < KCAL_FLOOR;
  // ба боло яклухт мекунем, то камбуд ҳеҷ гоҳ аз 1000 ккал нагузарад
  const kcal = Math.ceil(Math.max(KCAL_FLOOR, raw) / 10) * 10;
  const protein = Math.round(1.6 * o.goalKg);
  const fat = Math.round((kcal * 0.275) / 9);
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const meals = Object.fromEntries(MEALS.map((m) => [m, Math.round(kcal * MEAL_SPLIT[m] / 10) * 10])) as Record<Meal, number>;
  return {
    bmr: Math.round(bmr), tdee: Math.round(tdee), deficit: Math.round(tdee - kcal), kcal, floored, maintenance,
    protein, fat, carb,
    water: { min: Math.round(o.weightKg * 30 / 100) / 10, max: Math.round(o.weightKg * 35 / 100) / 10 },
    meals,
  };
}

// ---------------------------------------------------------------- меню

export type FoodRow = {
  id: number; slug: string; name_tj: string; category: string; meal_tags: Meal[];
  kcal_100: number | null; protein_100: number | null; fat_100: number | null; carb_100: number | null;
  portion_g: number; portion_label: string | null; variant: string | null; variant_group: string | null;
};

export type MenuItem = {
  food_id: number; slug: string; name: string; mult: number; grams: number; label: string;
  kcal: number; protein: number; fat: number; carb: number;
};
export type MenuMeal = { meal: Meal; target: number; items: MenuItem[]; kcal: number };
export type DayMenu = { date: string; meals: MenuMeal[]; kcal: number };

const hasKcal = (f: FoodRow) => f.kcal_100 != null;
const portionKcal = (f: FoodRow) => (Number(f.kcal_100) * f.portion_g) / 100;
const q = (x: number, lo = 0.5, hi = 2) => Math.min(hi, Math.max(lo, Math.round(x * 4) / 4));

/** FNV-1a — барои интихоби такроршаванда (ҳамон рӯз ҳамон меню) */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 2.25 → «2¼», 0.5 → «½» */
export function multText(mult: number): string {
  const whole = Math.floor(mult + 1e-9);
  const frac = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" }[Math.round((mult - whole) * 4) / 4 as 0 | 0.25 | 0.5 | 0.75] ?? "";
  return `${whole || ""}${frac}` || "0";
}

/**
 * Порсия бо як рақами фаҳмо: «1 коса» × 1¾ → «1¾ коса», «½ дона» × 1½ → «¾ дона»,
 * «5 дона» × 1¾ → «≈ 9 дона». Граммҳо ҳамеша дақиқанд.
 */
export function portionText(mult: number, label: string | null, grams: number): string {
  const g = `(${Math.round(grams)} г)`;
  if (!label) return `${Math.round(grams)} г`;
  if (mult === 1) return `${label} ${g}`;
  const m = /^(\d+(?:[.,]\d+)?|[½¼¾])(?:–(\d+))?\s+(\S.*)$/.exec(label);
  if (!m) return `${multText(mult)} × ${label} ${g}`;
  const num = (t: string) => ({ "½": 0.5, "¼": 0.25, "¾": 0.75 } as Record<string, number>)[t] ?? Number(t.replace(",", "."));
  // аз 3 боло — бутун (9 дона), камтар — бо чоряк (1¾ коса)
  const amount = (x: number) => {
    const r = x >= 3 ? Math.round(x) : Math.max(0.25, Math.round(x * 4) / 4);
    return { t: x >= 3 ? String(r) : multText(r), approx: Math.abs(r - x) > 1e-9 };
  };
  const a = amount(num(m[1]) * mult);
  const b = m[2] ? amount(num(m[2]) * mult) : null;
  const n = b && b.t !== a.t ? `${a.t}–${b.t}` : a.t;
  return `${a.approx || b?.approx ? "≈ " : ""}${n} ${m[3]} ${g}`;
}

export function makeItem(f: FoodRow, mult: number): MenuItem {
  const grams = f.portion_g * mult;
  const k = (v: number | null) => Math.round(((Number(v ?? 0)) * grams) / 100 * 10) / 10;
  return {
    food_id: f.id, slug: f.slug, name: f.name_tj, mult, grams: Math.round(grams),
    label: portionText(mult, f.portion_label, grams),
    kcal: Math.round((Number(f.kcal_100) * grams) / 100),
    protein: k(f.protein_100), fat: k(f.fat_100), carb: k(f.carb_100),
  };
}

/** Хӯрокҳое, ки ба меню медароянд: калория дорад, нусхаи «оддӣ»-и равғанин ба ҷои «камравған» нест. */
export function menuPool(foods: FoodRow[]): FoodRow[] {
  const lightGroups = new Set(foods.filter((f) => f.variant === "light" && hasKcal(f)).map((f) => f.variant_group));
  return foods.filter((f) =>
    hasKcal(f) && f.meal_tags.length > 0 &&
    !(f.variant === "normal" && lightGroups.has(f.variant_group)) &&
    !["fat", "sweet", "drink"].includes(f.category) &&
    // хӯроки хеле равғанин (масалан фатир) ба меню намеравад; чормағз танҳо барои газак
    (Number(f.fat_100 ?? 0) <= 15 || f.category === "nuts" || (f.category === "dairy" && f.meal_tags.includes("breakfast"))));
}

type Role = "bMain" | "bSide" | "main" | "protein" | "carb" | "veg" | "bread" | "snack";

export function rolesOf(f: FoodRow): Role[] {
  const r: Role[] = [];
  const t = (m: Meal) => f.meal_tags.includes(m);
  const isSalad = f.slug.startsWith("salad");
  if (t("breakfast")) {
    if (["dish", "egg", "grain"].includes(f.category) || (f.category === "dairy" && Number(f.protein_100) >= 8)) r.push("bMain");
    else if (f.category === "dairy" || f.category === "fruit") r.push("bSide");
  }
  if (f.category === "bread") r.push("bread");
  if (t("lunch") || t("dinner")) {
    if (isSalad) r.push("veg");
    else if (f.category === "dish" || f.category === "legume") r.push("main");
    else if (f.category === "meat" || f.category === "fish") r.push("protein");
    else if (f.category === "grain" || f.category === "vegetable") r.push("carb");
  }
  if (t("snack")) {
    if (f.category === "vegetable") r.push("veg");
    if (["fruit", "nuts", "dairy", "egg"].includes(f.category)) r.push("snack");
  }
  if (r.includes("snack") && f.category === "fruit" && !r.includes("bSide")) r.push("bSide");
  return r;
}

function forMeal(f: FoodRow, meal: Meal) {
  return meal === "snack" ? f.meal_tags.includes("snack") : f.meal_tags.includes(meal);
}

/**
 * Менюи ҳафта (душанбе–якшанбе). Як хӯрок дар як ҳафта зиёда аз 2 маротиба намеояд
 * (агар дар база хӯроки кофӣ набошад, камтар истифодашуда интихоб мешавад).
 */
export function buildWeekMenu(foods: FoodRow[], date: string, targets: Targets, seed: string): DayMenu[] {
  const pool = menuPool(foods);
  const by = (role: Role, meal?: Meal) => pool.filter((f) => rolesOf(f).includes(role) && (!meal || forMeal(f, meal)));
  const used = new Map<number, number>();
  const monday = addDays(date, 1 - isoDow(date));
  const days: DayMenu[] = [];

  for (let d = 0; d < 7; d++) {
    const day = addDays(monday, d);
    const today = new Set<number>();
    /** strict: хӯроки иловагӣ (нон, салат) — агар 2 бор истифода шуда бошад, ҳеҷ чиз намегузорем */
    const pick = (cands: FoodRow[], key: string, strict = false): FoodRow | null => {
      const free = cands.filter((f) => !today.has(f.id));
      const order = (f: FoodRow) => hash(`${seed}|${monday}|${key}|${f.slug}`);
      const ok = free.filter((f) => (used.get(f.id) ?? 0) < 2);
      if (!free.length || (strict && !ok.length)) return null;
      const list = (ok.length ? ok : free).slice().sort((a, b) =>
        ok.length ? order(a) - order(b) : (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0) || order(a) - order(b));
      const f = list[(hash(`${seed}|${day}|${key}`)) % Math.min(list.length, 3)];
      today.add(f.id);
      used.set(f.id, (used.get(f.id) ?? 0) + 1);
      return f;
    };

    const meals: MenuMeal[] = MEALS.map((meal) => {
      const target = targets.meals[meal];
      const items: MenuItem[] = [];
      if (meal === "breakfast") {
        const main = pick(by("bMain", meal), `${day}b`);
        const side = pick([...by("bread"), ...by("bSide")], `${day}bs`, true);
        const mainItem = main ? makeItem(main, q((target * 0.7) / portionKcal(main), 0.5, 2)) : null;
        if (mainItem) items.push(mainItem);
        if (side) items.push(makeItem(side, q((target - (mainItem?.kcal ?? 0)) / portionKcal(side), 0.5, 1.5)));
      } else if (meal === "snack") {
        const a = pick(by("snack"), `${day}s`);
        if (a) {
          const ia = makeItem(a, q(target / portionKcal(a), 0.5, 1.5));
          items.push(ia);
          if (ia.kcal < target * 0.75) {
            const b = pick(by("snack").filter((f) => f.category !== a.category), `${day}s2`);
            if (b) items.push(makeItem(b, q((target - ia.kcal) / portionKcal(b), 0.5, 1.5)));
          }
        }
      } else {
        const main = pick([...by("main", meal), ...by("protein", meal)], `${day}${meal}`);
        const veg = pick(by("veg"), `${day}${meal}v`, true);
        const vegItem = veg ? makeItem(veg, 1) : null;
        let rest = target - (vegItem?.kcal ?? 0);
        if (main && rolesOf(main).includes("protein")) {
          const carb = pick(by("carb", meal), `${day}${meal}c`);
          const pm = makeItem(main, q((rest * 0.5) / portionKcal(main), 0.5, 2));
          items.push(pm);
          if (carb) items.push(makeItem(carb, q((rest - pm.kcal) / portionKcal(carb), 0.5, 2)));
        } else if (main) {
          const doughy = /manti|sambusa|lagman|qurutob/.test(main.slug);
          const mainItem = makeItem(main, q(rest / portionKcal(main), 0.5, 2));
          rest -= mainItem.kcal;
          const bread = !doughy && rest > 60 ? pick(by("bread"), `${day}${meal}br`, true) : null;
          if (bread) {
            const bi = makeItem(bread, q(rest / portionKcal(bread), 0.25, 1));
            items.push(mainItem, bi);
          } else items.push(mainItem);
        }
        if (vegItem) items.push(vegItem);
      }
      return { meal, target, items, kcal: items.reduce((s, i) => s + i.kcal, 0) };
    });
    days.push({ date: day, meals, kcal: meals.reduce((s, m) => s + m.kcal, 0) });
  }
  return days;
}

/** Ивазкунандаҳо: ҳамон навъ хӯрок, калорияаш ±20 % */
export function alternatives(foods: FoodRow[], item: MenuItem, meal: Meal, max = 3): MenuItem[] {
  const pool = menuPool(foods);
  const self = pool.find((f) => f.id === item.food_id);
  if (!self) return [];
  const roles = rolesOf(self);
  return pool
    .filter((f) => f.id !== self.id && rolesOf(f).some((r) => roles.includes(r)) && (forMeal(f, meal) || roles.includes("bread")))
    .map((f) => makeItem(f, q(item.kcal / portionKcal(f), 0.25, 2.5)))
    .filter((a) => Math.abs(a.kcal - item.kcal) <= Math.max(25, item.kcal * 0.2))
    .sort((a, b) => Math.abs(a.kcal - item.kcal) - Math.abs(b.kcal - item.kcal))
    .slice(0, max);
}

// ---------------------------------------------------------------- сабти хӯрок

export const PORTION_MULT = { small: 0.5, medium: 1, large: 1.5 } as const;
export type PortionSize = keyof typeof PORTION_MULT | "custom";
export const PORTION_LABEL: Record<keyof typeof PORTION_MULT, string> = { small: "Кам (½)", medium: "Миёна (1)", large: "Зиёд (1½)" };

export function portionSizeOf(mult: number): PortionSize {
  return mult === 0.5 ? "small" : mult === 1 ? "medium" : mult === 1.5 ? "large" : "custom";
}

/** Маслиҳатҳои меҳрубон: зиёд ё хеле кам хӯрдан */
export function eatingAdvice(o: {
  eaten: number; target: number; byMeal: Record<Meal, number>; mealTargets: Record<Meal, number>;
  dinnerLogged: boolean; hour: number;
}): { tone: "info" | "warn" | "success"; title: string; text: string }[] {
  const out: { tone: "info" | "warn" | "success"; title: string; text: string }[] = [];
  const over = o.eaten - o.target;
  if (over > 50) {
    out.push({ tone: "info", title: `Имрӯз ${Math.round(over)} ккал аз норм зиёд шуд`,
      text: "Ҳеҷ гап не — як рӯз ҳамаро вайрон намекунад. Хӯроки навбатиро сабуктар кунед: салат, сабзавот, кефир ё мева. Пагоҳ аз нав аз рӯи меню." });
  } else {
    const next = (["breakfast", "lunch", "dinner"] as Meal[]).find((m) => o.byMeal[m] > o.mealTargets[m] * 1.25);
    if (next) out.push({ tone: "info", title: `${MEAL_LABEL[next]} аз норм калонтар шуд`,
      text: "Хӯроки навбатиро каме сабуктар кунед — он гоҳ норми рӯз нигоҳ дошта мешавад." });
  }
  if ((o.dinnerLogged || o.hour >= 21) && o.eaten > 0 && o.eaten < KCAL_FLOOR) {
    out.push({ tone: "warn", title: "Имрӯз хеле кам хӯрдед",
      text: `Шумо ${Math.round(o.eaten)} ккал хӯрдед — ин аз ҳадди ақали бехатар (${KCAL_FLOOR} ккал) кам аст. Хеле кам хӯрдан ба саломатӣ зарар дорад ва мушакҳоро суст мекунад. Газаки солим илова кунед (ҷурғот, чормағз, мева).` });
  }
  if (!out.length && o.eaten > 0 && o.dinnerLogged && Math.abs(over) <= 100) {
    out.push({ tone: "success", title: "Офарин! Имрӯз дар доираи норм хӯрдед", text: "Ҳамин тавр идома диҳед 💪" });
  }
  return out;
}

/**
 * Ҷустуҷӯи хӯрок: аввал номҳое, ки бо калимаи ҷустуҷӯ сар мешаванд («ош» → «Оши палав»),
 * баъд калимае дар ном, баъд ҳар ҷои ном, охир номи дигар (русӣ/англисӣ).
 */
export function searchFoods<T extends { name: string; alt?: string | null }>(foods: T[], query: string, limit = 8): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const rank = (f: T): number => {
    const n = f.name.toLowerCase();
    if (n.startsWith(q)) return 0;
    if (n.split(/[\s(,–-]+/).some((w) => w.startsWith(q))) return 1;
    if (n.includes(q)) return 2;
    return (f.alt ?? "").toLowerCase().includes(q) ? 3 : 9;
  };
  return foods
    .map((f, i) => ({ f, i, r: rank(f) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.f);
}
