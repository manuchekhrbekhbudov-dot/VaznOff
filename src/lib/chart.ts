/** Меҳвари графики вазн. Функсияи тоза. */

const STEPS = [1, 2, 5, 10, 20, 50];
/** Мақсад дар график танҳо вақте кашида мешавад, ки аз вазн то ин андоза дур бошад: вагарна хати вазн ҳамвор менамояд */
const GOAL_NEAR_KG = 6;
/** Фосилаи камтарини меҳвар: фарқи 0,3 кг набояд мисли кӯҳ намояд */
const MIN_SPAN = 5;

export type Axis = { lo: number; hi: number; ticks: number[]; goal: number | null };

export function weightAxis(kgs: readonly number[], goal: number | null): Axis {
  const max = Math.max(...kgs);
  let min = Math.min(...kgs);
  const near = goal != null && min - goal <= GOAL_NEAR_KG;
  if (near) min = Math.min(min, goal);
  const pad = Math.max(0.3, (MIN_SPAN - (max - min)) / 2);
  const step = STEPS.find((s) => Math.ceil((max + pad) / s) - Math.floor((min - pad) / s) <= 5) ?? 100;
  const lo = Math.floor((min - pad) / step) * step, hi = Math.ceil((max + pad) / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(v);
  return { lo, hi, ticks, goal: near ? goal : null };
}
