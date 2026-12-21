import type { Locale } from "./config";

export type Messages = { [k: string]: string | Messages };
export type Vars = Record<string, string | number>;
export type TFunction = (key: string, vars?: Vars) => string;

function lookup(m: Messages, key: string): string | Messages | undefined {
  let cur: string | Messages | undefined = m;
  for (const part of key.split(".")) {
    if (cur === undefined || typeof cur === "string") return undefined;
    cur = cur[part];
  }
  return cur;
}

const pluralCache = new Map<string, Intl.PluralRules>();
function pluralCategory(locale: Locale, n: number): string {
  // Тоҷикӣ: як шакл барои ҳама (1 тренировка, 5 тренировка)
  if (locale === "tg") return "other";
  let pr = pluralCache.get(locale);
  if (!pr) { pr = new Intl.PluralRules(locale); pluralCache.set(locale, pr); }
  return pr.select(n);
}

/**
 * t("home.title"), t("x.count", { count: 5 }) → калидҳои x.count_one / _few / _many / _other.
 * Агар калид дар забони интихобшуда набошад — тоҷикӣ; агар он ҳам набошад — сатри холӣ (на калиди хом).
 */
export function createT(locale: Locale, messages: Messages, fallback: Messages): TFunction {
  return (key, vars) => {
    let k = key;
    if (vars && typeof vars.count === "number") {
      const cat = pluralCategory(locale, vars.count);
      const cand = `${key}_${cat}`;
      if (typeof lookup(messages, cand) === "string" || typeof lookup(fallback, cand) === "string") k = cand;
      else if (typeof lookup(messages, `${key}_other`) === "string") k = `${key}_other`;
    }
    let s = lookup(messages, k);
    if (typeof s !== "string") s = lookup(fallback, k);
    if (typeof s !== "string") {
      if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing key: ${k}`);
      return "";
    }
    return vars ? s.replace(/\{(\w+)\}/g, (_, v) => (v in vars ? String(vars[v]) : `{${v}}`)) : s;
  };
}
