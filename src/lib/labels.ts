/** Номҳои тоҷикии қиматҳои база */
export const LEVEL_LABEL = { beginner: "Навомӯз", intermediate: "Миёна", advanced: "Пешрафта" } as const;
export const LOCATION_LABEL = { gym: "Дар зал", home: "Дар хона" } as const;
export const EQUIPMENT_LABEL = {
  dumbbell: "Гантел", kettlebell: "Гиря", band: "Резинка", pullup_bar: "Турник",
  rope: "Ресмон (скакалка)", bike: "Велосипед", gym: "Зал", none: "Ҳеҷ чиз",
} as const;
export const HOME_EQUIPMENT = ["dumbbell", "kettlebell", "band", "pullup_bar", "rope", "bike"] as const;
export type HomeEquipment = (typeof HOME_EQUIPMENT)[number];
export const PAIN_LABEL = { knee: "Зону", back: "Камар / пушт", shoulder: "Китф" } as const;
export const ROLE_LABEL = { client: "Мизоҷ", trainer: "Тренер", admin: "Админ" } as const;
export const WEEKDAYS = [
  { n: 1, short: "Дш", long: "Душанбе" },
  { n: 2, short: "Сш", long: "Сешанбе" },
  { n: 3, short: "Чш", long: "Чоршанбе" },
  { n: 4, short: "Пш", long: "Панҷшанбе" },
  { n: 5, short: "Ҷм", long: "Ҷумъа" },
  { n: 6, short: "Шб", long: "Шанбе" },
  { n: 7, short: "Яш", long: "Якшанбе" },
] as const;
export const RISK_LABEL = {
  heart: "мушкили дил", bp: "фишори баланди хун", diabetes: "диабет (қанд)",
  joint: "ҷароҳат ё дарди буғум/камар", age: "синну соли 56 ва болотар", bmi: "BMI аз 35 зиёд",
} as const;

const MONTHS = ["январ", "феврал", "март", "апрел", "май", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];
export function formatDateTj(d: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe", year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return `${get("day")} ${MONTHS[get("month") - 1]} ${get("year")}`;
}

/** Номи шахс барои салом: «Насаб Ном» → «Ном» */
/** Насаби тоҷикӣ/русӣ: Раҳимов, Каримова, Назарзода, Ҳасанзод … */
const SURNAME = /(ов|ова|ев|ева|ёв|ёва|зода|зод|иён|ович|овна|евич|евна)$/i;

/**
 * Номи шахс барои салом: «Фаррух Раҳимов» ва «Раҳимов Фаррух» → «Фаррух».
 * Агар насаб маълум набошад — калимаи дуюм (тартиби «Насаб Ном»).
 */
export function givenName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length < 2) return parts[0];
  if (SURNAME.test(parts[0]) && !SURNAME.test(parts[1])) return parts[1];
  if (SURNAME.test(parts[1]) && !SURNAME.test(parts[0])) return parts[0];
  return parts[1];
}

/** «2026-12-21» → «21 декабр 2026» (санаи бе вақт) */
export function formatISODateTj(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
