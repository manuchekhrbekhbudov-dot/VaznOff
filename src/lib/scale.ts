/** Ҳисобҳои «Хати тарозу» (компоненти WeightScale). Функсияҳои тоза. */

/** Роҳи гузашта аз вазни аввал то мақсад, 0..100 */
export function scalePercent(start: number, now: number, goal: number): number {
  if (start <= goal) return now <= goal ? 100 : 0;
  return Math.min(100, Math.max(0, ((start - now) / (start - goal)) * 100));
}

export type Tick = { kg: number; at: number; major: boolean };

/** Хатчаҳои шкала: ҳар ним/1/2/5 кг вобаста ба дарозии роҳ; калонҳо ҳар 1/5/10 кг. at — ҷой, 0..100. */
export function scaleTicks(start: number, goal: number): Tick[] {
  const span = start - goal;
  if (!(span > 0)) return [{ kg: goal, at: 0, major: true }, { kg: goal, at: 100, major: true }];
  const [step, big] = span <= 8 ? [0.5, 2] : span <= 30 ? [1, 5] : span <= 60 ? [2, 5] : [5, 2];
  const out: Tick[] = [{ kg: start, at: 0, major: true }];
  for (let n = Math.ceil(start / step) - 1; n * step > goal + 1e-9; n--) {
    const at = scalePercent(start, n * step, goal);
    // хатчаи наздиктар аз 1% ба канорҳо ба хати аввал/охир мечаспад
    if (at > 1 && at < 99) out.push({ kg: n * step, at, major: n % big === 0 });
  }
  out.push({ kg: goal, at: 100, major: true });
  return out;
}

/** Рақамҳои зери шкала: аввал, мақсад ва калонҳои байни онҳо, ки ба ҳам намечаспанд */
export function scaleMarks(ticks: readonly Tick[], gap = 15): Tick[] {
  const inner: Tick[] = [];
  for (const t of ticks.slice(1, -1)) {
    if (!t.major || t.at < gap || t.at > 100 - gap) continue;
    if (inner.length && t.at - inner[inner.length - 1].at < gap) continue;
    inner.push(t);
  }
  return [ticks[0], ...inner, ticks[ticks.length - 1]];
}

/** Шкалаи қадамҳо (анкетаи сабти ном): хати калон — қадам, байнашон хатчаҳо. kg — рақами қадам. */
export function stepTicks(steps: number): Tick[] {
  const parts = (steps - 1) * 5;
  return Array.from({ length: parts + 1 }, (_, i) => ({ kg: 1 + i / 5, at: (i / parts) * 100, major: i % 5 === 0 }));
}

/** Шкалаи вақт (таймерҳо): то 2 дақиқа ҳар 5 сония, то 10 дақиқа ҳар 30 сония, баъд ҳар дақиқа. kg — сонияҳои боқимонда. */
export function timeTicks(total: number): Tick[] {
  const [step, big] = total <= 120 ? [5, 3] : total <= 600 ? [30, 2] : [60, 5];
  const out: Tick[] = [{ kg: total, at: 0, major: true }];
  for (let n = Math.ceil(total / step) - 1; n > 0; n--) out.push({ kg: n * step, at: ((total - n * step) / total) * 100, major: n % big === 0 });
  out.push({ kg: 0, at: 100, major: true });
  return out;
}
