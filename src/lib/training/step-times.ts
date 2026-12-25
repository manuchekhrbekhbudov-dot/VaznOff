import type { Segment } from "../clock";

/**
 * Вақти ҳар ҳаракати «Гармкунӣ» ва «Кашиш» аз рӯи матни қадам (plan.ts):
 * «3 дақиқа» ва «30 сония» айнан, «ҳар пой» ду бор (бо садои иваз дар миёна),
 * қадамҳои «2 × 10» вақти боқимондаи қисмро баробар мегиранд.
 */
const MIN_REPS_SEC = 45;

export function stepSegments(steps: readonly string[], totalSec: number): Segment[] {
  const parsed = steps.map((line) => {
    const how = line.split(" — ")[1] ?? "";
    const m = how.match(/^(\d+)\s*(дақиқа|сония)/);
    if (!m) return { sec: null, sides: 1 };
    return { sec: Number(m[1]) * (m[2] === "дақиқа" ? 60 : 1), sides: /ҳар (пой|даст|тараф)/.test(how) ? 2 : 1 };
  });
  const timed = parsed.reduce((n, p) => n + (p.sec ?? 0) * p.sides, 0);
  const free = parsed.filter((p) => p.sec == null).length;
  const each = free ? Math.max(MIN_REPS_SEC, Math.floor((totalSec - timed) / free / 5) * 5) : 0;
  return parsed.flatMap((p, item) => Array.from({ length: p.sides }, (_, n): Segment => ({ item, round: n + 1, phase: "work", ms: (p.sec ?? each) * 1000 })));
}
