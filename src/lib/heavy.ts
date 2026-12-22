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

const BANNED: RegExp[] = [
  // «ош» = палав; «оши бурида / угро» шӯрбои угро аст, он манъ нест
  word("ош|ошро|ошам|ошу|ошҳо|osh|plov|pilaf"),
  /(?<!\p{L})оши(?!\p{L})(?!\s+(?:бурида|угро|тупа))/iu,
  stem("палав|палов|пилав|плов|ошпалав"),
  stem("самб[ӯуў]с|самс|samosa|sambus|samsa"),
  stem("мант[уыӯ]|manti|манти"),
  stem("чебурек|cheburek|беляш"),
  stem("шаурм|шаверм|шавурм|shawarm|shaurm|донер|doner"),
  /бургер|burger/iu,
  word("фри|french fries|fries"),
  stem("фатир|fatir"),
  stem("[қк]ур[уo]т[оа]б|qurutob"),
  stem("думба|думбаи|курдю"),
  stem("[ҳх]асиб"),
  stem("колбас|сосиск|сардел|салями|sausage|salami|hot ?dog|хот-?дог"),
  stem("майонез|mayonnaise|mayo"),
  stem("[қк]аймо[қк]|сливк|сметан|qaymoq|kaymak"),
  stem("[ҳх]алво|халв|halva"),
  stem("торт|пирож|cake"),
  stem("чипс|chips|crisps"),
  word("кола|coca-?cola|cola|пепси|pepsi|фанта|fanta|спрайт|sprite"),
  stem("кока-?кола|лимонад|газировк|энергетик|lemonade"),
  /н[ӯу]шокии ширин|шарбати ширин|сладк\p{L}* напит|soft drink|soda/iu,
];
/** Шашлик ва кабоб: танҳо гӯшти бечарб (мурғ, моҳӣ, «бечарб») иҷозат аст */
const KEBAB = stem("шашли[кқ]|шашлык|сих-?кабоб|кабоб|кебаб|люля|kebab|shashli");
const LEAN = /мур[ғг]|кур(иц|ин)|chicken|мо[ҳх][ӣи]|рыб|fish|бечарб|камчарб|нежирн|постн|lean/iu;
const FRIED = /бирён|биры?ён|жарен|жарк|фритюр|deep[- ]?fried|fried/iu;
/** «бе майонез», «без сливок», «бирён накунед» — чиз нест, пас ҳисоб намешавад */
const WITHOUT = /(?<!\p{L})(?:бе|без|without|no)\s+\p{L}+/giu;
const NOT_FRIED = /бирён\s*(?:не|накард\p{L}*|накун\p{L}*)|не\s*жарен\p{L}*|not fried/giu;

const present = (text: string) => text.replace(NOT_FRIED, " ").replace(WITHOUT, " ");

export function isBannedName(text: string): boolean {
  const t = present(text);
  if (BANNED.some((re) => re.test(t))) return true;
  return KEBAB.test(t) && !LEAN.test(text);
}

export function isFriedName(text: string): boolean {
  return FRIED.test(present(text));
}

/** Сабабҳои вазнин будан. Рӯйхати холӣ = хӯрок сабук ва иҷозат аст. */
export function heavyReasons(x: HeavyInput, dayKcal: number): HeavyReason[] {
  const names = `${x.name} | ${x.alt ?? ""}`;
  const out: HeavyReason[] = [];
  if (isBannedName(names) || (x.ingredients ?? []).some(isBannedName)) out.push("banned");
  if (x.fried || isFriedName(names)) out.push("fried");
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
