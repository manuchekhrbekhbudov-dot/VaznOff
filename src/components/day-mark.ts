import type { DayMark } from "@/lib/training/progress";

/** Ҳолати рӯзи тренировка: як намуд барои мизоҷ ва тренер. Рӯзи гузаронидашуда сурх нест (танбеҳ намекунем). */
export const MARK_STYLE: Record<DayMark, string> = {
  done: "bg-brand-strong text-white",
  missed: "text-fg-subtle ring-1 ring-line-strong",
  today: "bg-surface text-fg",
  planned: "bg-surface text-fg ring-1 ring-line-strong",
  rest: "text-fg-subtle",
};
export const MARK_LABEL: Record<DayMark, string> = { done: "иҷро шуд", missed: "гузаронида шуд", today: "имрӯз", planned: "дар нақша", rest: "истироҳат" };
