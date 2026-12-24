import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import { dailyTargets } from "./energy";
import {
  MEALS, PRODUCE_MIN_G, SALT_MAX_G, SWAP_COUNT, WEEKLY_LIMIT, buildWeekMenu, countText, eatingAdvice, indexFoods, makeItem, menuPool, multText,
  searchFoods, swapOptions, timesInWeek, type FoodRow, type MenuPick,
} from "./nutrition";

const foods = foodsJson as unknown as FoodRow[];
const index = indexFoods(foods);
const base = { sex: "male" as const, weightKg: 105, heightCm: 178, age: 35, trainingDays: 3, goalKg: 85 };
const targets = dailyTargets(base);
const build = (o: Partial<Parameters<typeof buildWeekMenu>[0]> = {}) => buildWeekMenu({ foods, date: "2026-12-23", targets, seed: "client-a", ...o });

describe("базаи хӯрок", () => {
  it("камаш 45 хӯрок: 15 наҳорӣ, 15 нисфирӯзӣ, 15 шом (ва газакҳо)", () => {
    expect(MEALS.map((m) => menuPool(foods, m).length)).toEqual([15, 15, 15, 8]);
  });
  it("ҳар хӯрок: грамм, таркиб, қадамҳо, то 30 дақиқа, манбаъ санҷида", () => {
    for (const f of menuPool(foods)) {
      expect(f.verified, f.name_tj).toBe(true);
      expect(f.parts!.length, f.name_tj).toBeGreaterThanOrEqual(2);
      expect(f.steps!.length, f.name_tj).toBeGreaterThanOrEqual(2);
      expect(f.cook_minutes, f.name_tj).toBeLessThanOrEqual(30);
      expect(f.portion_g, f.name_tj).toBeGreaterThan(100);
      for (const x of [f.kcal_100, f.protein_100, f.fat_100, f.carb_100, f.sodium_mg_100]) expect(x, f.name_tj).not.toBeNull();
    }
  });
  it("рақами хӯрок = ҷамъи таркибаш (на рақами аз худ бофта)", () => {
    for (const f of menuPool(foods)) {
      const sum = f.parts!.reduce((s, p) => s + (Number(index.get(p.food_id)!.kcal_100) * Number(p.grams)) / 100, 0);
      expect(Math.abs(sum - (Number(f.kcal_100) * f.portion_g) / 100), f.name_tj).toBeLessThan(5);
    }
  });
  it("наҳорӣ, нисфирӯзӣ ва шом: сафеда, сабзавот ё мева, ва картошка/нон/ғалла/лӯбиёӣ", () => {
    for (const meal of ["breakfast", "lunch", "dinner"] as const) for (const f of menuPool(foods, meal)) {
      const item = makeItem(f, 1, index);
      expect(item.protein, f.name_tj).toBeGreaterThanOrEqual(15);
      expect(item.produce, f.name_tj).toBeGreaterThanOrEqual(80);
    }
  });
  it("маҳсулоти қимат ва ҳаром нест", () => {
    const names = foods.filter((f) => f.on_menu).flatMap((f) => [f.name_tj, ...f.parts!.map((p) => index.get(p.food_id)!.name_tj)]).join(" ").toLowerCase();
    expect(names).not.toMatch(/авокадо|лосос|киноа|чиа|хук|свинин|вино|пиво|арақ/);
  });
});

describe("менюи ҳафта", () => {
  const week = build();
  it("аз душанбе то якшанбе, 4 вақти хӯрок", () => {
    expect(week.map((d) => d.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    for (const d of week) expect(d.meals.map((m) => m.meal)).toEqual(MEALS);
  });
  it("як хӯрок дар ҳафта на зиёда аз 2 бор", () => {
    const ids = week.flatMap((d) => d.meals.map((m) => m.dish!.food_id));
    for (const id of ids) expect(timesInWeek(week, id)).toBeLessThanOrEqual(WEEKLY_LIMIT);
    expect(new Set(ids).size).toBeGreaterThanOrEqual(25);
  });
  // вазнҳои гуногун: хурд, миёна, хеле калон
  const PEOPLE = [
    base,
    { sex: "male" as const, weightKg: 95, heightCm: 176, age: 30, trainingDays: 3, goalKg: 80 },
    { sex: "male" as const, weightKg: 125, heightCm: 178, age: 45, trainingDays: 3, goalKg: 95 },
    { sex: "male" as const, weightKg: 75, heightCm: 175, age: 22, trainingDays: 4, goalKg: 68 },
    { sex: "male" as const, weightKg: 70, heightCm: 165, age: 60, trainingDays: 3, goalKg: 62 },
    { sex: "male" as const, weightKg: 160, heightCm: 185, age: 28, trainingDays: 5, goalKg: 110 },
    { sex: "male" as const, weightKg: 200, heightCm: 190, age: 25, trainingDays: 5, goalKg: 120 },
    { sex: "female" as const, weightKg: 80, heightCm: 165, age: 30, trainingDays: 3, goalKg: 65 },
    { sex: "female" as const, weightKg: 100, heightCm: 160, age: 45, trainingDays: 3, goalKg: 70 },
    { sex: "female" as const, weightKg: 62, heightCm: 158, age: 25, trainingDays: 4, goalKg: 54 },
    { sex: "female" as const, weightKg: 55, heightCm: 150, age: 65, trainingDays: 3, goalKg: 48 },
  ];
  it.each(PEOPLE)("$sex, $weightKg кг, $age сола: калория ±3%, намак то 5 г, сабзавоту мева аз 400 г, сафеда аз 1,2 г/кг", (p) => {
    const t = dailyTargets(p);
    for (const seed of ["a", "b", "c", "d"]) for (const d of build({ targets: t, seed })) {
      expect(Math.abs(d.kcal - t.kcal) / t.kcal, d.date).toBeLessThan(0.03);
      expect(d.salt, d.date).toBeLessThanOrEqual(SALT_MAX_G);
      expect(d.produce, d.date).toBeGreaterThanOrEqual(PRODUCE_MIN_G);
      expect(d.protein, d.date).toBeGreaterThanOrEqual(t.proteinMin);
    }
  });
  // Порсия бояд ба меъда ғунҷад: дар рӯз то 1,45 г барои ҳар ккал (шӯрбо обаш низ ҳисоб)
  it.each(PEOPLE)("$sex, $weightKg кг, $age сола: порсияҳо воқеӣ, на кило-кило", (p) => {
    const t = dailyTargets(p);
    for (const seed of ["a", "b", "c", "d"]) {
      const days = build({ targets: t, seed });
      for (const d of days) for (const m of d.meals) expect(m.grams / m.target, `${d.date} ${m.dish!.name}: ${m.grams} г`).toBeLessThan(1.75);
      const total = days.reduce((s, d) => s + d.meals.reduce((x, m) => x + m.grams, 0), 0) / days.length;
      expect(total / t.kcal, `${Math.round(total)} г дар рӯз`).toBeLessThan(1.3);
    }
  });
  it("ҳамон мизоҷ — ҳамон меню; мизоҷи дигар ё ҳафтаи дигар — менюи дигар", () => {
    expect(build({ date: "2026-12-25" })).toEqual(week);
    const names = (w: typeof week) => w.flatMap((d) => d.meals.map((m) => m.dish!.slug)).join();
    expect(names(build({ seed: "client-b" }))).not.toBe(names(week));
    expect(names(build({ date: "2026-12-30" }))).not.toBe(names(week));
  });
  it("вазн дар миёнаи ҳафта кам шуд: хӯрокҳо ҳамон, танҳо грамм каме камтар", () => {
    const now = dailyTargets({ ...base, weightKg: 103 });
    const next = build({ targets: now, basis: targets });
    expect(next.map((d) => d.meals.map((m) => m.dish!.slug))).toEqual(week.map((d) => d.meals.map((m) => m.dish!.slug)));
    expect(next[0].kcal).toBeLessThan(week[0].kcal);
  });
  it("дар базаи холӣ ё бе хӯроки санҷидашуда вайрон намешавад", () => {
    expect(build({ foods: [] })[0].meals[0].dish).toBeNull();
    expect(menuPool(foods.map((f) => ({ ...f, verified: false })))).toEqual([]);
  });
});

describe("интихоби мизоҷ ва пешниҳоди тренер", () => {
  const pick = (o: Partial<MenuPick>): MenuPick => ({ date: "2026-12-23", meal: "lunch", food_id: null, custom_name: null, custom_kcal: null, grams: null, set_by: "trainer", note: null, ...o });
  const lunch = (picks: MenuPick[]) => build({ picks })[2].meals[1];
  const dish = menuPool(foods, "lunch")[3];
  it("хӯроки интихобшуда ба ҷои худкор меояд", () => {
    expect(lunch([pick({ food_id: dish.id, set_by: "client" })])).toMatchObject({ source: "client", dish: { food_id: dish.id } });
    expect(lunch([pick({ food_id: dish.id, note: "Бо кабудӣ" })])).toMatchObject({ source: "trainer", note: "Бо кабудӣ" });
  });
  it("хӯроки худи тренер: ном, грамм ва ккал", () => {
    expect(lunch([pick({ custom_name: "Моҳии тандирӣ", custom_kcal: 520, grams: 480 })])).toMatchObject({ source: "trainer", kcal: 520, custom: { name: "Моҳии тандирӣ" } });
  });
  it("хӯроки вазнин ҳатто агар дар база бошад, нишон дода намешавад", () => {
    expect(lunch([pick({ custom_name: "Оши палав", custom_kcal: 400, grams: 480 })]).source).toBe("auto");
    expect(lunch([pick({ custom_name: "Моҳии тандирӣ", custom_kcal: 1500, grams: 480 })]).source).toBe("auto");
    const osh = foods.find((f) => f.slug.startsWith("osh"))!;
    expect(lunch([pick({ food_id: osh.id })]).source).toBe("auto");
  });
});

describe("«Иваз кардан»", () => {
  const week = build();
  it("ба ҷои хӯроки худи тренер ҳам 3 хӯрок, фарқ то 10%", () => {
    for (const kcal of [420, 560, 700]) {
      const w = build({ picks: [{ date: "2026-12-23", meal: "dinner", food_id: null, custom_name: "Моҳӣ бо сабзавот", custom_kcal: kcal, grams: 520, set_by: "trainer", note: null }] });
      const list = swapOptions({ foods, week: w, date: "2026-12-23", meal: "dinner", targets, seed: "client-a" });
      expect(list, String(kcal)).toHaveLength(SWAP_COUNT);
      for (const o of list) expect(Math.abs(o.total - kcal) / kcal, `${o.name} ${o.total}`).toBeLessThanOrEqual(0.1);
    }
  });
  it("3 хӯроки дигар, фарқи калория то 10%", () => {
    for (const d of week) for (const m of d.meals) {
      const list = swapOptions({ foods, week, date: d.date, meal: m.meal, targets, seed: "client-a" });
      expect(list, `${d.date} ${m.meal}`).toHaveLength(SWAP_COUNT);
      for (const o of list) {
        expect(o.food_id).not.toBe(m.dish!.food_id);
        expect(Math.abs(o.total - m.kcal) / m.kcal).toBeLessThanOrEqual(0.1);
        expect(o.total / o.totalGrams).toBeLessThanOrEqual(1.5);
      }
    }
  });
  it("хӯроке, ки аллакай 2 бор ҳаст, пешниҳод намешавад", () => {
    const [d1, d2, d3] = week;
    const twice = menuPool(foods, "lunch")[0];
    const picks: MenuPick[] = [d1, d2].map((d) => ({ date: d.date, meal: "lunch", food_id: twice.id, custom_name: null, custom_kcal: null, grams: null, set_by: "client", note: null }));
    const w = build({ picks });
    const list = swapOptions({ foods, week: w, date: d3.date, meal: "lunch", targets, seed: "client-a", max: Infinity });
    expect(list.map((x) => x.food_id)).not.toContain(twice.id);
  });
});

describe("матни миқдор", () => {
  it("каср бо аломат", () => {
    expect([0.25, 0.5, 1, 1.25, 1.5, 2.25, 2.5].map(multText)).toEqual(["¼", "½", "1", "1¼", "1½", "2¼", "2½"]);
  });
  it("ченаки хона", () => {
    expect(countText(1, "1 дона")).toBe("1 дона");
    expect(countText(1.3, "1 дона")).toBe("≈ 1¼ дона");
    expect(countText(1.5, "2 дона")).toBe("3 дона");
    expect(countText(0.1, "1 қошуқ")).toBe("≈ ¼ қошуқ");
    expect(countText(1, null)).toBeNull();
  });
});

describe("маслиҳат баъди хӯрдан: бе танбеҳ, гуруснагӣ ва машқи «ҷазо»", () => {
  it("зиёд хӯрд", () => {
    const [a] = eatingAdvice({ sex: "male", eaten: 2900, target: 2240, dinnerLogged: true, hour: 21 });
    expect(a.tone).toBe("info");
    expect(a.title).toBe("Имрӯз 660 ккал аз норм зиёд шуд");
    expect(a.text).toMatch(/муқаррарӣ/);
    expect(a.text).toMatch(/гурусна намонед/);
    expect(a.text).not.toMatch(/сабуктар|камтар хӯред|ҷазо|боз машқ кунед/);
  });
  it("хеле кам хӯрд — огоҳӣ", () => {
    expect(eatingAdvice({ sex: "male", eaten: 900, target: 1710, dinnerLogged: true, hour: 21 })[0].tone).toBe("warn");
    // 1300 ккал: барои мард кам, барои зан не
    expect(eatingAdvice({ sex: "male", eaten: 1300, target: 1710, dinnerLogged: true, hour: 21 })[0].text).toContain("Барои мард аз 1500 ккал");
    expect(eatingAdvice({ sex: "female", eaten: 1300, target: 1350, dinnerLogged: true, hour: 21 })[0].tone).toBe("success");
  });
  it("субҳ кам хӯрдан огоҳӣ намедиҳад", () => {
    expect(eatingAdvice({ sex: "male", eaten: 400, target: 1710, dinnerLogged: false, hour: 10 })).toEqual([]);
  });
});

describe("ҷустуҷӯи хӯрок", () => {
  const list = [
    { name: "Мош (хушк)", alt: "Mung beans / Маш" }, { name: "Картошка (хом)", alt: "Potato" },
    { name: "Оши палав (оддӣ)", alt: "Plov / Плов" }, { name: "Шӯрбо", alt: "Soup" }, { name: "Тухми мурғ", alt: "Egg" },
  ];
  it("номе, ки бо калима сар мешавад, аввал", () => {
    expect(searchFoods(list, "ош").map((f) => f.name)).toEqual(["Оши палав (оддӣ)", "Мош (хушк)", "Картошка (хом)"]);
    expect(searchFoods(list, "плов").map((f) => f.name)).toEqual(["Оши палав (оддӣ)"]);
    expect(searchFoods(list, "мурғ")[0].name).toBe("Тухми мурғ");
    expect(searchFoods(list, "  ")).toEqual([]);
  });
});
