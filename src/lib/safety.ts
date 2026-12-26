/**
 * Қоидаҳои бехатарӣ (қисми 5-и супориш). Танзим ё тугмаи «хомӯш кардан» надоранд:
 * на мизоҷ, на тренер, на админ онҳоро давр зада наметавонад.
 */
import { dec } from "./format";
import { weightForBmi } from "./health";

export const EMERGENCY_NUMBER = "103";
export const MIN_AGE = 18;
/** WHO: BMI зери 18,5 — камвазнӣ */
export const MIN_GOAL_BMI = 18.5;

export type MedicalFlag = "heart" | "bp" | "diabetes" | "kidney" | "surgery" | "pregnant";
export const MEDICAL_LABEL: Record<MedicalFlag, string> = {
  heart: "бемории дил",
  bp: "фишори баланди хун",
  diabetes: "диабет",
  kidney: "бемории гурда",
  surgery: "ҷарроҳии нав",
  pregnant: "ҳомиладорӣ ё ширдиҳӣ",
};

type HealthRow = {
  health_heart?: boolean | null; health_bp?: boolean | null; health_diabetes?: boolean | null;
  health_kidney?: boolean | null; health_surgery?: boolean | null; health_pregnant?: boolean | null;
};

/** Ҳолатҳое, ки бо онҳо нақшаи камкунии вазн дода намешавад */
export function medicalFlags(h: HealthRow): MedicalFlag[] {
  const out: MedicalFlag[] = [];
  if (h.health_heart) out.push("heart");
  if (h.health_bp) out.push("bp");
  if (h.health_diabetes) out.push("diabetes");
  if (h.health_kidney) out.push("kidney");
  if (h.health_surgery) out.push("surgery");
  if (h.health_pregnant) out.push("pregnant");
  return out;
}

/**
 * Мизоҷи пешина ҳанӯз ба саволҳои гурда ва ҷарроҳӣ ҷавоб надодааст: то ҷавоб надиҳад, нақша нишон дода намешавад.
 * (То миграция ба база расад, сутун нест: undefined, на null.)
 */
export function healthUnknown(h: HealthRow): boolean {
  return medicalFlags(h).length === 0 && (h.health_kidney === null || h.health_surgery === null);
}

/** То 18 сол: сабти ном қабул намешавад */
export const UNDER_AGE_TEXT = "Аввал ба духтур: то 18 сол нақшаи камкунии вазн намедиҳем. Бо волидон ва духтур маслиҳат кунед.";

export const DOCTOR_FIRST = "Аввал ба духтур";
export const DOCTOR_FIRST_TEXT =
  "Бо ин ҳолат мо нақшаи камкунии вазн намедиҳем: ин метавонад ба саломатӣ зарар расонад. Аввал ба духтур муроҷиат кунед.";

/** NICE NG247 (2025): дар ҳомиладорӣ қасдан кам кардани вазн тавсия намешавад; FAO/WHO/UNU: ширдиҳӣ энергияи иловагӣ мехоҳад */
export const PREGNANT_TEXT =
  "Дар ҳомиладорӣ қасдан хароб шудан ба кӯдак зарар дошта метавонад, ва ҳангоми ширдиҳӣ ба модар хӯроки бештар лозим аст. Баъди ин давра ҷавобро дар профил иваз кунед, ва нақша кушода мешавад.";

/** Камтарин вазни мақсад, ки қабул мешавад (BMI 18,5), кг бо аниқии 0,1 */
export function minGoalKg(heightCm: number): number {
  return Math.ceil(weightForBmi(MIN_GOAL_BMI, heightCm) * 10 - 1e-6) / 10;
}

export function goalUnsafe(goalKg: number, heightCm: number): boolean {
  return goalKg < minGoalKg(heightCm);
}

/** Ҳам дар форма ва ҳам дар сервер */
export function goalUnsafeText(heightCm: number): string {
  return `Ин мақсад хеле кам аст: BMI аз 18,5 поён меравад. Барои қади шумо аз ${dec(minGoalKg(heightCm))} кг кам намешавад.`;
}
