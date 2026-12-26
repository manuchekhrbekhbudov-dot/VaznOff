import { MUSCLE_LABEL } from "./labels";
import type { LibExercise } from "./plan";

/** Бахшҳои китобхонаи машқҳо: ҳар машқ дар як бахш аст (чипҳо ва сарлавҳаҳои /exercises) */
export const SECTIONS = {
  cardio: "Кардио", legs: MUSCLE_LABEL.legs, chest: MUSCLE_LABEL.chest, back: MUSCLE_LABEL.back,
  shoulders: MUSCLE_LABEL.shoulders, arms: MUSCLE_LABEL.arms, core: MUSCLE_LABEL.core, full_body: MUSCLE_LABEL.full_body,
  balance: "Мувозинат", warm: "Гармкунӣ ва кашиш",
} as const;
export type Section = keyof typeof SECTIONS;
export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];

export function sectionOf(e: Pick<LibExercise, "category" | "muscle_group">): Section {
  if (e.category === "cardio" || e.category === "hiit") return "cardio";
  if (e.category === "stretch") return "warm";
  return e.category === "balance" ? "balance" : e.muscle_group;
}
