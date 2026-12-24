/**
 * Ҳисобҳои саломатӣ ва мақсад (қисмҳои 2, 5, 11, 14-и талабот).
 * Функсияҳои тоза — ҳам дар браузер ва ҳам дар сервер истифода мешаванд.
 */

export type Sex = "male" | "female";
export type Level = "beginner" | "intermediate" | "advanced";

export const TIMEZONE = "Asia/Dushanbe";

/** Соли ҷорӣ дар Душанбе */
export function currentYear(now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: TIMEZONE }).format(now));
}

/** Санаи имрӯза дар Душанбе (YYYY-MM-DD) */
export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(now);
}

/** Соати ҳозира дар Душанбе, 0–23 */
export function hourNow(now = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "2-digit", hourCycle: "h23" }).format(now));
}

export function ageFromBirthYear(birthYear: number, now = new Date()): number {
  return currentYear(now) - birthYear;
}

export function bmi(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  return weightKg / (h * h);
}

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

/** Вазн барои BMI-и додашуда */
export function weightForBmi(targetBmi: number, heightCm: number): number {
  const h = heightCm / 100;
  return targetBmi * h * h;
}

/** Диапазони вазни солим (BMI 20–24,9) ва вазни тавсияшуда (BMI 22) */
export function healthyWeight(heightCm: number) {
  return {
    min: Math.ceil(weightForBmi(20, heightCm)),
    max: Math.floor(weightForBmi(24.9, heightCm)),
    suggested: Math.round(weightForBmi(22, heightCm)),
  };
}

/** Огоҳӣ: вазни мақсад BMI-и аз 20 камтар медиҳад */
export function goalTooLow(goalKg: number, heightCm: number): boolean {
  return bmi(goalKg, heightCm) < 20;
}

export type HealthAnswers = {
  heart: boolean;
  bp: boolean;
  diabetes: boolean;
  joint: boolean;
};

export type RiskReason = "heart" | "bp" | "diabetes" | "joint" | "age" | "bmi";

/**
 * Сабабҳои огоҳии «Пеш аз оғоз бо духтур маслиҳат кунед».
 * Ҳамин сабабҳо барномаи сабукро (бе HIIT ва ҷаҳиш) фаъол мекунанд.
 * «Аз 56 сола боло» = 56 ва зиёд (мувофиқи ҷадвали вазни гантел 56–65).
 */
export function riskReasons(p: { age: number; bmi: number } & HealthAnswers): RiskReason[] {
  const r: RiskReason[] = [];
  if (p.heart) r.push("heart");
  if (p.bp) r.push("bp");
  if (p.diabetes) r.push("diabetes");
  if (p.joint) r.push("joint");
  if (p.age >= 56) r.push("age");
  if (p.bmi > 35) r.push("bmi");
  return r;
}

export function needsLightProgram(p: { age: number; bmi: number } & HealthAnswers): boolean {
  return riskReasons(p).length > 0;
}

/** Шумораи рӯзҳои тренировка аз рӯи сатҳ (қисми 5) */
export function suggestedDayCount(level: Level): number {
  return level === "beginner" ? 3 : level === "intermediate" ? 4 : 5;
}

/** Рӯзҳои пешфарз (1 = Душанбе ... 7 = Якшанбе) */
export function defaultDays(level: Level): number[] {
  return level === "beginner" ? [1, 3, 5] : level === "intermediate" ? [1, 3, 5, 6] : [1, 2, 3, 5, 6];
}

/** Давомнокии рӯзи қувва аз рӯи сатҳ, дақиқа (рақами аниқро нақшаи рӯз аз сетҳо ҳисоб мекунад) */
export function sessionMinutes(level: Level): string {
  return level === "beginner" ? "25–65" : level === "intermediate" ? "60–70" : "60–80";
}
