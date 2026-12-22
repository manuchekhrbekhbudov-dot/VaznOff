import type { Locale } from "./config";

/** Номи машқ ё хӯрок аз база ба забони корбар: name_alt = «English / Русский» */
export function libraryName(tg: string, alt: string | null, locale: Locale): string {
  if (locale === "tg" || !alt) return tg;
  const [en, ru = en] = alt.split(" / ", 2);
  return (locale === "ru" ? ru : en).trim();
}
