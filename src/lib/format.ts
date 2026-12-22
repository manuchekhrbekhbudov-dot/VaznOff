/** Рақам бо вергул, мисли тоҷикӣ: 94.25 → «94,3», 94 → «94» */
export function dec(n: number, digits = 1): string {
  const k = 10 ** digits;
  return String(Math.round(n * k) / k).replace(".", ",");
}

/** Рақам бо шумораи собити аломатҳо: то рақами ҷунбанда паҳнии худро иваз накунад */
export function decFixed(n: number, digits = 1): string {
  return n.toFixed(digits).replace(".", ",");
}

/** Паём бе эмоҷӣ: хабарҳои Telegram дар сайт бо нишонаи худи сайт нишон дода мешаванд */
export function noEmoji(text: string): string {
  return text.replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+/gu, "").replace(/\s{2,}/g, " ").trim();
}

/** «2026-12-22» → «22.12.2026» */
export const dmy = (iso: string): string => iso.slice(0, 10).split("-").reverse().join(".");
