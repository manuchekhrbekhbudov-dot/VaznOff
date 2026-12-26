/**
 * Хӯроки ВАЗНИН (қисми 3-и супориш). Ин санҷиш дар КОД аст, на дар промти AI.
 * Ҳар чизе, ки сайт пешниҳод мекунад, аз ин ҷо мегузарад: менюи худкор, иваз кардан,
 * пешниҳоди тренер, ҷавоби чат. Сабти хӯроки хӯрдашуда санҷида намешавад: кас бояд рост навишта тавонад.
 */

/** Аз ин зиёд ккал дар 1 грамми тамоми порция (бо сабзавоташ) — зич */
export const MAX_DENSITY = 1.5;
/** Як порция аз ин қисми калорияи рӯзона зиёд набошад */
export const MAX_DAY_SHARE = 0.4;

export type HeavyReason = "banned" | "fried" | "dense" | "big";
export type HeavyInput = {
  name: string;
  /** номи дигар (англисӣ / русӣ) */
  alt?: string | null;
  /** дар равғани зиёд бирён шудааст (аломати база) */
  fried?: boolean | null;
  kcal: number | null;
  grams: number | null;
  /** номи компонентҳо: думба, майонез ё колбаса дар таркиб ҳам манъ аст */
  ingredients?: readonly string[] | null;
};

export const HEAVY_REASON_TEXT: Record<HeavyReason, string> = {
  banned: "дар рӯйхати хӯрокҳои вазнин аст",
  fried: "дар равғани зиёд бирён шудааст",
  dense: "аз 1,5 ккал дар 1 грамм зиёд аст",
  big: "аз 40% калорияи рӯз зиёд аст",
};

/** Калимаи том: пеш ва паси он ҳарф нест */
const word = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})(?!\\p{L})`, "iu");
/** Реша: пасаш ҳар пасванд шуда метавонад (палавро, самбӯсаи) */
const stem = (body: string) => new RegExp(`(?<!\\p{L})(?:${body})\\p{L}*`, "iu");

/** Рӯйхати манъ: ном барои ҷавоб ва тарзҳои навишти он */
const BANNED: [label: string, re: RegExp][] = [
  // «ош» = палав; «оши бурида / угро» шӯрбои угро аст, он манъ нест
  ["Оши палав", word("ош|ошро|ошам|ошу|ошҳо|osh|plov|pilaf")],
  ["Оши палав", /(?<!\p{L})оши(?!\p{L})(?!\s+(?:бурида|угро|тупа))/iu],
  ["Оши палав", stem("палав|палов|пилав|плов|ошпалав")],
  ["Самбӯса", stem("самб[ӯуў]с|самс|samosa|sambus|samsa")],
  ["Манту", stem("мант[уыӯ]|manti|манти")],
  ["Чебурек", stem("чебурек|cheburek|беляш")],
  ["Шаурма", stem("шаурм|шаверм|шавурм|shawarm|shaurm|донер|doner")],
  ["Бургер", /бургер|burger/iu],
  ["Картошкаи фри", word("фри|french fries|fries")],
  ["Фатир", stem("фатир|fatir")],
  ["Қурутоб бо фатир", stem("[қк]ур[уo]т[оа]б|qurutob")],
  ["Думба", stem("думба|думбаи|курдю")],
  ["Ҳасиб", stem("[ҳх]асиб")],
  ["Колбаса", stem("колбас|сосиск|сардел|салями|sausage|salami|hot ?dog|хот-?дог")],
  ["Майонез", stem("майонез|mayonnaise|mayo")],
  ["Қаймоқ", stem("[қк]аймо[қк]|сливк|сметан|qaymoq|kaymak")],
  ["Ҳалво", stem("[ҳх]алво|халв|halva")],
  ["Торт", stem("торт|пирож|cake")],
  ["Чипс", stem("чипс|chips|crisps")],
  ["Нӯшокии ширин", word("кола|coca-?cola|cola|пепси|pepsi|фанта|fanta|спрайт|sprite")],
  ["Нӯшокии ширин", stem("кока-?кола|лимонад|газировк|энергетик|lemonade")],
  ["Нӯшокии ширин", /н[ӯу]шокии ширин|шарбати ширин|сладк\p{L}* напит|soft drink|soda/iu],
];
/** Шашлик ва кабоб: танҳо гӯшти бечарб (мурғ, моҳӣ, «бечарб») иҷозат аст */
const KEBAB = stem("шашли[кқ]|шашлык|сих-?кабоб|кабоб|кебаб|люля|kebab|shashli");
const LEAN = /мур[ғг]|кур(иц|ин)|chicken|мо[ҳх][ӣи]|рыб|fish|бечарб|камчарб|нежирн|постн|lean/iu;
const FRIED = /бирён|биры?ён|жарен|жарк|фритюр|deep[- ]?fried|fried/iu;
/** «бе майонез», «без сливок», «бирён накунед» — чиз нест, пас ҳисоб намешавад */
const WITHOUT = /(?<!\p{L})(?:бе|без|without|no)\s+\p{L}+/giu;
const NOT_FRIED = /бирён\s*(?:не|накард\p{L}*|накун\p{L}*)|не\s*жарен\p{L}*|not fried/giu;

const present = (text: string) => text.replace(NOT_FRIED, " ").replace(WITHOUT, " ");

/** Номи хӯроки манъ, ки дар матн ҳаст; null — нест */
export function bannedLabel(text: string): string | null {
  const t = present(text);
  const hit = BANNED.find(([, re]) => re.test(t));
  if (hit) return hit[0];
  return KEBAB.test(t) && !LEAN.test(text) ? "Шашлики чарб" : null;
}

export function isBannedName(text: string): boolean {
  return bannedLabel(text) !== null;
}

export function isFriedName(text: string): boolean {
  return FRIED.test(present(text));
}

/** Сабабҳои аз худи ном ва таркиб. Аз порция вобаста нестанд: барои хӯроки база як бор ҳисоб кардан бас аст. */
export function nameReasons(x: Pick<HeavyInput, "name" | "alt" | "fried" | "ingredients">): HeavyReason[] {
  const names = `${x.name} | ${x.alt ?? ""}`;
  const out: HeavyReason[] = [];
  if (isBannedName(names) || (x.ingredients ?? []).some(isBannedName)) out.push("banned");
  if (x.fried || isFriedName(names)) out.push("fried");
  return out;
}

/** Сабабҳои вазнин будан. Рӯйхати холӣ = хӯрок сабук ва иҷозат аст. */
export function heavyReasons(x: HeavyInput, dayKcal: number, byName: readonly HeavyReason[] = nameReasons(x)): HeavyReason[] {
  const out = [...byName];
  if (x.kcal != null && x.grams != null && x.grams > 0 && x.kcal / x.grams > MAX_DENSITY) out.push("dense");
  if (x.kcal != null && x.kcal > dayKcal * MAX_DAY_SHARE) out.push("big");
  return out;
}

export function isHeavy(x: HeavyInput, dayKcal: number): boolean {
  return heavyReasons(x, dayKcal).length > 0;
}

/** «Оши палав»: дар рӯйхати хӯрокҳои вазнин аст, аз 40% калорияи рӯз зиёд аст */
export function heavyText(reasons: readonly HeavyReason[]): string {
  return reasons.map((r) => HEAVY_REASON_TEXT[r]).join(", ");
}
