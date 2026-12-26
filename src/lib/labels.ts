/** Номҳои тоҷикии қиматҳои база */
export const LEVEL_LABEL = { beginner: "Навомӯз", intermediate: "Миёна", advanced: "Пешрафта" } as const;
export const LOCATION_LABEL = { gym: "Дар зал", home: "Дар хона" } as const;
export const EQUIPMENT_LABEL = {
  dumbbell: "Гантел", kettlebell: "Гиря", band: "Резинка", pullup_bar: "Турник",
  rope: "Ресмон (скакалка)", bike: "Велосипед", gym: "Зал", none: "Ҳеҷ чиз",
} as const;
/** Дар китобхонаи машқҳо: машқ чӣ талаб мекунад */
export const GEAR_LABEL = { ...EQUIPMENT_LABEL, none: "Бе асбоб" } as const;
export const HOME_EQUIPMENT = ["dumbbell", "kettlebell", "band", "pullup_bar", "rope", "bike"] as const;
export type HomeEquipment = (typeof HOME_EQUIPMENT)[number];
/** Асбобҳои хона барои зан: бе турник ва гиря (дар барнома ва дар интихоб) */
const WOMAN_EQUIPMENT: readonly HomeEquipment[] = ["dumbbell", "band", "rope", "bike"];
export const homeEquipmentFor = (sex: "male" | "female" | null): readonly HomeEquipment[] => (sex === "female" ? WOMAN_EQUIPMENT : HOME_EQUIPMENT);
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
const YMD = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dushanbe", year: "numeric", month: "numeric", day: "numeric" });
export function formatDateTj(d: Date): string {
  const parts = YMD.formatToParts(d);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return `${get("day")} ${MONTHS[get("month") - 1]} ${get("year")}`;
}

/** Насаби тоҷикӣ/русӣ: Раҳимов, Каримова, Назарзода, Ҳасанзод … */
const SURNAME = /(ов|ова|ев|ева|ёв|ёва|зода|зод|иён|ович|овна|евич|евна)$/i;

/** [ном, насаб]. Майдон «Ном ва насаб» аст, пас калимаи аввал ном аст, агар он насаби маълум набошад («Раҳимов Фаррух»). */
function nameParts(fullName: string): [name: string, surname?: string] {
  const [a, b] = fullName.trim().split(/\s+/);
  if (!b) return [a];
  return SURNAME.test(a) && !SURNAME.test(b) ? [b, a] : [a, b];
}

/** Номи шахс барои салом: «Фаррух Раҳимов» ва «Раҳимов Фаррух» → «Фаррух» */
export const givenName = (fullName: string): string => nameParts(fullName)[0];

/** Барои рейтинги гурӯҳ насаби пурра лозим нест: «Фаррух Раҳимов» → «Фаррух Р.» */
export function shortName(fullName: string): string {
  const [name, surname] = nameParts(fullName);
  return surname ? `${name} ${surname[0]}.` : name;
}

/** «2026-12-21» → «21 декабр 2026» (санаи бе вақт) */
export function formatISODateTj(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
