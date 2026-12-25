/**
 * Намуди мавсимӣ: худаш фаъол ва худаш хомӯш мешавад, санаро касе иваз намекунад.
 * 1 декабр – 28/29 феврал: барф. 10 декабр – 13 январ: иловаи Соли нав. Дигар вақт сайт намуди муқаррарӣ дорад.
 */
export type Season = "newyear" | "winter";

/** Душанбе ҳамеша UTC+5 аст (соати тобистона нест) */
export const DUSHANBE_MS = 5 * 3600_000;

/** Ҳамин ҳисоб дар браузер пеш аз намоиши саҳифа (layout.tsx), пас матн аст: як қоида барои ҳарду ҷо */
export const SEASON_JS = `(function(t){var d=new Date(t+${DUSHANBE_MS}),m=d.getUTCMonth()+1,k=m*100+d.getUTCDate();return k>=1210||k<=113?"newyear":m===12||m<3?"winter":""})`;

/** Ранги навори болои телефон (theme-color): [равшан, торик]. Зимистон осмони саҳифа яхӣ аст. */
export const BAR_COLOR = { usual: ["#f4f7f3", "#0c1511"], winter: ["#dcf0f6", "#10303a"] } as const;

export function seasonAt(ms: number): Season | null {
  const d = new Date(ms + DUSHANBE_MS), month = d.getUTCMonth() + 1, key = month * 100 + d.getUTCDate();
  if (key >= 1210 || key <= 113) return "newyear";
  return month === 12 || month < 3 ? "winter" : null;
}

export type NewYear = { year: number; /** то фарорасии он, мс; 0 — аллакай омад */ left: number };

/** Кадом Соли навро интизорем ё табрик мекунем */
export function newYearAt(ms: number): NewYear {
  const now = new Date(ms + DUSHANBE_MS), year = now.getUTCFullYear();
  if (now.getUTCMonth() === 0) return { year, left: 0 };
  return { year: year + 1, left: Date.UTC(year + 1, 0, 1) - DUSHANBE_MS - ms };
}

/** Рӯз, соат, дақиқа, сония */
export function countParts(left: number): [number, number, number, number] {
  const s = Math.max(0, Math.floor(left / 1000));
  return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
}
