/**
 * Пешрафт (қисмҳои 13–17): ҳисобҳои тоза, бе база — то санҷидан осон бошад.
 */
import { dec } from "./format";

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

/** Аз ин зиёд фарқ аз вазни охирин одатан хатои навиштан аст (78 ба ҷои 87): як бор мепурсем */
export const ODD_JUMP_KG = 5;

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

/** Аз ин зиёд дар як ҳафта — хеле тез (ниг. pace.ts) */
const FAST_WEEK_KG = 1;

/**
 * Паёмҳо аз рӯи вазн ва андозаҳо (қисмҳои 13–14). Танбеҳ нест.
 * - Ҳафтаи аввал ҳисоб намешавад (об).
 * - Зиёда аз 1 кг дар як ҳафта — огоҳӣ (агар ду ҳафта пай дар пай бошад, норма худкор зиёд мешавад).
 * - Вазн 2 ҳафта истод, вале камар борик шуд — рӯҳбаландӣ.
 */
export function weightInsights(opts: {
  weights: WeightPoint[]; measures: MeasureRow[]; startDate: string; weeklyKg: number; today: string;
  /** «Аввал ба духтур»: норма ҳисоб намешавад, бинобар ин ба духтур мефиристем */
  medical?: boolean;
  /** баъди мақсад: вазн бояд дар ҷояш истад, дар норма камбуд нест */
  keeping?: boolean;
}): Insight[] {
  const out: Insight[] = [];
  const w = [...opts.weights].sort((a, b) => a.date.localeCompare(b.date));
  if (w.length < 2) return out;
  const last = w[w.length - 1];
  const weekAgo = [...w].reverse().find((p) => daysBetween(p.date, last.date) >= 6 && daysBetween(p.date, last.date) <= 9);
  const pastFirstWeek = daysBetween(opts.startDate, last.date) > 7;
  if (weekAgo && pastFirstWeek) {
    const lostKg = round1(weekAgo.kg - last.kg);
    const targetKg = round1(opts.weeklyKg);
    if (lostKg > FAST_WEEK_KG) {
      out.push({ tone: "warn", title: "Ин ҳафта аз 1 кг зиёд кам шуд", text: opts.medical
        ? `${dec(lostKg)} кг дар як ҳафта. Суръати бехатар то 1 кг аст. Инро ба духтур гӯед.`
        : opts.keeping ? `${dec(lostKg)} кг дар як ҳафта. Суръати бехатар то 1 кг аст, пас хӯрокро аз норм кам накунед.`
        : `${dec(lostKg)} кг дар як ҳафта. Суръати бехатар то 1 кг аст, пас хӯрокро аз норм кам накунед. Агар ҳафтаи дигар ҳам ҳамин тавр шавад, нормаро зиёд мекунем.` });
    } else if (opts.weeklyKg > 0 && lostKg >= targetKg) {
      out.push({ tone: "success", title: "Мақсади ҳафта иҷро шуд", text: `Ин ҳафта ${dec(lostKg)} кг кам шуд, мақсад ${dec(targetKg)} кг буд.` });
    } else if (opts.weeklyKg > 0) {
      out.push({ tone: "info", title: `Ин ҳафта ${dec(Math.max(0, lostKg))} кг кам шуд, мақсад ${dec(targetKg)} кг буд`, text: "Ин муқаррарӣ аст: вазн аз об, намак ва хоб ҳам тағйир меёбад. Аз рӯи меню хӯред ва машқи навбатиро иҷро кунед." });
    }
  }
  if (opts.keeping) return out;
  // 2 ҳафта вазн истод
  const twoWeeksAgo = [...w].reverse().find((p) => daysBetween(p.date, last.date) >= 13);
  if (twoWeeksAgo && Math.abs(twoWeeksAgo.kg - last.kg) < 0.3) {
    const m = [...opts.measures].filter((r) => r.waist != null).sort((a, b) => a.date.localeCompare(b.date));
    const recent = m[m.length - 1];
    const before = [...m].reverse().find((r) => recent && daysBetween(r.date, recent.date) >= 13);
    if (recent && before && Number(before.waist) - Number(recent.waist) >= 1) {
      const cm = round1(Number(before.waist) - Number(recent.waist));
      out.push({ tone: "success", title: "Вазн истод, аммо камар борик шуд", text: `Камаратон ${dec(cm)} см борик шуд. Ин пешрафти воқеист, ҳатто агар тарозу ҷунбад ё не. Идома диҳед.` });
    } else {
      out.push({ tone: "info", title: "Вазн 2 ҳафта тағйир наёфт", text: "Ин муқаррарӣ аст. Андозаҳоро нависед: шояд камар борик шуда бошад. Аз рӯи меню хӯред ва машқҳоро идома диҳед." });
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

/** Тасвири нишон: медал барои машқ, тарозу барои вазн, ҷом барои мақсад */
export type BadgeArt = "medal" | "scale" | "trophy";
export type Badge = { kind: string; art: BadgeArt; title: string };
const WORKOUT_BADGES = [7, 30, 100];
const KG_BADGE = 5;

/** Нишонҳо: 7, 30, 100 тренировка; ҳар 5 кг; расидан ба мақсад */
export function earnedBadges(doneCount: number, lostKg: number, reached: boolean): Badge[] {
  const b: Badge[] = [];
  for (const n of WORKOUT_BADGES) if (doneCount >= n) b.push({ kind: `workouts_${n}`, art: "medal", title: `${n} тренировка` });
  for (let kg = KG_BADGE; kg <= lostKg + 1e-9; kg += KG_BADGE) b.push({ kind: `kg_${kg}`, art: "scale", title: `−${kg} кг` });
  if (reached) b.push({ kind: "goal_reached", art: "trophy", title: "Ба мақсад расид" });
  return b;
}

/** Нишони навбатии машқ: чанд тренировка монд */
export function nextWorkoutBadge(doneCount: number): { at: number; left: number } | null {
  const at = WORKOUT_BADGES.find((n) => doneCount < n);
  return at ? { at, left: at - doneCount } : null;
}

/** Огоҳии хоб: 3 рӯзи пай дар пай камтар аз 6 соат */
export function sleepWarning(days: { day: string; sleep: number | null }[]): boolean {
  const sorted = [...days].filter((d) => d.sleep != null).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 3);
  if (sorted.length < 3) return false;
  for (let i = 0; i < 2; i++) if (daysBetween(sorted[i + 1].day, sorted[i].day) !== 1) return false;
  return sorted.every((d) => Number(d.sleep) < 6);
}
