import type { SVGProps } from "react";
import type { Meal } from "@/lib/nutrition";
import { IconBreakfast, IconDinner, IconLunch, IconSnack } from "./icons";

const ICON = { breakfast: IconBreakfast, lunch: IconLunch, dinner: IconDinner, snack: IconSnack } as const;

export function MealIcon({ meal, ...p }: { meal: Meal; size?: number } & SVGProps<SVGSVGElement>) {
  const I = ICON[meal];
  return <I {...p} />;
}
