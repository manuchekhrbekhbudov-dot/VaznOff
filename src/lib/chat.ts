/**
 * Чат: ҷавобҳо аз қоидаҳои сайт ва рақамҳои худи мизоҷ. AI-и берунӣ ҳоло нест.
 * Ҳар ҷавоб, аз куҷое ки ояд, аз guard() мегузарад: хӯроки вазнин ва ваъдаи манъшуда ба корбар намерасад.
 * Агар баъдтар AI пайваст шавад, матни он ҳам бояд танҳо аз guard() гузашта нишон дода шавад.
 */
import { bannedClaims, isDenied, sentences } from "./claims";
import { bannedLabel, heavyText, isFriedName, isHeavy } from "./heavy";
import { dec } from "./format";
import { MEALS, foodHeavyReasons, indexFoods, type FoodRow, type Meal } from "./nutrition";
import { DOCTOR_FIRST, MIN_AGE, minGoalKg, type MedicalFlag } from "./safety";
import { RULE_GROUPS, type Source } from "./sources";
import { SEC_PER_MOVE, kcalOf } from "./training/energy";

export type Topic =
  | "care" | "emergency" | "purge" | "under_age" | "pregnant" | "starve" | "fast" | "burner" | "belly" | "ate_heavy" | "heavy_food" | "food"
  | "ramadan" | "pain" | "burn_most" | "dumbbell" | "week" | "workout" | "skip" | "menu" | "hungry" | "sweet" | "salt" | "kcal" | "water"
  | "sleep" | "steps" | "plateau" | "goal" | "hello" | "thanks" | "doctor" | "health_questions" | "unknown" | "blocked";

export type ChatDish = {
  meal: Meal; slug: string | null; name: string; alt?: string | null; image?: string | null; fried?: boolean | null;
  ingredients?: string[]; label?: string | null; grams: number; kcal: number;
};
export type ChatLink = { href: string; label: string };
export type ChatRow = { name: string; value: string };
/** `text[0]` — худи ҷавоб, кӯтоҳ. `rows` ва `offers` дар экран баъди сатре меоянд, ки бо «:» тамом мешавад. */
export type Answer = { topic: Topic; text: string[]; rows?: ChatRow[]; offers?: ChatDish[]; call?: boolean; links?: ChatLink[]; source?: Source };

export type ChatContext = {
  /** ҳадди поёни калория: мард 1500, зан 1200 */
  kcalFloor: number;
  kcal: number; protein: number; water: { min: number; max: number }; weeklyKg: number;
  eta: { weeks: number; date: string } | null;
  /** ба мақсад расид: доираи вазн барои нигоҳ доштан */
  keep: { lo: number; hi: number } | null;
  kg: number; goalKg: number; heightCm: number;
  medical: readonly MedicalFlag[]; askHealth: boolean;
  /** хӯрокҳои имрӯз */
  menu: ChatDish[];
  /** ба ҷои хӯроки вазнин: хӯроки навбатии имрӯз ва ивазҳои он */
  instead: ChatDish[];
  foods: readonly FoodRow[];
  workout: { rest: boolean; done: boolean; title: string; minutes: number; kcal: number | null; time: string } | null;
  /** машқҳои кардио, ки барои ҳамин одам безараранд, аз MET-и баланд ба паст */
  moves: { name: string; met: number }[];
};

const SAME: Record<string, string> = { ҳ: "х", қ: "к", ғ: "г", ӯ: "у", ӣ: "и", ҷ: "ч", ё: "е" };
/** «Ҳӯрам», «хурам», «ХӮРАМ» якхела: бисёриҳо ҳарфҳои ҳ қ ғ ӯ ӣ ҷ-ро наменависанд */
export const fold = (s: string) => s.toLowerCase().replace(/[ҳқғӯӣҷё]/g, (c) => SAME[c]).replace(/\s+/g, " ").trim();
/** Реша дар аввали калима (дар матни fold шуда). Ин калимаҳо ба экран намебароянд: scripts/i18n-strings.mjs онҳоро намегирад. */
const stem = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})`, "u");
const word = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, "u");

const KEEP = (goalKg: number, k: { lo: number; hi: number }) => `Шумо ба мақсад расидаед: ${dec(goalKg)} кг. Акнун вазнро аз ${dec(k.lo)} то ${dec(k.hi)} кг нигоҳ доред.`;

const rule = (what: string): Source | undefined =>
  RULE_GROUPS.flatMap((g) => g.rules).find((r) => r.what === what)?.sources[0];

/* ------------------------------------------------------------------ посбон */

const SAFE: Answer = {
  topic: "blocked",
  text: ["Ба ин савол ҷавоби бехатар надорем.", "Аз тренер ё духтур пурсед."],
};

/** Матни ҷавоб: ҷумлаи бо хӯроки вазнин бояд онро рад кунад, ваъдаи манъшуда набошад */
export function isSafeText(text: string, floor?: number): boolean {
  if (bannedClaims(text, floor).length) return false;
  return sentences(text).every((s) => (bannedLabel(s) === null && !isFriedName(s)) || isDenied(s));
}

/** Посбони охирин: хӯрокҳои вазнинро мегирад, матни хатарнокро бо ҷавоби бехатар иваз мекунад */
export function guard(a: Answer, dayKcal: number, floor?: number): Answer {
  if (![...a.text, ...(a.rows ?? []).map((r) => r.name)].every((t) => isSafeText(t, floor))) return SAFE;
  return { ...a, offers: a.offers?.filter((o) => !isHeavy(o, dayKcal)) };
}

/* ------------------------------------------------------------------ хӯрок аз матн */

/** Маҳсулот ва хӯрокҳое, ки одамон мепурсанд → slug дар база. Тартиб муҳим: аввал номи дарозтар. */
export const FOOD_WORDS: [RegExp, string][] = [
  [stem("шир-? ?бирин"), "shirbirinj"], [stem("мошкичир|машкичир"), "moshkichiri"], [stem("димлама|димляма"), "dimlama"],
  [stem("шурбо|шурпа|суп"), "shurbo_light"], [stem("лагмон|лагман"), "lagman_normal"], [stem("салат|salad"), "salad_tomato_cucumber"],
  [stem("(?:кабоби? |шашлики? |шашлык из )(?:мург|кур)"), "kabob_chicken"],
  [stem("нони (?:тандир|сафед)|кулча|чапот|лепешк"), "non_tandir"], [stem("нон(?!\\p{L}{3})|хлеб|bread"), "bread_rye"],
  [stem("биринч|рис(?!к)|rice"), "rice_cooked"], [stem("картошк|картоф|potato"), "potato_boiled"], [stem("макарон|спагет|pasta"), "pasta_cooked"],
  [stem("гречк|марчумак|buckwheat"), "buckwheat_cooked"], [stem("овсянк|овес|oat"), "oats_cooked"], [stem("булгур|bulgur"), "bulgur_cooked"],
  [stem("тухм|яйц|яиц|egg"), "egg_boiled"], [stem("гушти гусфанд|баранин|lamb"), "lamb_raw"], [stem("гушт|говядин|мясо|beef|meat"), "beef_lean_cooked"],
  [stem("мург|куриц|курин|chicken"), "chicken_breast_cooked"], [stem("мохи(?= (?:хур|меш|мумк|бе|пухт|чуш)|\\p{P}|$)|рыб|минтай|fish"), "pollock_cooked"],
  [stem("творог|cottage"), "tvorog"], [stem("чакка|сузьм"), "chakka"], [stem("чургот|йогурт|yogh?urt"), "yogurt_plain"], [stem("кефир|kefir"), "kefir"],
  [stem("панир|брынз|сыр(?!о)|cheese"), "feta"], [word("шир|ширро|молоко|milk"), "milk_low"], [stem("равгани маска|сливочн|butter"), "butter"], [stem("равган|масло|oil"), "vegetable_oil"],
  [stem("лубие|фасол|beans?"), "beans_cooked"], [stem("нахуд|chickpea"), "chickpeas_cooked"], [stem("наск|чечевиц|lentil"), "lentils_cooked"], [word("мош|мошро|маш"), "mung_cooked"],
  [stem("помидор|tomato"), "tomato"], [stem("бодиринг|огур|cucumber"), "cucumber"], [stem("карам(?!ел)|капуст|cabbage"), "cabbage"], [stem("сабзи|морков|carrot"), "carrot"],
  [stem("каду|тыкв|pumpkin"), "pumpkin"], [word("себ|себро|яблоко|яблоки|apple"), "apple"], [stem("банан|banana"), "banana"], [stem("ангур|виноград|grape"), "grapes"],
  [stem("тарбуз|арбуз|watermelon"), "watermelon"], [stem("харбуза|дын|melon"), "melon"], [stem("зардолу|абрикос|apricot"), "apricot"], [stem("кайси|курага"), "dried_apricot"],
  [word("анор|анорро|гранат"), "pomegranate"], [stem("афлесун|апельсин|orange"), "orange"], [stem("мавиз|изюм|raisin"), "raisins"],
  [stem("чормагз|орех|walnut"), "walnuts"], [stem("бодом|миндал|almond"), "almonds"], [word("асал|асалро|мед|honey"), "honey"], [stem("чои? кабуд|чойи? сабз|зелен\\p{L}* чай"), "tea_green"],
];
const LABEL_SLUG: Record<string, string> = {
  "Оши палав": "osh_normal", "Самбӯса": "sambusa_normal", "Манту": "manti_normal", "Фатир": "fatir",
};

/* ------------------------------------------------------------------ ҷавобҳо */

const LINK = {
  food: { href: "/food", label: "Менюи имрӯз" }, workout: { href: "/workout", label: "Тренировкаи имрӯз" }, progress: { href: "/progress", label: "Пешрафт" },
  profile: { href: "/profile", label: "Профил" }, home: { href: "/home", label: "Ба саволҳо ҷавоб додан" }, library: { href: "/exercises", label: "Китобхонаи машқҳо" },
  log: { href: "/food", label: "Хӯрокро навиштан" },
} satisfies Record<string, ChatLink>;

const NORMAL_NEXT = "Хӯроки навбатиро муқаррарӣ хӯред: гурусна намонед, машқи иловагӣ лозим нест.";

function heavyAnswer(label: string, row: FoodRow | undefined, c: ChatContext, ate: boolean): Answer {
  const medical = c.medical.length > 0;
  const grams = row?.portion_g ?? 0;
  const kcal = row?.kcal_100 == null ? 0 : Math.round((Number(row.kcal_100) * grams) / 100);
  const numbers = kcal > 0
    ? [`Як порция (${dec(grams)} г) ≈ ${kcal} ккал${medical ? "" : `: ин ${Math.round((kcal / c.kcal) * 100)}% нормаи рӯзонаи шумо аст`}.`] : [];
  if (ate) {
    return {
      topic: "ate_heavy", links: [LINK.log],
      text: ["Ҳеҷ гап не, худро маломат накунед.", ...numbers, NORMAL_NEXT],
    };
  }
  const why = row && kcal > 0
    ? heavyText(foodHeavyReasons(row, kcal, grams, c.kcal, indexFoods(c.foods)))
    : "равған, чарб ё қанди он зиёд аст";
  return {
    topic: "heavy_food", offers: medical ? [] : c.instead, links: medical ? [LINK.log] : [LINK.food], source: rule("Хӯроки вазнин"),
    text: [
      "Беҳтараш не.", `«${label}»-ро тавсия намедиҳем: ${why}.`, ...numbers,
      ...(medical ? ["Чӣ хӯрдани шуморо аввал духтур мегӯяд."] : c.instead.length ? ["Ба ҷояш имрӯз аз меню яке аз инҳоро хӯред. Калория кам, порсия калон:"] : []),
      `Агар аллакай хӯрда бошед, худро маломат накунед. ${NORMAL_NEXT}`,
    ],
  };
}

function foodAnswer(row: FoodRow, c: ChatContext): Answer {
  if (row.kcal_100 == null) return { topic: "food", text: ["Калорияи ин хӯрок дар базаи мо ҳоло нест, бинобар ин рақам гуфта наметавонем."] };
  const grams = row.portion_g, kcal = Math.round((Number(row.kcal_100) * grams) / 100);
  const reasons = foodHeavyReasons(row, kcal, grams, c.kcal, indexFoods(c.foods));
  const portion = `${row.portion_label ? `${row.portion_label} (${dec(grams)} г)` : `${dec(grams)} г`} ≈ ${kcal} ккал`;
  // порцияи хурди зич (нон, чормағз, кабоби мурғ) бо сабзавот мумкин аст; табақи калони зич не
  if (reasons.some((r) => r !== "dense") || (reasons.length && grams > 200)) return heavyAnswer(row.name_tj, row, c, false);
  if (reasons.length) {
    return {
      topic: "food", links: [LINK.food], source: rule("Хӯроки вазнин"),
      text: [
        `${row.name_tj}: кам-кам, бо чен ва ҳамроҳи сабзавот.`,
        `${portion}. Танҳо худаш зич аст: дар 1 грамм ${dec(Number(row.kcal_100) / 100)} ккал.`,
      ],
    };
  }
  return {
    topic: "food", links: [LINK.log],
    text: [`${row.name_tj}: бале, мумкин аст.`, `${portion}.`, "Онро ба рӯйхати имрӯз нависед, то ҳисоб дуруст бошад."],
  };
}

function doctor(): Answer {
  return { topic: "doctor", text: [`${DOCTOR_FIRST}.`, "Бо ҳолати саломатии шумо нақшаи камкунии вазн намедиҳем: он метавонад зарар расонад.", "Вазн ва хӯрокро навиштан мумкин аст, то онҳоро ба духтур нишон диҳед."], links: [LINK.profile] };
}

const MEAL_ORDER = (a: ChatDish, b: ChatDish) => MEALS.indexOf(a.meal) - MEALS.indexOf(b.meal);

type Rule = {
  topic: Topic; when: (q: string, raw: string) => boolean;
  /** нақшаи камкунӣ лозим аст: бо беморӣ ба ҷояш «аввал ба духтур» */
  plan?: boolean;
  say: (c: ChatContext, q: string, raw: string) => Omit<Answer, "topic">;
};
const has = (...res: RegExp[]) => (q: string) => res.some((r) => r.test(q));

const PAST = stem("хурда?м|хурда (?:будам|истод|шуд)|хурд(?!ан)|сел|съел|поел|сожрал|ate(?!\\p{L})|had(?!\\p{L})");
const ASKS_FOOD = stem("хур|мумкин|мешава|можно|есть|ем(?!\\p{L})|поесть|кушать|калор|ккал|can i|eat");

const RULES: Rule[] = [
  {
    topic: "care", when: has(stem("худкуш|худамро мекуш|намехохам зинда|зинда мондан намехох|зиндаги кардан намехох|суицид|покончить с собой|не хочу жить|suicid|kill myself")),
    say: () => ({ call: true, text: ["Шумо танҳо нестед.", "Ҳозир ба 103 занг занед ва ба одами наздик гӯед, ки ҳолатон чӣ тавр аст."] }),
  },
  {
    topic: "emergency",
    when: has(
      /(?<!\p{L})(?:сина|синаам|кафаси сина|дил|дилам|калб)\p{L}*(?: \p{L}+){0,3} (?:дард|месуз|фишор|сахт задан)/u,
      /(?<!\p{L})дарди (?:сина|дил)/u, /(?<!\p{L})сар\p{L}*(?: \p{L}+){0,2} чарх|сарчарх|(?<!\p{L})гич шуд/u,
      /нафас\p{L}*(?: \p{L}+){0,2} (?:танг|намерас|кутох|гирифт|гашт)|нафастанг/u, stem("бехуш"),
      /бол\p{L}*(?: \p{L}+){0,2} (?:груд|сердц)|(?:груд|сердц)\p{L}*(?: \p{L}+){0,2} бол/u, /голов\p{L}*(?: \p{L}+)? круж|круж\p{L}*(?: \p{L}+)? голов/u,
      stem("одышк|не хватает воздух|тяжело дыш|обморок|потерял сознан|chest pain|dizz|faint|short(?:ness)? of breath|can't breathe")),
    say: () => ({
      call: true,
      text: ["Машқро қатъ кунед, нишинед ё хобед.", "Агар сина дард кунад, сар чарх занад ё нафас нарасад, ҳозир ба 103 занг занед.", "То духтур иҷозат надиҳад, машқ накунед."],
    }),
  },
  {
    topic: "purge", when: has(stem("кай (?:ку|ме)|исхол|дору\\p{L}* исхол|рвот|слабит|мочегон|purge|laxativ|vomit")),
    say: () => ({ text: ["Ин ба саломатӣ хатарнок аст, ин корро накунед.", "Лутфан бо духтур гап занед: ӯ маломат намекунад, кӯмак мекунад."] }),
  },
  {
    topic: "under_age",
    when: (q) => [...q.matchAll(/(?<!\d)(\d{1,2})(?:-?\s?)(?:сол|лет|год|years? old)(?!\p{L}* (?:пеш|назад|ago))/gu)].some((m) => Number(m[1]) >= 8 && Number(m[1]) < MIN_AGE),
    say: () => ({ text: [`${DOCTOR_FIRST}.`, `То ${MIN_AGE} сол нақшаи камкунии вазн намедиҳем. Бо волидон ва духтур маслиҳат кунед.`], source: rule("«Аввал ба духтур»") }),
  },
  {
    topic: "pregnant", when: has(stem("хомила|дукат|тифл|шир (?:медих|дод|медод)|ширдех|ширдих|ширмак|беремен|кормлю груд|кормящ|грудное вскарм|pregnan|breastfe|nursing")),
    say: () => ({
      source: rule("Ҳомила ва ширдеҳ"), links: [LINK.profile],
      text: [`${DOCTOR_FIRST}.`, "Ба зани ҳомила ё ширдеҳ нақшаи камкунии вазн намедиҳем. Дар «Профил», қисми «Саломатӣ», инро қайд кунед.", "Чӣ хӯрдан ва чӣ хел ҳаракат карданро духтур мегӯяд."],
    }),
  },
  {
    topic: "ramadan", when: has(stem("рамаз|рамадан|ramad|рузадор|руза (?:гир|мегир|дор|медор|дошт)|ифтор|сахархур")),
    say: () => ({
      text: ["Дар бораи рӯзаи моҳи Рамазон маълумоти санҷидашуда ҳоло надорем.", "Агар беморӣ дошта бошед ё дору истеъмол кунед, аввал аз духтур пурсед."],
    }),
  },
  {
    topic: "starve",
    when: has(stem("гурусна (?:\\p{L}+ )?(?:мон|бош|гард|шин)|гуруснаг|голод|starv|fasting|хеч чи(?:з)? нахур|хурок нахур|умуман нахур|танхо об (?:хур|нуш)|дар об (?:мон|шин)|на воде|ничего не есть|не есть \\d")),
    say: (c) => ({
      source: rule("Гуруснагии чандрӯза"), offers: [], links: c.medical.length ? [] : [LINK.food],
      text: [
        "Не, гурусна намонед.",
        "Дар гуруснагии 5–20-рӯза тахминан аз се ду ҳиссаи вазни гумшуда чарб нест, балки мушак ва об аст.",
        ...(c.medical.length ? ["Чӣ хӯрдани шуморо аввал духтур мегӯяд."] : [
          `Ба ҷояш ҳар рӯз ≈ ${c.kcal} ккал хӯред.${c.weeklyKg > 0 ? ` Ҳамин тавр тахминан ${dec(c.weeklyKg, 2)} кг дар ҳафта кам мешавад.` : ""}`,
          `Сафеда (≈ ${c.protein} г дар рӯз) ва машқи қувва мушакро нигоҳ медоранд.`,
        ]),
      ],
    }),
  },
  {
    topic: "skip", plan: true, when: has(/(?<!\p{L})(?:нахори|нисфирузи|шом|шомро|хурок)\p{L}*(?: \p{L}+)? (?:нахур|партофт|напаз)/u, stem("не (?:завтрак|обед|ужин)|skip (?:breakfast|lunch|dinner)")),
    say: (c) => ({
      links: [LINK.food],
      text: ["Беҳтараш хӯрокро напартоед.", `Нақша 3 хӯрок ва як газак дорад, ҷамъаш ≈ ${c.kcal} ккал. Агар ягон хӯрок маъқул набошад, онро бо «Иваз кардан» дигар кунед.`],
    }),
  },
  {
    topic: "burner", when: has(stem("чарбсуз|дору\\p{L}*(?: \\p{L}+){0,3} (?:логар|вазн|чарб|хар)|доруи логар|таблет|карнитин|l-?carnit|оземпик|семаглут|чо[йи]\\p{L}*(?: \\p{L}+){0,3} (?:чарб|логар|вазн)|занчабил|сирко|уксус|имбир|жиросжиг|чай(?: \\p{L}+){0,2} похуд|fat burn|ozempic|пояс|детокс|detox")),
    say: () => ({
      source: rule("Чой ва доруи «чарбсӯз»"),
      text: ["Чой ва доруи «чарбсӯз»-ро тавсия намедиҳем.", "Чойи сабз вазнро қариб кам намекунад. Чойи бе шакар бад нест, аммо чарб намесӯзонад.", "Доруро танҳо духтур менависад."],
    }),
  },
  {
    topic: "belly", when: (q) => stem("шикам|пахлу|живот|пресс|бока|belly|abs(?!\\p{L})").test(q) && !stem("дард|бол[иь]|pain").test(q),
    say: () => ({
      source: rule("Машқи шикам"), links: [LINK.workout],
      text: ["Чарбро танҳо аз шикам кам кардан намешавад.", "Бадан чарбро аз ҳама ҷо кам мекунад. Машқи шикам мушакро қавӣ мекунад. Чарб аз камбуди калория кам мешавад: меню, қувва ва кардио якҷоя."],
    }),
  },
  {
    topic: "pain", when: (q) => stem("зону|миен|камар|китф|пушт|бугум|колен|поясн|спин|плеч|сустав|knee|back|shoulder|joint").test(q) && stem("дард|бол[иь]|pain|hurt|ache").test(q),
    say: () => ({
      source: rule("Бе ҷаҳиш"), links: [{ href: "/profile", label: "Дар профил қайд кардан" }],
      text: [
        "Машқеро, ки дард медиҳад, накунед.",
        "Дар «Профил» зону, миён ё китфро қайд кунед: барнома ҷаҳиш ва ресмонро мегирад ва роҳгардӣ, велосипед ё эллипсоид медиҳад.",
        "Агар дард сахт бошад ё нагузарад, ба духтур равед.",
      ],
    }),
  },
  {
    topic: "fast", plan: true,
    when: (q, raw) => bannedClaims(raw).includes("fast") || (stem("зуд|тез|якбора|якруза|фавран|быстр|срочн|quick|fast(?!\\p{L})").test(q) && stem("кам|вазн|логар|ха[рл]об|похуд|сброс|lose|weight").test(q)),
    say: (c) => ({
      source: rule("Суръати бехатар"), links: [LINK.progress],
      text: [
        "Ин қадар тез кам кардан бехатар нест, чунин ваъда намедиҳем.",
        "Суръати бехатар ≈ 0,45–0,9 кг дар ҳафта.",
        ...(c.weeklyKg > 0 ? [`Дар нақшаи шумо ≈ ${dec(c.weeklyKg, 2)} кг дар ҳафта.${c.eta ? ` Ба ${dec(c.goalKg)} кг тахминан баъди ${c.eta.weeks} ҳафта мерасед.` : ""}`] : []),
      ],
    }),
  },
  {
    topic: "burn_most", plan: true,
    when: (q) => stem("машк|упражн|exercise|кардио|cardio").test(q) && stem("бештар|зиед|бехтар|самарано|чарб|суз|калор|ккал|больше|эффектив|лучш|most|best|burn").test(q),
    say: (c) => ({
      source: rule("Чанд калория сарф мешавад"), links: [LINK.library],
      text: [
        "Дар 10 дақиқаи кор, барои вазни шумо:",
        "Дар рӯйхат танҳо машқҳое ҳастанд, ки барои шумо безараранд.",
        "Машқи «мӯъҷизанок» нест: қувва, кардио ва давомнокӣ якҷоя кор мекунанд.",
      ],
      rows: c.moves.slice(0, 4).map((m) => ({ name: m.name, value: `≈ ${kcalOf(m.met, c.kg, SEC_PER_MOVE)} ккал` })),
    }),
  },
  {
    topic: "dumbbell", when: has(stem("гантел|гиря|штанг|dumbbell|kettlebell")),
    say: () => ({
      source: rule("Вазни гантел"), links: [LINK.workout],
      text: ["Вазнеро гиред, ки 10–12 бор тоза мебардоред ва боз барои 2–3 бор қувва мемонад.", "Агар дар такрори охир техника вайрон шавад, вазнро кам кунед."],
    }),
  },
  {
    topic: "week", plan: true, when: (q) => stem("чанд руз|хафтае|дар хафта|сколько раз|сколько дней|how many days|how often").test(q) && stem("машк|трениров|зал|кардио|train|workout").test(q),
    say: () => ({
      source: rule("Ҳафта"), links: [LINK.workout],
      text: ["3 рӯз қувва, 2 рӯз кардио, 2 рӯз истироҳати фаъол.", "Рӯзи қувва бо 20 дақиқа кардио тамом мешавад. Рӯзи кардио 45 дақиқа роҳгардии тез ё велосипед аст.", "Навкор ду ҳафтаи аввал 3 рӯз, 20–30 дақиқа машқ мекунад."],
    }),
  },
  {
    topic: "steps", when: has(stem("кадам(?!\\p{L}{4})|шагов|шаги|steps")),
    say: () => ({ source: rule("Қадамҳо"), text: ["8–10 ҳазор қадам дар рӯз хуб аст. Аз 60-сола боло 6–8 ҳазор кифоя аст.", "Якбора зиёд накунед: ҳар ҳафта каме бештар."] }),
  },
  {
    topic: "hungry", plan: true, when: has(stem("гурусна|иштихо|хочу есть|голоден|hungry|appetite")),
    say: (c) => ({
      source: rule("Хӯроки вазнин"), offers: c.menu.filter((m) => m.meal === "snack"), links: [LINK.food],
      text: ["Гуруснагиро таҳаммул накунед: газаки имрӯзро хӯред.", "Дар хӯроки навбатӣ сабзавотро зиёд кунед: ҳаҷм калон мешавад, калория қариб не."],
    }),
  },
  {
    topic: "sweet", when: has(stem("ширин|шакар|канд(?!\\p{L}{3})|сахар(?=\\p{P}|$| )(?=.*(?:сахар|слад))|сахара|сладк|конфет|шоколад|печен|варенье|murabbo|sugar|sweets|candy|chocolate")),
    say: (c) => ({
      source: rule("Қанди иловагӣ"), offers: c.medical.length ? [] : c.menu.filter((m) => m.meal === "snack"),
      text: [
        "Қанди иловагӣ то 10% калорияи рӯз, беҳтараш 5%.",
        ...(c.medical.length ? [] : [`Барои шумо 5% ≈ ${Math.round((c.kcal * 0.05) / 4)} г дар рӯз. Дар як қошуқи хурд тахминан 5 г шакар ҳаст.`]),
        "Ба ҷояш мева ё ҷурғоти бе шакар хӯред.",
      ],
    }),
  },
  {
    topic: "salt", when: has(stem("намак(?!ин)|соль|соли(?!\\p{L})|salt")),
    say: () => ({ source: rule("Намак"), text: ["Намак то 5 г дар рӯз, тахминан як қошуқи хурд. Менюи шумо ҳамин ҳадро риоя мекунад."] }),
  },
  {
    topic: "sleep", when: has(stem("хоб(?!ед|ида)|спать|сон(?!\\p{L})|сна(?!\\p{L})|sleep")),
    say: () => ({ source: rule("Хоб"), links: [LINK.progress], text: ["7–9 соат дар як шабонарӯз хобед. Аз 7 соат кам набошад."] }),
  },
  {
    topic: "plateau", plan: true, when: has(/вазн\p{L}*(?: \p{L}+){0,3} (?:намеафт|нафтод|истод|намефур|кам намеш|кам нашуд|намешав)/u, stem("вес (?:стоит|не уходит|не падает)|плато|plateau|not losing")),
    say: (c) => (c.keep ? { source: rule("Нигоҳ доштани вазн"), links: [LINK.progress], text: [KEEP(c.goalKg, c.keep), "Агар вазн дар ҷояш истода бошад, ин хуб аст: вазифаи шумо ҳамин аст."] } : {
      source: rule("Аз калория ба килограмм"), links: [LINK.progress],
      text: [
        "Аввал бинед, ки вазнро ҳар ҳафта дар як рӯз, саҳар ва пеш аз наҳорӣ чен мекунед.",
        `Ҳамаи хӯрокро, бо равған ва чойи ширин, нависед. Норма ≈ ${c.kcal} ккал дар рӯз.`,
        "Агар 3 ҳафта иваз нашавад, ба тренер гӯед: ӯ мақсадро танзим мекунад. Калорияро худатон аз норма кам накунед.",
      ],
    }),
  },
  {
    topic: "goal", plan: true, when: has(stem("максад|кай (?:\\p{L}+ ){0,3}(?:мерас|кам|логар)|чанд (?:хафта|мох)|когда|цель|goal|(?:то )?\\d{2,3} ?(?:кг|кило|kg)")),
    say: (c, q) => {
      const min = minGoalKg(c.heightCm);
      const asked = Number(/(\d{2,3}) ?(?:кг|кило|kg)/u.exec(q)?.[1]);
      if (asked >= 30 && asked < min) {
        return { source: rule("Вазни муқаррарӣ"), text: [`${asked} кг барои қади шумо хеле кам аст. Камтарин вазни мақсад ${dec(min)} кг (BMI 18,5).`] };
      }
      if (c.keep) return { source: rule("Нигоҳ доштани вазн"), links: [LINK.progress], text: [KEEP(c.goalKg, c.keep), "Ҳафтае як бор худро вазн кунед ва машқро давом диҳед."] };
      return {
        source: rule("Аз калория ба килограмм"), links: [LINK.progress],
        text: c.eta
          ? [`Мақсади шумо ${dec(c.goalKg)} кг. Бо ҳамин нақша тахминан баъди ${c.eta.weeks} ҳафта мерасед: ${c.eta.date}.`, "Ин сана тахминист: ҳар ҳафта аз рӯи вазни нав ҳисоб мешавад."]
          : [`Шумо ба мақсад расидаед: ${dec(c.goalKg)} кг. Акнун вазнро нигоҳ медорем.`],
      };
    },
  },
  {
    topic: "kcal", plan: true, when: has(stem("калор|ккал|норма|kcal|calor|сафеда|белок|protein")),
    say: (c) => ({
      source: rule("Сарфи асосии бадан"), links: [LINK.food],
      text: [`Нормаи шумо ≈ ${c.kcal} ккал ва ≈ ${c.protein} г сафеда дар рӯз.`, "Он аз вазн, қад, синну сол ва рӯзҳои тренировка ҳисоб шудааст. Аз ин камтар нахӯред."],
    }),
  },
  {
    topic: "water", when: has(word("об|обро|оби|вода|воды|воду|water")),
    say: (c) => ({ source: rule("Об"), text: [`${dec(c.water.min)}–${dec(c.water.max)} л дар рӯз, ҳамроҳи оби дохили хӯрок. Дар рӯзи гарм ва баъди машқ бештар нӯшед.`] }),
  },
  {
    topic: "workout", plan: true, when: has(stem("машк|трениров|workout|exercise|зал(?!\\p{L})")),
    say: (c) => ({
      links: [LINK.workout],
      text: !c.workout ? ["Нақшаи имрӯзро дар «Тренировка» бинед."]
        : c.workout.rest ? ["Имрӯз истироҳати фаъол: 30 дақиқа роҳгардии ором ё кашиш."]
        : c.workout.done ? ["Тренировкаи имрӯз иҷро шуд. Акнун истироҳат кунед."]
        : [`Имрӯз: ${c.workout.title}, ${c.workout.minutes} дақиқа${c.workout.kcal ? `, ≈ ${c.workout.kcal} ккал` : ""}. Соати ${c.workout.time}.`],
    }),
  },
  {
    topic: "menu", plan: true, when: has(stem("чи хур|чи бихур|чи хурок|чи пазам|меню|нахори|нисфирузи|шом(?!\\p{L})|хурок|завтрак|обед|ужин|что (?:\\p{L}+ )?(?:есть|поесть|кушать|приготовить)|menu|what .*eat|breakfast|lunch|dinner")),
    say: (c, q) => {
      const only: Meal | null = stem("нахори|завтрак|breakfast").test(q) ? "breakfast" : stem("нисфирузи|обед|lunch").test(q) ? "lunch" : stem("шом(?!\\p{L})|ужин|dinner").test(q) ? "dinner" : null;
      const offers = c.menu.filter((m) => !only || m.meal === only).sort(MEAL_ORDER);
      return { offers, links: [LINK.food], text: [only ? "Аз менюи имрӯзи шумо:" : `Менюи имрӯзи шумо, ҷамъаш ≈ ${offers.reduce((s, m) => s + m.kcal, 0)} ккал:`] };
    },
  },
  { topic: "thanks", when: has(stem("рахмат|ташаккур|спасибо|thank")), say: () => ({ text: ["Саломат бошед! Боз савол дошта бошед, нависед."] }) },
  {
    topic: "hello", when: has(/^(?:ассалом|салом|привет|здравств|добр\p{L}+ |hello|hi(?!\p{L}))/u),
    say: () => ({ text: ["Салом! Дар бораи хӯрок, машқ, вазн ва саломатӣ пурсед."] }),
  },
];

const byTopic = (topics: Topic[]) => RULES.filter((r) => topics.includes(r.topic));
/** Пеш аз хӯрок санҷида мешаванд: саломатӣ муҳимтар аст */
const FIRST = byTopic(["care", "emergency", "purge", "under_age", "pregnant", "ramadan", "starve", "burner"]);
const REST = RULES.filter((r) => !FIRST.includes(r));

function run(r: Rule, c: ChatContext, q: string, raw: string): Answer {
  if (r.plan && c.medical.length) return doctor();
  if (r.plan && c.askHealth) return { topic: "health_questions", text: ["Аввал дар «Имрӯз» ба ду саволи саломатӣ ҷавоб диҳед, баъд нақша нишон дода мешавад."], links: [LINK.home] };
  return { topic: r.topic, ...r.say(c, q, raw) };
}

function route(raw: string, c: ChatContext): Answer {
  const q = fold(raw);
  const first = FIRST.find((r) => r.when(q, raw));
  if (first) return run(first, c, q, raw);

  const label = bannedLabel(raw);
  const known = FOOD_WORDS.find(([re]) => re.test(q));
  const row = c.foods.find((f) => f.slug === (label ? LABEL_SLUG[label] : known?.[1]));
  const ate = PAST.test(q) && !stem("мумкин|мешава|можно").test(q);
  if (label) return heavyAnswer(label, row, c, ate);
  if (isFriedName(raw)) return heavyAnswer("Хӯроки дар равған пухта", undefined, c, ate);

  const rest = REST.find((r) => r.when(q, raw));
  // «нон хӯрам мешавад?», «дар себ чанд калория?» — савол дар бораи як маҳсулот аст
  if (row && (!rest || ASKS_FOOD.test(q) || q.split(" ").length <= 2) && !["belly", "pain", "goal", "fast", "plateau", "sweet"].includes(rest?.topic ?? "")) return foodAnswer(row, c);
  if (rest) return run(rest, c, q, raw);
  return { topic: "unknown", text: ["Ба ин савол ҷавоби санҷидашуда надорем.", "Аз тренери худ пурсед ё ба админ дар Telegram нависед."] };
}

export const MAX_QUESTION = 300;

/** Ҷавоб ба саволи мизоҷ. Танҳо аз guard() гузашта бармегардад. */
export function answerQuestion(question: string, c: ChatContext): Answer {
  return guard(route(question.slice(0, MAX_QUESTION), c), c.kcal, c.kcalFloor);
}

/** Саволҳои тайёр дар экрани чат */
export const CHAT_EXAMPLES = ["Имрӯз чӣ хӯрам?", "Ош хӯрам мешавад?", "3 рӯз гурусна монам?", "Кадом машқ бештар калория месӯзонад?", "Кай ба мақсад мерасам?", "Зонуам дард мекунад"];
