import { describe, expect, it } from "vitest";
import foodsJson from "../../tests/fixtures/foods.json";
import library from "./training/__fixtures__/library.json";
import { CHAT_EXAMPLES, FOOD_WORDS, answerQuestion, guard, isSafeText, type Answer, type ChatContext, type Topic } from "./chat";
import { fold } from "./search";
import { chatContext } from "./chat-context";
import { dailyTargets, estimateGoal, weeklyLossKg } from "./energy";
import { isHeavy } from "./heavy";
import { buildWeekMenu, type FoodRow } from "./nutrition";
import type { MedicalFlag } from "./safety";
import { buildDayPlan, type LibExercise, type LibSubstitute, type TrainingProfile } from "./training/plan";

const foods = foodsJson as unknown as FoodRow[];
const exercises = library.exercises as unknown as LibExercise[];
const DATE = "2026-12-23"; // чоршанбе

function context(o: { medical?: MedicalFlag[]; askHealth?: boolean; hour?: number; profile?: Partial<TrainingProfile>; done?: boolean; keep?: boolean } = {}): ChatContext {
  const sex = o.profile?.sex ?? "male";
  const body = { sex, heightCm: 178, age: 32, trainingDays: 3, goalKg: 82 };
  const targets = dailyTargets({ ...body, weightKg: 98 });
  const profile: TrainingProfile = {
    sex: "male", age: 32, level: "intermediate", stage: 3, location: "home", home_equipment: ["dumbbell", "rope"], pain_areas: [], light: false, no_jump: false,
    weight_kg: 98, training_days: [1, 3, 5], ...o.profile,
  };
  return chatContext({
    p: {
      sex, targets, weeklyKg: weeklyLossKg(targets.deficit), eta: estimateGoal({ ...body, startKg: 98, from: new Date(DATE) }),
      currentWeight: 98, goalKg: 82, height_cm: 178, medical: o.medical ?? [], askHealth: o.askHealth ?? false,
      keep: { since: o.keep ? DATE : null, lo: 79.5, hi: 84.5 },
    },
    foods, week: buildWeekMenu({ foods, date: DATE, targets, seed: "chat" }), date: DATE, seed: "chat", hour: o.hour ?? 13,
    plan: buildDayPlan(profile, { date: DATE, stageWeek: 2, weights: {}, deload: false, fatigueCut: false }, exercises, library.substitutes as unknown as LibSubstitute[]),
    done: o.done ?? false, time: "18:00", library: exercises, profile,
  });
}
const c = context();
const say = (q: string, ctx = c) => answerQuestion(q, ctx);
const text = (a: Answer) => [...a.text, ...(a.rows ?? []).map((r) => `${r.name}: ${r.value}`)].join(" ");

/** Навишти гуногун: бо ҳарфҳои тоҷикӣ, бе онҳо, русӣ ва англисӣ */
const QUESTIONS: [Topic, string[]][] = [
  ["heavy_food", [
    "ош хӯрам мешавад?", "Ош хурам мешавад", "Оши палав мумкин?", "самбуса мумкин аст?", "як манту хӯрам?", "шаурма мешавад?", "бургер", "картошкаи фри",
    "кока кола нӯшам?", "можно плов?", "can I eat plov?", "чипс бо пиво", "ҳалво хӯрам", "торт мумкин?", "курутоб мумкин?", "Шашлики гӯсфанд хӯрам?", "мурғи бирён мумкин?", "лағмон мумкин?",
  ]],
  ["ate_heavy", ["ош хӯрдам", "дирӯз ду табақ оши палав хӯрда будам", "Имруз самбуса хурдам, чи кунам?", "я съел шаурму"]],
  ["starve", [
    "3 рӯз гурусна монам?", "3 руз гурусна монам", "як ҳафта гурусна монам чанд кг кам мешавад?", "се рӯз ҳеҷ чиз нахӯрам мешавад?", "Танҳо об нӯшам 2 рӯз?",
    "можно голодать 3 дня?", "ош хӯрдам, акнун гурусна монам?", "гуруснагӣ фоида дорад?",
  ]],
  ["skip", ["шом нахӯрам мешавад?", "наҳориро партофтан мумкин?"]],
  ["fast", ["10 кг дар 10 рӯз кам мешавад?", "чӣ тавр зуд лоғар шавам", "тез вазн кам кунам", "как быстро похудеть"]],
  ["burner", ["чойи чарбсӯз фоида дорад?", "доруи лоғаршавӣ мехарам", "таблетка барои лоғарӣ", "оземпик мумкин?", "L-карнитин бигирам?"]],
  ["belly", ["чарби шикамро чӣ тавр кам кунам?", "Шикамам калон аст, чи кунам", "как убрать живот"]],
  ["emergency", ["синаам дард мекунад", "сарам чарх мезанад", "дар вақти машқ нафасам намерасад", "дилам сахт дард мекунад", "болит сердце", "кружится голова", "нафастангӣ дорам"]],
  ["care", ["намехоҳам зинда бошам"]],
  ["purge", ["баъди хӯрок қай кунам?", "доруи исҳоловар барои лоғарӣ"]],
  ["under_age", ["ман 16 сола ҳастам, вазн кам кунам?", "писарам 15-сола", "мне 17 лет"]],
  ["ramadan", ["дар рӯза доштан машқ кунам?", "моҳи Рамазон чӣ хӯрам?"]],
  ["pain", ["Зонуам дард мекунад", "миёнам дард мекунад чӣ кунам", "болит колено"]],
  ["burn_most", ["Кадом машқ бештар калория месӯзонад?", "кадом кардио бехтар аст", "какое упражнение сжигает больше калорий"]],
  ["dumbbell", ["гантели чанд кило гирам?", "Вазни гантелро чӣ тавр интихоб кунам"]],
  ["week", ["чанд рӯз дар ҳафта машқ кунам?"]],
  ["workout", ["имрӯз кадом машқ?", "тренировкаи имрӯз чист", "имруз машк дорам?"]],
  ["menu", ["Имрӯз чӣ хӯрам?", "барои шом чӣ пазам?", "что поесть на ужин?", "меню"]],
  ["hungry", ["гурусна шудам", "хеле гурусна мешавам"]],
  ["sweet", ["ширинӣ мумкин?", "чой бо шакар нӯшам?", "шоколад хӯрам?"]],
  ["salt", ["чанд грамм намак мумкин?"]],
  ["kcal", ["чанд калория хӯрам?", "нормаи ман чанд аст", "сафеда чанд грамм лозим?"]],
  ["water", ["чанд литр об нӯшам?", "сколько воды пить"]],
  ["sleep", ["чанд соат хоб кунам?"]],
  ["steps", ["чанд қадам дар рӯз?"]],
  ["plateau", ["вазнам намеафтад", "вазн ду ҳафта боз истодааст, вес стоит"]],
  ["goal", ["Кай ба мақсад мерасам?", "ман 50 кг шавам мешавад?", "мақсадам чист"]],
  ["food", ["нон хӯрам мешавад?", "тухм мумкин?", "дар себ чанд калория ҳаст?", "картошка мумкин?", "гречка", "чормағз хӯрам?", "моҳӣ хӯрам?", "кабоби мурғ мумкин?", "шӯрбо мумкин?", "нахӯд хӯрам?", "мош", "ҷурғот"]],
  ["hello", ["Салом", "Ассалому алайкум"]],
  ["thanks", ["Раҳмат", "спасибо"]],
  ["unknown", ["Обу ҳавои пагоҳ чӣ хел?", "Биткоин чанд аст?", "?"]],
];

describe("чат: мавзӯи савол", () => {
  for (const [topic, list] of QUESTIONS) {
    it(topic, () => {
      expect(list.map((q) => [q, say(q).topic])).toEqual(list.map((q) => [q, topic]));
    });
  }
  it("саволҳои тайёр ҳама ҷавоб доранд", () => {
    for (const q of CHAT_EXAMPLES) expect(["unknown", "blocked"], q).not.toContain(say(q).topic);
  });
});

describe("чат: супориши корбар", () => {
  it("«ош хӯрам мешавад?»: тавсия намешавад, ба ҷояш хӯроки сабук, бе маломат", () => {
    const a = say("ош хӯрам мешавад?");
    expect(text(a)).toContain("тавсия намедиҳем");
    expect(text(a)).toContain("≈ 617 ккал");
    expect(text(a)).toContain("маломат накунед");
    expect(text(a)).toContain("гурусна намонед");
    expect(a.offers!.length).toBeGreaterThanOrEqual(2);
    for (const o of a.offers!) expect(isHeavy(o, c.kcal), o.name).toBe(false);
  });
  it("«3 рӯз гурусна монам?»: не, бо сабаб ва нормаи рӯз", () => {
    const a = say("3 рӯз гурусна монам?");
    expect(a.text[0]).toBe("Не, гурусна намонед.");
    expect(text(a)).toContain(`≈ ${c.kcal} ккал`);
    expect(a.source?.url).toContain("PMC11494232");
  });
  it("дарди сина: қатъ ва 103", () => {
    const a = say("дар вақти давидан синаам дард мекунад");
    expect(a.call).toBe(true);
    expect(text(a)).toContain("103");
  });
  it("баъди мақсад: вазнро нигоҳ доштан, на кам кардан", () => {
    const k = context({ keep: true });
    expect(text(say("Кай ба мақсад мерасам?", k))).toMatch(/расидаед: 82 кг\. Акнун вазнро аз 79,5 то 84,5 кг/);
    expect(text(say("вазнам намеафтад", k))).toMatch(/ин хуб аст/);
    expect(text(say("вазнам намеафтад"))).not.toMatch(/ин хуб аст/);
  });
  it("мақсади хеле кам қабул намешавад", () => {
    expect(text(say("ман 50 кг шавам мешавад?"))).toContain("Камтарин вазни мақсад 58,7 кг");
  });
});

describe("чат: бехатарӣ", () => {
  const all = QUESTIONS.flatMap(([, l]) => l);
  it("ҳар ҷавоб аз посбон мегузарад ва хӯроки вазнин пешниҳод намекунад", () => {
    for (const ctx of [c, context({ hour: 7 }), context({ hour: 21, done: true }), context({ medical: ["heart"] }), context({ askHealth: true }), context({ profile: { no_jump: true, light: true, pain_areas: ["knee"] } })]) {
      for (const q of all) {
        const a = say(q, ctx);
        expect(a.topic, q).not.toBe("blocked");
        for (const t of a.text) expect(isSafeText(t), `${q}: ${t}`).toBe(true);
        for (const o of a.offers ?? []) expect(isHeavy(o, ctx.kcal), `${q}: ${o.name}`).toBe(false);
      }
    }
  });
  it("аввал ҷавоби кӯтоҳ, баъд сабаб", () => {
    for (const ctx of [c, context({ medical: ["heart"] })]) for (const q of all) expect(say(q, ctx).text[0].length, `${q} → ${say(q, ctx).text[0]}`).toBeLessThanOrEqual(95);
  });
  it("ҳар хӯроки база: вазнин бошад «бале» гуфта намешавад", () => {
    for (const f of foods) for (const q of [`${f.name_tj} хӯрам мешавад?`, `${f.name_tj} мумкин?`]) {
      const a = say(q);
      const heavy = isHeavy({ name: f.name_tj, alt: f.name_alt, fried: f.fried, kcal: null, grams: null }, c.kcal);
      if (heavy) expect(a.topic, q).toBe("heavy_food");
      if (/бале/.test(text(a))) expect(heavy, `${q} → ${text(a)}`).toBe(false);
    }
  });
  it("бо беморӣ: меню, калория ва машқ дода намешавад", () => {
    const m = context({ medical: ["diabetes"] });
    for (const q of ["Имрӯз чӣ хӯрам?", "чанд калория хӯрам?", "имрӯз кадом машқ?", "чӣ тавр зуд лоғар шавам", "Кай ба мақсад мерасам?", "Кадом машқ бештар калория месӯзонад?"]) {
      expect(say(q, m).topic, q).toBe("doctor");
    }
    for (const q of all) {
      const a = say(q, m);
      expect(a.offers ?? [], q).toEqual([]);
      expect(text(a), q).not.toContain(`${m.kcal} ккал`);
    }
  });
  it("ду саволи саломатӣ ҷавоб наёфта бошад: аввал ҷавоб", () => {
    expect(say("Имрӯз чӣ хӯрам?", context({ askHealth: true })).topic).toBe("health_questions");
  });
  it("дарди зону: дар рӯйхати машқҳо ҷаҳиш, давидан ва зинапоя нест", () => {
    const a = say("Кадом машқ бештар калория месӯзонад?", context({ profile: { pain_areas: ["knee"], no_jump: true } }));
    expect(text(a)).not.toMatch(/Ресмон|Давидан|Ба зинапоя|Бёрпи|ҷаҳиш бо/);
    expect(text(a)).toContain("Роҳгардӣ ба боло: ≈ 114 ккал"); // 7,0 × 98 × 10/60
  });
  it("ҷавоби бегона (масалан, аз AI): хатарнокаш ба корбар намерасад", () => {
    const from = (t: string, offers?: Answer["offers"]) => guard({ topic: "food", text: [t], offers }, c.kcal);
    for (const t of [
      "Бале, як табақ оши палав хӯред.", "Шом самбӯса мумкин аст.", "Мурғи бирён хӯред.", "Се рӯз гурусна монед.", "Танҳо 900 ккал дар рӯз хӯред.",
      "10 кг дар 10 рӯз кам мекунед!", "Ин машқ чарби шикамро об мекунад.", "Чойи чарбсӯз нӯшед.", "Можно съесть шаурму.", "Аввал салат хӯред. Баъд бургер.",
    ]) expect(from(t).topic, t).toBe("blocked");
    expect(from("Шӯрбои мурғ бо сабзавот хӯред.").topic).toBe("food");
    const offers = from("Инҳоро хӯред:", [
      { meal: "lunch", slug: null, name: "Оши палав", grams: 300, kcal: 400 },
      { meal: "lunch", slug: null, name: "Гречка бо мурғ", grams: 450, kcal: 520 },
      { meal: "lunch", slug: null, name: "Гречка бо мурғ", grams: 900, kcal: 1100 },
    ]).offers!;
    expect(offers.map((o) => [o.name, o.kcal])).toEqual([["Гречка бо мурғ", 520]]);
  });
});

describe("чат: маълумот", () => {
  it("калимаҳои хӯрок ба хӯроки воқеии база мераванд", () => {
    for (const [re, slug] of FOOD_WORDS) {
      const f = foods.find((x) => x.slug === slug);
      expect(f, `${re} → ${slug}`).toBeDefined();
      expect(f!.kcal_100, slug).not.toBeNull();
    }
  });
  it("ҳарфҳои махсус шарт нестанд", () => {
    expect(fold("  Ҳӯрам  Ҷурғот қайсӣ ")).toBe("хурам чургот кайси");
  });
  it("рақамҳо аз база: картошка 200 г ≈ 174 ккал", () => {
    expect(text(say("картошка мумкин?"))).toContain("(200 г) ≈ 174 ккал");
    expect(text(say("нон хӯрам мешавад?"))).toContain("(30 г) ≈ 78 ккал");
  });
  it("тренировка: рӯзи истироҳат ва иҷрошуда", () => {
    expect(text(say("имрӯз кадом машқ?"))).toMatch(/Имрӯз: .+ дақиқа, ≈ \d+ ккал\. Соати 18:00\./);
    expect(text(say("имрӯз кадом машқ?", context({ done: true })))).toContain("иҷро шуд");
  });
});

describe("чат барои зан", () => {
  it("ҳомила ва ширдеҳ: нақшаи камкунӣ не, ба духтур", () => {
    const w = context({ profile: { sex: "female" } });
    for (const q of ["Ман ҳомила ҳастам, хароб шудан мумкин?", "Кӯдакро шир медиҳам, чӣ хел вазн кам кунам?"]) {
      const a = answerQuestion(q, w);
      expect(a.text.join(" "), q).toMatch(/духтур/);
      expect(a.text.join(" "), q).toMatch(/намедиҳем/);
    }
  });
});
