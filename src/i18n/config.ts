export const LOCALES = ["tg", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "tg";
export const LOCALE_COOKIE = "vz-locale";
export const LOCALE_STORAGE = "vz-locale";
export const THEME_STORAGE = "vz-theme";

/** Номи забон бо худи ҳамон забон */
export const LOCALE_NAMES: Record<Locale, string> = { tg: "Тоҷикӣ", ru: "Русский", en: "English" };

/** Барои Intl (санаҳо ва рақамҳо). Тоҷикӣ: агар браузер дастгирӣ накунад, номҳо аз файли тарҷума гирифта мешаванд. */
export const INTL_LOCALE: Record<Locale, string> = { tg: "tg-TJ", ru: "ru-RU", en: "en-GB" };

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}
