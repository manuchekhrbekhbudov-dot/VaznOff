/** Суроғаи аввали сайт. То NEXT_PUBLIC_SITE_URL гузошта нашавад, ҳамин мемонад */
const FIRST = "https://vaznoff.vercel.app";

/** Чӣ тавре ки одам менависад: «vaznoff.com», «https://vaznoff.com/» ё бо саҳифа. Ҳамеша «https://vaznoff.com» мешавад */
export function siteFrom(raw: string | undefined): string {
  const s = (raw ?? "").trim();
  if (!s) return FIRST;
  try {
    return new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`).origin;
  } catch {
    return FIRST;
  }
}

/**
 * Суроғаи сайт танҳо дар як ҷо аст: NEXT_PUBLIC_SITE_URL дар танзимоти Vercel ё Render (ниг. next.config.ts).
 * Пайвандҳои Telegram, расми «Натиҷаи ман», sitemap ва webhook-и бот ҳама аз ин ҷо мегиранд.
 */
export const siteUrl = (): string => siteFrom(process.env.NEXT_PUBLIC_SITE_URL);

/** Барои навиштан дар расм: бе https:// */
export const siteHost = (): string => new URL(siteUrl()).host;
