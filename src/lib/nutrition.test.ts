import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import {
  searchFoods,
  KCAL_FLOOR, activityFactor, multText, portionText, alternatives, bmrMale, buildWeekMenu, dailyTargets, eatingAdvice, menuPool, type FoodRow,
} from "./nutrition";

const foods = foodsJson as unknown as FoodRow[];
const base = { weightKg: 105, heightCm: 178, age: 35, trainingDays: 3, weeklyPct: 1, goalKg: 85 };

describe("калорияи рӯзона (қисми 11)", () => {
  it("BMR бо Mifflin-St Jeor барои мард", () => {
    expect(bmrMale(80, 180, 30)).toBe(10 * 80 + 6.25 * 180 - 5 * 30 + 5);
  });
  it("коэффисиенти фаъолият: 3 рӯз 1,375; 4–5 рӯз 1,55", () => {
    expect(activityFactor(3)).toBe(1.375);
    expect(activityFactor(4)).toBe(1.55);
    expect(activityFactor(5)).toBe(1.55);
  });
  it("камбуд на зиёда аз 1000 ккал", () => {
    const t = dailyTargets(base);
    expect(t.tdee - t.kcal).toBeLessThanOrEqual(1000);
    expect(t.tdee - t.kcal).toBeGreaterThanOrEqual(990);
  });
  it("камбуд на камтар аз 300 ккал", () => {
    const t = dailyTargets({ ...base, weightKg: 70, goalKg: 68, weeklyPct: 0.5, heightCm: 175 });
    expect(t.tdee - t.kcal).toBeGreaterThanOrEqual(290);
  });
  it("ҳеҷ гоҳ аз 1500 ккал кам нест", () => {
    const t = dailyTargets({ weightKg: 60, heightCm: 160, age: 70, trainingDays: 1, weeklyPct: 1.5, goalKg: 55 });
    expect(t.kcal).toBe(KCAL_FLOOR);
    expect(t.floored).toBe(true);
  });
  it("сафеда 1,6 г × вазни мақсад, чарб ≈ 27,5 %, тақсими 25/35/25/15", () => {
    const t = dailyTargets(base);
    expect(t.protein).toBe(136);
    expect(Math.abs(t.fat * 9 / t.kcal - 0.275)).toBeLessThan(0.01);
    expect(t.meals.lunch).toBeGreaterThan(t.meals.breakfast);
    expect(t.meals.breakfast + t.meals.lunch + t.meals.dinner + t.meals.snack).toBeGreaterThanOrEqual(t.kcal - 20);
  });
  it("об 30–35 мл барои ҳар кг", () => {
    const t = dailyTargets(base);
    expect(t.water).toEqual({ min: 3.2, max: 3.7 });
  });
  it("ба мақсад расид — камбуд нест", () => {
    const t = dailyTargets({ ...base, weightKg: 84 });
    expect(t.maintenance).toBe(true);
    expect(t.kcal).toBeGreaterThanOrEqual(t.tdee);
  });
});

describe("менюи ҳафта", () => {
  const t = dailyTargets(base);
  const week = buildWeekMenu(foods, "2026-12-23", t, "client-a");
  it("аз душанбе то якшанбе, 4 вақти хӯрок", () => {
    expect(week.map((d) => d.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    for (const d of week) expect(d.meals.map((m) => m.meal)).toEqual(["breakfast", "lunch", "dinner", "snack"]);
  });
  it("як хӯрок дар ҳафта зиёда аз 2 бор нест", () => {
    const cnt = new Map<string, number>();
    for (const d of week) for (const m of d.meals) for (const i of m.items) cnt.set(i.slug, (cnt.get(i.slug) ?? 0) + 1);
    expect([...cnt.entries()].filter(([, c]) => c > 2)).toEqual([]);
  });
  it("хӯроки бе калория ва нусхаи равғанин ба меню намеояд", () => {
    const slugs = new Set(week.flatMap((d) => d.meals.flatMap((m) => m.items.map((i) => i.slug))));
    for (const s of slugs) expect(s).not.toMatch(/_normal$|qurut|fatir|butter|_oil$|^sugar$/);
    expect(menuPool(foods).every((f) => f.kcal_100 != null)).toBe(true);
  });
  it("калорияи рӯз ба норм наздик (±15 %)", () => {
    for (const d of week) expect(Math.abs(d.kcal - t.kcal) / t.kcal).toBeLessThan(0.15);
  });
  it("ҳамон мизоҷ — ҳамон меню; мизоҷи дигар — менюи дигар", () => {
    expect(buildWeekMenu(foods, "2026-12-25", t, "client-a")).toEqual(week);
    expect(JSON.stringify(buildWeekMenu(foods, "2026-12-25", t, "client-b"))).not.toEqual(JSON.stringify(week));
  });
  it("иваз: ҳамон калория (±20 %)", () => {
    const item = week[0].meals[1].items[0];
    const alts = alternatives(foods, item, "lunch");
    expect(alts.length).toBeGreaterThan(0);
    for (const a of alts) {
      expect(a.food_id).not.toBe(item.food_id);
      expect(Math.abs(a.kcal - item.kcal)).toBeLessThanOrEqual(Math.max(25, item.kcal * 0.2));
    }
  });
});

describe("матни порсия", () => {
  it("каср бо аломат", () => {
    expect(["0.25", "0.5", "1", "1.25", "1.5", "2.25", "2.5"].map((x) => multText(Number(x)))).toEqual(["¼", "½", "1", "1¼", "1½", "2¼", "2½"]);
    expect(portionText(1, "1 коса", 250)).toBe("1 коса (250 г)");
    expect(portionText(2.25, "1 сих", 338)).toBe("2¼ сих (338 г)");
    // бе зарб: мизоҷ як рақамро мебинад
    expect(portionText(1.5, "½ дона", 225)).toBe("¾ дона (225 г)");
    expect(portionText(1.75, "1 косаи хурд", 263)).toBe("1¾ косаи хурд (263 г)");
    expect(portionText(2, "1 банкаи хурд", 200)).toBe("2 банкаи хурд (200 г)");
    expect(portionText(1.75, "5 дона", 438)).toBe("≈ 9 дона (438 г)");
    expect(portionText(1.5, "4–5 дона", 300)).toBe("≈ 6–8 дона (300 г)");
    expect(portionText(1.5, "4–5 дона", 300)).not.toContain("×");
    expect(portionText(0.5, "3 тухм", 75)).toBe("1½ тухм (75 г)");
    expect(portionText(1.5, null, 150)).toBe("150 г");
  });
});

describe("маслиҳатҳо", () => {
  const meals = { breakfast: 430, lunch: 600, dinner: 430, snack: 250 };
  const by = (b: number, l: number, d: number, s: number) => ({ breakfast: b, lunch: l, dinner: d, snack: s });
  it("зиёд хӯрд — бе таъна, хӯроки навбатиро сабуктар", () => {
    const a = eatingAdvice({ eaten: 2100, target: 1710, byMeal: by(500, 900, 500, 200), mealTargets: meals, dinnerLogged: true, hour: 21 });
    expect(a[0].title).toMatch(/зиёд/);
    expect(a[0].text).toMatch(/сабуктар/);
  });
  it("хеле кам хӯрд — огоҳии саломатӣ", () => {
    const a = eatingAdvice({ eaten: 900, target: 1710, byMeal: by(300, 400, 200, 0), mealTargets: meals, dinnerLogged: true, hour: 21 });
    expect(a.some((x) => x.tone === "warn" && /саломатӣ/.test(x.text))).toBe(true);
  });
  it("субҳ кам хӯрдан огоҳӣ намедиҳад", () => {
    expect(eatingAdvice({ eaten: 400, target: 1710, byMeal: by(400, 0, 0, 0), mealTargets: meals, dinnerLogged: false, hour: 10 })).toEqual([]);
  });
});

describe("ҷустуҷӯи хӯрок", () => {
  const foods = [
    { name: "Мош (хушк)", alt: "Mung beans / Маш" }, { name: "Картошка (хом)", alt: "Potato" },
    { name: "Оши палав (оддӣ)", alt: "Plov / Плов" }, { name: "Шӯрбо", alt: "Soup" }, { name: "Тухми мурғ", alt: "Egg" },
  ];
  it("номе, ки бо калима сар мешавад, аввал", () => {
    expect(searchFoods(foods, "ош").map((f) => f.name)).toEqual(["Оши палав (оддӣ)", "Мош (хушк)", "Картошка (хом)"]);
    expect(searchFoods(foods, "плов").map((f) => f.name)).toEqual(["Оши палав (оддӣ)"]);
    expect(searchFoods(foods, "мурғ")[0].name).toBe("Тухми мурғ");
    expect(searchFoods(foods, "  ")).toEqual([]);
  });
});
