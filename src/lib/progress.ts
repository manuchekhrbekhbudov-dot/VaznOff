/**
 * Пешрафт (қисмҳои 13–17): ҳисобҳои тоза, бе база — то санҷидан осон бошад.
 */

export type WeightPoint = { date: string; kg: number };
export type MeasureRow = { date: string; waist: number | null; chest: number | null; arm: number | null; thigh: number | null; neck: number | null };
export type MeasureKey = "waist" | "chest" | "arm" | "thigh" | "neck";
export const MEASURE_KEYS: MeasureKey[] = ["waist", "chest", "arm", "thigh", "neck"];
export const MEASURE_LABEL: Record<MeasureKey, string> = {
  waist: "Камар", chest: "Сина", arm: "Бозу", thigh: "Рон", neck: "Гардан",
};
export const MEASURE_HINT: Record<MeasureKey, string> = {
  waist: "Дар сатҳи ноф, нафасро набандед",
  chest: "Аз ҷойи васеътарини сина, зери бағал",
  arm: "Ҷойи ғафстарини бозу, даст озод",
  thigh: "Ҷойи ғафстарини рон, рост истода",
  neck: "Зери себаки гулӯ",
};

const round1 = (x: number) => Math.round(x * 10) / 10;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

/** Чанд кг кам шуд, чанд монд ва фоизи роҳ то мақсад */
export function goalProgress(startKg: number, currentKg: number, goalKg: number) {
  const lost = round1(startKg - currentKg);
  const left = round1(Math.max(0, currentKg - goalKg));
  const total = startKg - goalKg;
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round(((startKg - currentKg) / total) * 100))) : 100;
  return { lost, left, pct, reached: currentKg <= goalKg };
}

/** Фарқи ҳар андоза аз аввалин сабт (манфӣ = борик шуд) */
export function measureDeltas(rows: MeasureRow[]): Partial<Record<MeasureKey, { first: number; last: number; diff: number }>> {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const out: Partial<Record<MeasureKey, { first: number; last: number; diff: number }>> = {};
  for (const k of MEASURE_KEYS) {
    const vals = sorted.filter((r) => r[k] != null).map((r) => Number(r[k]));
    if (vals.length) out[k] = { first: vals[0], last: vals[vals.length - 1], diff: round1(vals[vals.length - 1] - vals[0]) };
  }
  return out;
}

/** Рӯзи навбатии андозагирӣ (ҳар 14 рӯз) */
export function nextMeasureDate(lastDate: string | null, today: string): { due: boolean; inDays: number } {
  if (!lastDate) return { due: true, inDays: 0 };
  const passed = daysBetween(lastDate, today);
  return { due: passed >= 14, inDays: Math.max(0, 14 - passed) };
}

export type Insight = { tone: "success" | "info" | "warn"; title: string; text: string };

/**
 * Паёмҳои меҳрубон аз рӯи вазн ва андозаҳо (қисмҳои 13–14).
 * - Ҳафтаи аввал ҳисоб намешавад (об).
 * - > 2% дар як ҳафта — огоҳӣ.
 * - Вазн 2 ҳафта истод, вале камар борик шуд — рӯҳбаландӣ.
 */
export function weightInsights(opts: {
  weights: WeightPoint[]; measures: MeasureRow[]; startDate: string; weeklyPct: number; today: string;
}): Insight[] {
  const out: Insight[] = [];
  const w = [...opts.weights].sort((a, b) => a.date.localeCompare(b.date));
  if (w.length < 2) return out;
  const last = w[w.length - 1];
  const weekAgo = [...w].reverse().find((p) => daysBetween(p.date, last.date) >= 6 && daysBetween(p.date, last.date) <= 9);
  const pastFirstWeek = daysBetween(opts.startDate, last.date) > 7;
  if (weekAgo && pastFirstWeek) {
    const lostKg = round1(weekAgo.kg - last.kg);
    const lostPct = (lostKg / weekAgo.kg) * 100;
    const targetKg = round1((weekAgo.kg * opts.weeklyPct) / 100);
    if (lostPct > 2) {
      out.push({ tone: "warn", title: "Шумо хеле тез вазн кам мекунед", text: `Дар як ҳафта ${lostKg} кг (${round1(lostPct)}%). Ин метавонад ба саломатӣ зарар расонад — хӯрокро аз норм кам накунед.` });
    } else if (lostKg >= targetKg) {
      out.push({ tone: "success", title: "Офарин! Мақсади ҳафта иҷро шуд", text: `Ин ҳафта ${lostKg} кг кам шуд, мақсад ${targetKg} кг буд.` });
    } else {
      out.push({ tone: "info", title: `Ин ҳафта ${Math.max(0, lostKg)} кг кам шуд, мақсад ${targetKg} кг буд`, text: "Биёед бубинем: ҳамаи тренировкаҳо иҷро шуданд? Хӯрок аз норм зиёд набуд? Хоб 7 соат ва зиёдтар буд?" });
    }
  }
  // 2 ҳафта вазн истод
  const twoWeeksAgo = [...w].reverse().find((p) => daysBetween(p.date, last.date) >= 13);
  if (twoWeeksAgo && Math.abs(twoWeeksAgo.kg - last.kg) < 0.3) {
    const m = [...opts.measures].filter((r) => r.waist != null).sort((a, b) => a.date.localeCompare(b.date));
    const recent = m[m.length - 1];
    const before = [...m].reverse().find((r) => recent && daysBetween(r.date, recent.date) >= 13);
    if (recent && before && Number(before.waist) - Number(recent.waist) >= 1) {
      const cm = round1(Number(before.waist) - Number(recent.waist));
      out.push({ tone: "success", title: "Вазн истод, аммо камар борик шуд", text: `Камаратон ${cm} см борик шуд — чарб меравад ва мушак меояд. Идома диҳед!` });
    } else {
      out.push({ tone: "info", title: "Вазн 2 ҳафта тағйир наёфт", text: "Ин муқаррарӣ аст. Андозаҳоро нависед — шояд камар борик шуда бошад. Хӯрокро аз норм зиёд накунед ва ҳамаи тренировкаҳоро иҷро кунед." });
    }
  }
  return out;
}

/** Силсила: тренировкаҳои пай дар пай иҷрошуда. Рӯзи истироҳат намешиканад, «гузаронида» мешиканад. */
export function workoutStreak(rows: { date: string; status: "planned" | "done" | "missed" }[]): number {
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date));
  let n = 0;
  for (const r of sorted) {
    if (r.status === "done") n++;
    else if (r.status === "missed") break;
  }
  return n;
}

export type Badge = { kind: string; icon: string; title: string };
/** Нишонҳо: 7, 30, 100 тренировка; ҳар 5 кг; расидан ба мақсад */
export function earnedBadges(doneCount: number, lostKg: number, reached: boolean): Badge[] {
  const b: Badge[] = [];
  for (const n of [7, 30, 100]) if (doneCount >= n) b.push({ kind: `workouts_${n}`, icon: n === 7 ? "🥉" : n === 30 ? "🥈" : "🥇", title: `${n} тренировка` });
  for (let kg = 5; kg <= lostKg + 1e-9; kg += 5) b.push({ kind: `kg_${kg}`, icon: "⚖️", title: `−${kg} кг` });
  if (reached) b.push({ kind: "goal_reached", icon: "🏆", title: "Ба мақсад расид" });
  return b;
}

/** Огоҳии хоб: 3 рӯзи пай дар пай камтар аз 6 соат */
export function sleepWarning(days: { day: string; sleep: number | null }[]): boolean {
  const sorted = [...days].filter((d) => d.sleep != null).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3);
  if (sorted.length < 3) return false;
  for (let i = 0; i < 2; i++) if (daysBetween(sorted[i + 1].day, sorted[i].day) !== 1) return false;
  return sorted.every((d) => Number(d.sleep) < 6);
}
