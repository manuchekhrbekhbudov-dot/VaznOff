import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import { dailyTargets } from "./energy";
import { heavyReasons, heavyText, isBannedName, isFriedName, isHeavy } from "./heavy";
import { buildWeekMenu, foodHeavyReasons, indexFoods, mondayOf, swapOptions, timesInWeek, MEALS, SWAP_TOLERANCE, WEEKLY_LIMIT, type FoodRow, type MenuPick } from "./nutrition";
import { weightForBmi } from "./health";
import { addDays } from "./training/plan";

const foods = foodsJson as unknown as FoodRow[];
const index = indexFoods(foods);
const menu = foods.filter((f) => f.on_menu);
/** хӯроки сабуки андозааш хуб: танҳо ном санҷида мешавад */
const light = (name: string) => ({ name, kcal: 100, grams: 200 });

describe("isHeavy(): рӯйхати манъ", () => {
  // рӯйхати супориш, айнан
  const LIST = ["оши палав", "самбӯса", "манту", "чебурек", "шаурма", "бургер", "картошкаи фри", "фатир", "қурутоб бо фатир",
    "шашлики чарб", "думба", "ҳасиб", "колбаса", "майонез", "қаймоқ", "ҳалво", "торт", "чипс", "нӯшокии ширин"];
  it.each(LIST)("«%s» манъ аст", (name) => {
    expect(heavyReasons(light(name), 2000)).toContain("banned");
    expect(heavyReasons(light(name.toUpperCase()), 2000)).toContain("banned");
  });
  it("номҳои дигар, русӣ, англисӣ ва ҳарфҳои бе нуқта", () => {
    for (const n of ["Ош", "ошро", "Оши софӣ", "плов", "Pilaf", "самбуса", "самса", "манты", "чизбургер", "Гамбургер", "шаверма", "донер",
      "шашлык", "Қаймоқи хонагӣ", "Каймок", "сметана", "халва", "сосиска", "кока-кола", "Пепси", "лимонад", "French fries", "курутоб", "пирожное"]) {
      expect(isBannedName(n), n).toBe(true);
    }
  });
  it("агар дар таркиб бошад ҳам", () => {
    expect(isHeavy({ ...light("Салати карам"), ingredients: ["Карам", "Майонез"] }, 2000)).toBe(true);
    expect(isHeavy({ ...light("Шӯрбо"), ingredients: ["Думба", "Картошка"] }, 2000)).toBe(true);
  });
  it("хӯрокҳои сабук бо номи монанд манъ нестанд", () => {
    for (const n of ["Оши бурида", "Мошова", "Мош бо гӯшт", "Гӯшти гов бо картошка", "Картошкаи судак", "Кабоби мурғ", "Шашлики моҳӣ", "Шашлики гови бечарб",
      "Салат бе майонез", "Чакка бе қаймоқ", "Салат без сметаны", "Тухми судак, бирён накунед", "Чойи кабуд", "Творог бо себ"]) {
      expect(isBannedName(n), n).toBe(false);
      expect(isFriedName(n), n).toBe(false);
    }
  });
});

describe("isHeavy(): бирён, зичӣ ва андоза", () => {
  it("дар равған бирён", () => {
    expect(heavyReasons(light("Моҳии бирён"), 2000)).toEqual(["fried"]);
    expect(heavyReasons(light("Картошка жареная"), 2000)).toEqual(["fried"]);
    expect(heavyReasons({ ...light("Мурғ"), fried: true }, 2000)).toEqual(["fried"]);
  });
  it("аз 1,5 ккал дар 1 грамм зиёд", () => {
    expect(heavyReasons({ name: "Нон бо панир", kcal: 301, grams: 200 }, 2000)).toEqual(["dense"]);
    expect(heavyReasons({ name: "Нон бо панир", kcal: 300, grams: 200 }, 2000)).toEqual([]);
  });
  it("аз 40% калорияи рӯз зиёд", () => {
    expect(heavyReasons({ name: "Шӯрбо", kcal: 801, grams: 900 }, 2000)).toEqual(["big"]);
    expect(heavyReasons({ name: "Шӯрбо", kcal: 800, grams: 900 }, 2000)).toEqual([]);
  });
  it("матни сабаб барои тренер", () => {
    expect(heavyText(heavyReasons({ name: "Оши палав", kcal: 900, grams: 400 }, 1800)))
      .toBe("дар рӯйхати хӯрокҳои вазнин аст, аз 1,5 ккал дар 1 грамм зиёд аст, аз 40% калорияи рӯз зиёд аст");
  });
});

describe("ҳамаи хӯрокҳои сайт", () => {
  it("хӯрокҳои меню: 0 вазнин дар порсияи худ", () => {
    expect(menu).toHaveLength(100);
    const heavy = menu.filter((f) => foodHeavyReasons(f, (Number(f.kcal_100) * f.portion_g) / 100, f.portion_g, 2000, index).length);
    expect(heavy.map((f) => f.name_tj)).toEqual([]);
  });
  it("хӯрокҳои анъанавии вазнин дар база мемонанд (барои сабт), вале ба меню намедароянд", () => {
    for (const f of foods.filter((x) => isBannedName(x.name_tj) || x.fried)) expect(f.on_menu, f.name_tj).toBe(false);
    expect(foods.some((f) => f.name_tj.startsWith("Оши палав"))).toBe(true);
  });
});

/** Генератори тасодуфии такроршаванда (mulberry32): тест ҳар дафъа якхела аст */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("1000 менюи тасодуфӣ", () => {
  it("0 хӯроки вазнин: 1000 ҳафта, 28 000 хӯрок, ҳар вазн, қад, синну сол ва интихоб", () => {
    const rnd = random(20261222);
    const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
    const bad: string[] = [];
    let meals = 0, swaps = 0;
    for (let i = 0; i < 1000; i++) {
      const heightCm = int(150, 200), minGoal = Math.ceil(weightForBmi(18.5, heightCm)), goalKg = int(minGoal, minGoal + 45);
      const targets = dailyTargets({
        sex: i % 2 ? "female" : "male", weightKg: goalKg + int(-2, 90), heightCm, age: int(18, 80), trainingDays: int(1, 7), goalKg,
        trainerPct: rnd() < 0.3 ? int(5, 15) / 10 : null, bonus: rnd() < 0.2 ? int(100, 500) : 0,
      });
      const date = addDays("2026-01-01", int(0, 700)), seed = `client-${i}`;
      // интихоби тасодуфӣ: мизоҷ ё тренер ҳар хӯроки базаро (вазнинро ҳам) фиристоданӣ мешавад
      const picks: MenuPick[] = Array.from({ length: int(0, 4) }, () => {
        const f = foods[int(0, foods.length - 1)];
        const custom = rnd() < 0.3;
        return {
          date: addDays(mondayOf(date), int(0, 6)), meal: MEALS[int(0, 3)], food_id: custom ? null : f.id,
          custom_name: custom ? ["Оши палав", "Моҳии тандирӣ", "Салат", "Самбӯса"][int(0, 3)] : null, custom_kcal: custom ? int(50, 1500) : null,
          grams: custom || rnd() < 0.5 ? int(50, 900) : null, set_by: rnd() < 0.5 ? "trainer" : "client", note: null,
        };
      });
      const week = buildWeekMenu({ foods, date, targets, seed, picks });
      for (const d of week) for (const m of d.meals) {
        meals++;
        const f = m.dish ? index.get(m.dish.food_id)! : null;
        const reasons = heavyReasons({
          name: m.custom?.name ?? f?.name_tj ?? "", alt: f?.name_alt, fried: f?.fried, kcal: m.kcal, grams: m.grams,
          ingredients: [...(m.dish?.ingredients ?? []), ...m.sides].map((x) => x.name),
        }, targets.kcal);
        if (reasons.length || (!m.dish && !m.custom)) bad.push(`${date} ${m.meal} ${m.custom?.name ?? f?.name_tj}: ${reasons.join(",")}`);
        if (m.source === "auto" && m.dish && timesInWeek(week, m.dish.food_id) > WEEKLY_LIMIT + picks.length) bad.push(`такрор: ${f?.name_tj}`);
      }
      if (i % 10 === 0) {
        const day = week[int(0, 6)], meal = MEALS[int(0, 3)], now = day.meals.find((m) => m.meal === meal)!;
        for (const s of swapOptions({ foods, week, date: day.date, meal, targets, seed })) {
          swaps++;
          if (Math.abs(s.total - now.kcal) > now.kcal * SWAP_TOLERANCE + 1e-9) bad.push(`иваз аз 10% зиёд: ${s.name}`);
          if (foodHeavyReasons(index.get(s.food_id)!, s.total, s.totalGrams, targets.kcal, index).length) bad.push(`иваз вазнин: ${s.name}`);
        }
      }
    }
    expect(bad).toEqual([]);
    expect(meals).toBe(28000);
    expect(swaps).toBeGreaterThan(250);
  }, 120_000);
});
