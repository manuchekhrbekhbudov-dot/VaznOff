/**
 * Отзыви мизоҷе, ки ба мақсад расид: санҷиши матн ва натиҷа. Функсияҳои тоза, бе база.
 * Дар сайт танҳо матн, ситораҳо ва (бо иҷозати мизоҷ) «Фаррух Р.» ва «−12 кг дар 18 ҳафта» намоён аст.
 */
import { shortName } from "./labels";
import { FAST_KG_PER_WEEK } from "./pace";
import type { WeightPoint } from "./progress";

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 500;

export const RATING_LABEL: Record<number, string> = { 5: "Аъло", 4: "Хуб", 3: "Миёнаҳол", 2: "Бад", 1: "Хеле бад" };

/** Фосилаҳои зиёдатӣ ва аломатҳои нонамоён нест, хатҳои нав мемонанд */
export function cleanReview(text: string): string {
  return text.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "")
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const LINK = /https?:|www\.|t\.me|@[\w.]{3,}|[\p{L}\d-]{2,}\.(?:com|ru|tj|net|org|info|biz|me|io|uz|kz|shop|online|site|рф)(?![\p{L}\d])/iu;
/** 7 рақам ва зиёдтар, ҳатто бо фосила, қавс ё тире: рақами телефон ё корт */
const LONG_NUMBER = /\d(?:[\s().+-]*\d){6,}/;
/** Дашноми русӣ: чунин отзывро аввал админ мехонад */
const RUDE = /(?<!\p{L})(?:(?:на|по|о|ни)?ху[йеяё]|(?:с|о|рас|на)?пизд|(?:за|на|вы|до|съ?|отъ?|при|у|по)?[её]б(?:а|л|у|н|о[вш])|бля(?!\p{L})|бля[дт]|муда[кч]|сука(?!\p{L})|суки(?!\p{L})|гандон|шлюх)/iu;

/** Хатои матн барои мизоҷ ё null */
export function reviewProblem(text: string): string | null {
  if (text.length < REVIEW_MIN) return `Каме зиёдтар нависед: ақаллан ${REVIEW_MIN} ҳарф`;
  if (text.length > REVIEW_MAX) return `Матн хеле дароз аст: то ${REVIEW_MAX} ҳарф`;
  if (LINK.test(text)) return "Пайванд ва номи саҳифаро нанависед";
  if (LONG_NUMBER.test(text)) return "Рақами телефонро нанависед: отзывро ҳама мебинанд";
  return null;
}

export const isRude = (text: string): boolean => RUDE.test(text);

/** Ном дар сайт: «Фаррух Р.». Агар ба ҷои ном пайванд, рақам ё дашном навишта бошад — null */
export const publicName = (full: string): string | null => (/\d/.test(full) || LINK.test(full) || isRude(full) ? null : shortName(full));

export type Result = {
  lostKg: number; weeks: number; days: number;
  /**
   * Чаро натиҷаро аввал админ месанҷад: fast — хеле тез, few — вазн кам навишта шудааст.
   * null — ба ҳақиқат монанд аст: онро дар сайт нишон додан мумкин ва отзыв дарҳол пайдо мешавад.
   */
  doubt: "fast" | "few" | null;
};

/** Обе, ки дар ҳафтаҳои аввал меравад: барои он то 2 кг иловагӣ иҷозат аст */
const WATER_KG = 2;
const MIN_DAYS = 14;
const MIN_LOGS = 2;

/** Аз ин тезтар кам кардан нобовар ё хатарнок аст: чунин рақамро ба дигарон нишон намедиҳем */
export const tooFast = (lostKg: number, days: number): boolean => days < MIN_DAYS || lostKg > (days / 7) * FAST_KG_PER_WEEK + WATER_KG;

/**
 * Натиҷа то рӯзи расидан ба мақсад. Мақсаде, ки дар чанд рӯз ё бо суръати нобовар «иҷро» шуд, хатои навиштан
 * ё шӯхист: рақамаш дар сайт нишон дода намешавад ва отзывро аввал админ мехонад.
 */
export function reviewResult(o: { startKg: number; startDate: string; reached: WeightPoint; points: readonly WeightPoint[] }): Result {
  const days = Math.max(1, Math.round((Date.parse(`${o.reached.date}T00:00:00Z`) - Date.parse(`${o.startDate}T00:00:00Z`)) / 86400000));
  const lostKg = Math.round((o.startKg - o.reached.kg) * 10) / 10;
  const logs = o.points.filter((p) => p.date > o.startDate && p.date <= o.reached.date).length;
  const fast = tooFast(lostKg, days);
  return { lostKg, days, weeks: Math.max(1, Math.round(days / 7)), doubt: fast ? "fast" : logs < MIN_LOGS ? "few" : null };
}

/** Барои админ: чаро отзыв худаш ба сайт набаромад */
export function waitReason(r: Result | null, body: string): string {
  if (r?.doubt) {
    const kg = String(r.lostKg).replace(".", ",");
    return r.doubt === "fast" ? `Натиҷа нобовар аст: −${kg} кг дар ${r.days} рӯз` : `Вазн кам навишта шудааст: −${kg} кг дар ${r.days} рӯз`;
  }
  return isRude(body) ? "Дар матн калимаи қабеҳ ҳаст" : "Мизоҷ отзывро иваз кард";
}
