/**
 * Ҳисобҳои саломатӣ ва мақсад (қисмҳои 2, 5, 11, 14-и талабот).
 * Функсияҳои тоза — ҳам дар браузер ва ҳам дар сервер истифода мешаванд.
 */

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

/** Мақсади ҳафтаина (% аз вазн) аз рӯи BMI-и ҳозира ё қарори тренер (0,5–1,5) */
export function weeklyGoalPct(currentBmi: number, trainerOverride?: number | null): number {
  if (trainerOverride != null) return trainerOverride;
  if (currentBmi >= 30) return 1;
  if (currentBmi >= 25) return 0.7;
  return 0.5;
}

/** Камбуди ҳадди аксар 1000 ккал/рӯз ≈ 0,91 кг дар ҳафта (1 кг чарб ≈ 7700 ккал) */
export const MAX_WEEKLY_LOSS_KG = (1000 * 7) / 7700;

/**
 * Санаи тахминии расидан ба вазни мақсад: ҳар ҳафта вазн ба андозаи мақсади ҳафтаина
 * (аз рӯи BMI-и ҳамон ҳафта) кам мешавад, вале на зиёда аз ҳадди камбуди калория.
 */
export function estimateGoal(opts: {
  startKg: number;
  goalKg: number;
  heightCm: number;
  trainerPct?: number | null;
  from?: Date;
}): { weeks: number; date: Date } | null {
  const { startKg, goalKg, heightCm, trainerPct } = opts;
  if (!(goalKg < startKg)) return null;
  let w = startKg;
  let weeks = 0;
  while (w > goalKg && weeks < 520) {
    const pct = weeklyGoalPct(bmi(w, heightCm), trainerPct);
    w -= Math.min((w * pct) / 100, MAX_WEEKLY_LOSS_KG);
    weeks++;
  }
  const date = new Date((opts.from ?? new Date()).getTime() + weeks * 7 * 86400000);
  return { weeks, date };
}

/** Шумораи рӯзҳои тренировка аз рӯи сатҳ (қисми 5) */
export function suggestedDayCount(level: Level): number {
  return level === "beginner" ? 3 : level === "intermediate" ? 4 : 5;
}

/** Рӯзҳои пешфарз (1 = Душанбе ... 7 = Якшанбе) */
export function defaultDays(level: Level): number[] {
  return level === "beginner" ? [1, 3, 5] : level === "intermediate" ? [1, 2, 4, 5] : [1, 2, 3, 5, 6];
}

/** Давомнокии тренировка аз рӯи сатҳ (дақиқа) */
export function sessionMinutes(level: Level): string {
  return level === "beginner" ? "60" : level === "intermediate" ? "75" : "120 / 60";
}
