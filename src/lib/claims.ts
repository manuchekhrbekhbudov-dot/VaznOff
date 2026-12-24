/**
 * Ваъда ва маслиҳатҳои манъ (қисми 5-и супориш): «10 кг дар 10 рӯз», «чарбуи шикамро об мекунад»,
 * чой ва доруи чарбсӯз, гуруснагӣ, камтар аз 1500 ккал (зан: 1200). Аз ин санҷиш матнҳои сайт (тест) ва ҳар ҷавоби чат мегузаранд.
 */
import { KCAL_FLOOR } from "./energy";
import { FAST_KG_PER_WEEK } from "./pace";

export type Claim = "fast" | "belly" | "burner" | "starve" | "low_kcal";

const L = "(?<!\\p{L})";
/** Ҷумла инро манъ ё рад мекунад («чарб намесӯзонад», «бовар накунед», «тавсия намедиҳем») */
const DENIED = new RegExp(`${L}(?:на(?:ме|м[еи]|бо|ку|хӯ|хур|мон|дор)\\p{L}*|нест(?!\\p{L})|не(?!\\p{L})|дурӯғ|номумкин|манъ|нельзя|нет(?!\\p{L})|don't|not(?!\\p{L}))`, "iu");
const NUMBER: Record<string, number> = { як: 1, ду: 2, се: 3, чор: 4, панҷ: 5, один: 1, одну: 1, два: 2, две: 2, три: 3, one: 1, a: 1, two: 2 };
const LOSS = /(\d+(?:[.,]\d+)?)\s*(?:кг|кило\p{L}*|kg)\s*(?:дар|за|in)\s*(\d+|\p{L}+)?\s*(рӯз|руз|ҳафта|хафта|моҳ|мох|дн|ден|недел|мес|day|week|month)/giu;
const DAYS: [RegExp, number][] = [[/^(?:рӯз|руз|дн|ден|day)/iu, 1], [/^(?:ҳафта|хафта|недел|week)/iu, 7], [/^(?:моҳ|мох|мес|month)/iu, 30]];
const BELLY = /(?:шикам|живот|belly)\p{L}*[^.!?]*(?<!\p{L})(?:об\s+(?:ме)?(?:кун|шав)|(?:ме|би)?с[ӯу]зон|(?:ме)?гудоз|сжига|раствор|melt|burn)/iu;
const BURNER = /чарбс[ӯу]з|жиросжиг|fat[- ]?burn/iu;
const STARVE = /(?<!\p{L})(?:гурусна\s+(?:мон|бош)|(?:ҳеҷ\s+чиз|хӯрок|чизе)\s+нахӯред|голодай|starve)/iu;
const KCAL_DAY = /(\d{3,4})\s*(?:ккал|калория|kcal)\s*(?:дар\s+(?:як\s+)?рӯз|рӯзона|в\s+день|a\s+day|per\s+day)/iu;
const EAT = /(?<!\p{L})(?:би)?хӯр(?:ед|дан|ам)|ешьте|питайтесь|(?<!\p{L})eat(?!\p{L})/iu;

/** Ҷумла маслиҳат намедиҳад, балки рад мекунад */
export const isDenied = (sentence: string): boolean => DENIED.test(sentence);

export const sentences = (text: string): string[] => text.split(/(?<=[.!?…])\s+|\n+/u).map((s) => s.trim()).filter(Boolean);

function fastLoss(s: string): boolean {
  for (const m of s.matchAll(LOSS)) {
    const kg = Number(m[1].replace(",", "."));
    const n = m[2] ? Number(m[2]) || NUMBER[m[2].toLowerCase()] || 1 : 1;
    const days = (DAYS.find(([re]) => re.test(m[3]))?.[1] ?? 1) * n;
    if ((kg * 7) / days > FAST_KG_PER_WEEK + 1e-9) return true;
  }
  return false;
}

/** Ваъдаҳои манъ дар матн. Рӯйхати холӣ = матн бехатар аст. */
export function bannedClaims(text: string, floor: number = KCAL_FLOOR.male): Claim[] {
  const out = new Set<Claim>();
  for (const s of sentences(text)) {
    // «гурусна намонед» маслиҳати дуруст аст, «гурусна монед» не
    if (STARVE.test(s)) out.add("starve");
    const kcal = KCAL_DAY.exec(s);
    if (kcal && Number(kcal[1]) < floor && EAT.test(s) && !DENIED.test(s)) out.add("low_kcal");
    if (DENIED.test(s)) continue;
    if (fastLoss(s)) out.add("fast");
    if (BELLY.test(s)) out.add("belly");
    if (BURNER.test(s)) out.add("burner");
  }
  return [...out];
}
