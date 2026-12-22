/**
 * Сохтани тренировкаи як рӯз (қисмҳои 4–8 ва 10).
 * Функсияи тоза: ба база ё вақт вобаста нест — ҳамаи маълумот ворид карда мешавад.
 */
import type { Level } from "../health";
import { deloadWeight, exerciseRange, type Range } from "./dumbbell";

export type Pain = "knee" | "back" | "shoulder";
export type Equipment = "gym" | "dumbbell" | "band" | "pullup_bar" | "none";

export type LibExercise = {
  id: number;
  slug: string;
  name_tj: string;
  name_alt: string | null;
  muscle_group: "legs" | "chest" | "back" | "shoulders" | "arms" | "core" | "full_body";
  category: "strength" | "core" | "cardio" | "hiit";
  equipment: Equipment;
  level: Level;
  size: "big" | "small";
  pattern: "squat" | "hinge" | "lunge" | "push" | "pull" | "other";
  is_core_lift: boolean;
  uses_weight: boolean;
  high_impact: boolean;
  stresses: Pain[];
  video_url: string | null;
  image_url: string | null;
};
export type LibSubstitute = { exercise_id: number; substitute_id: number; pain: Pain | null };

export type TrainingProfile = {
  age: number;
  level: Level;
  stage: number; // 1–4
  location: "gym" | "home";
  home_equipment: Equipment[];
  pain_areas: Pain[];
  light: boolean; // барномаи сабук (саломатӣ / синну сол / BMI)
  training_days: number[]; // 1 = душанбе … 7 = якшанбе
};

export type StoredWeight = { weight_kg: number | null; reps_bonus: number };

export type PlanContext = {
  date: string; // YYYY-MM-DD (Душанбе)
  stageWeek: number; // ҳафтаи чандуми марҳила (аз 1)
  weights: Record<number, StoredWeight>;
  deload: boolean; // ҳафтаи сабук: вазн 20% камтар
  fatigueCut: boolean; // тренировкаи гузашта «Хеле хаста» буд: 20% кӯтоҳтар
};

export type PlanItem = {
  exercise_id: number;
  slug: string;
  name: string;
  name_alt: string | null;
  muscle_group: LibExercise["muscle_group"];
  size: "big" | "small";
  equipment: Equipment;
  uses_weight: boolean;
  dumbbell: boolean; // вазн бо гантел (диапазон нишон дода мешавад)
  sets: number;
  reps: string; // «10–12», «30–45 с», «40 с кор / 20 с истироҳат», «15 дақиқа»
  rest_sec: number;
  weight_kg: number | null;
  range: Range | null;
  replaced_from: string | null;
  video_url: string | null;
  image_url: string | null;
};

export type SectionKey = "warmup" | "main" | "hiit" | "cardio" | "cooldown";
export type PlanSection = {
  key: SectionKey;
  title: string;
  minutes: number;
  format: "steps" | "sets" | "circuit" | "interval" | "steady";
  rounds: number | null;
  note: string | null;
  steps: string[];
  items: PlanItem[];
};

export type Focus = "full" | "upper" | "lower" | "light";

export type DayPlan =
  | { kind: "rest"; date: string; message: string }
  | {
      kind: "workout";
      date: string;
      focus: Focus;
      title: string;
      stage: number;
      level: Level;
      minutes: number;
      deload: boolean;
      fatigueCut: boolean;
      light: boolean;
      sections: PlanSection[];
    };

export const REST_MESSAGE = "Имрӯз истироҳат — 30 дақиқа пиёдагардӣ тавсия мешавад";

export const STAGE_NAMES: Record<number, string> = { 1: "Оғоз", 2: "Асос", 3: "Шиддат", 4: "Пешрафта" };
export const STAGE_WEEKS: Record<number, number | null> = { 1: 2, 2: 4, 3: 6, 4: null };
export const FOCUS_TITLE: Record<Focus, string> = {
  full: "Тамоми бадан",
  upper: "Боло: сина, пушт, китф, даст",
  lower: "Поён: пой ва шикам",
  light: "Тренировкаи сабук",
};

const LEVEL_ORDER: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const HOLD_SLUGS = new Set(["plank", "side_plank", "wall_sit"]);

/* ------------------------------------------------------------------ */
/* Санаҳо                                                              */
/* ------------------------------------------------------------------ */

export function isoDow(date: string): number {
  const d = new Date(`${date}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

/** Рақами ҳафта (барои навбат кардани машқҳо ҳар ҳафта) */
export function weekNumber(date: string): number {
  return Math.floor((daysBetween("2024-01-01", date)) / 7); // 2024-01-01 — душанбе
}

/* ------------------------------------------------------------------ */
/* Тақсими рӯзҳо                                                        */
/* ------------------------------------------------------------------ */

/** Пешрафта: 5 рӯз — 3 рӯз 120 дақиқа ва 2 рӯз сабук (рӯзҳои 2-юм ва 4-ум) */
export function isAdvancedLightDay(days: number[], dow: number): boolean {
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length < 5) return false;
  const i = sorted.indexOf(dow);
  return i === 1 || i === 3;
}

/**
 * Самти тренировка. Ду рӯз пай дар пай як гурӯҳи мушак вазнин машқ карда намешавад:
 * агар рӯзи пеш ҳам тренировка бошад, рӯзҳо поён/боло навбат мегиранд.
 * Марҳилаи 4 — ҳамеша тақсими боло/поён.
 */
export function focusFor(p: Pick<TrainingProfile, "training_days" | "stage" | "level">, dow: number): Focus | null {
  const days = [...new Set(p.training_days)].sort((a, b) => a - b);
  if (!days.includes(dow)) return null;
  if (p.level === "advanced" && isAdvancedLightDay(days, dow)) return "light";
  const heavy = p.level === "advanced" ? days.filter((d) => !isAdvancedLightDay(days, d)) : days;
  const prev = (d: number) => (d === 1 ? 7 : d - 1);
  const next = (d: number) => (d === 7 ? 1 : d + 1);
  const isHeavy = (d: number) => heavy.includes(d);

  if (p.stage < 4) {
    if (!isHeavy(prev(dow)) && !isHeavy(next(dow))) return "full";
    // аввали силсилаи рӯзҳои пай дар пайро меёбем
    let start = dow;
    let guard = 0;
    while (isHeavy(prev(start)) && guard++ < 7) start = prev(start);
    let pos = 0;
    for (let d = start; d !== dow; d = next(d)) pos++;
    return pos % 2 === 0 ? "lower" : "upper";
  }
  // марҳилаи 4: навбат аз рӯи тартиб, бо ислоҳи рӯзҳои ҳамсоя
  const focus = new Map<number, Focus>();
  heavy.forEach((d, i) => focus.set(d, i % 2 === 0 ? "upper" : "lower"));
  for (const d of heavy) {
    const pd = prev(d);
    if (focus.has(pd) && focus.get(pd) === focus.get(d)) focus.set(d, focus.get(d) === "upper" ? "lower" : "upper");
  }
  return focus.get(dow) ?? "full";
}

/* ------------------------------------------------------------------ */
/* Давомнокӣ (қисми 5)                                                  */
/* ------------------------------------------------------------------ */

type Minutes = { warmup: number; main: number; hiit: number; cardio: number; cooldown: number };

export function sectionMinutes(level: Level, focus: Focus, stage: number, light: boolean): Minutes {
  let m: Minutes;
  if (focus === "light" || level === "beginner") m = { warmup: 10, main: 25, hiit: 0, cardio: 15, cooldown: 10 };
  else if (level === "intermediate") m = { warmup: 10, main: 35, hiit: 0, cardio: 20, cooldown: 10 };
  else m = { warmup: 15, main: 50, hiit: 15, cardio: 25, cooldown: 15 };
  // Марҳилаи 4: + HIIT (як қисми кардио)
  if (stage === 4 && m.hiit === 0 && focus !== "light") {
    const h = level === "beginner" ? 5 : 10;
    m = { ...m, hiit: h, cardio: m.cardio - h };
  }
  // Барномаи сабук: HIIT нест — ба ҷояш кардиои ором
  if (light && m.hiit > 0) m = { ...m, cardio: m.cardio + m.hiit, hiit: 0 };
  return m;
}

/* ------------------------------------------------------------------ */
/* Интихоби машқҳо                                                       */
/* ------------------------------------------------------------------ */

type Slot = { core?: boolean; match: (e: LibExercise) => boolean };

const legs = (...patterns: LibExercise["pattern"][]) => (e: LibExercise) =>
  e.muscle_group === "legs" && patterns.includes(e.pattern);
const group = (g: LibExercise["muscle_group"], pattern?: LibExercise["pattern"]) => (e: LibExercise) =>
  e.muscle_group === g && (!pattern || e.pattern === pattern);
const coreEx = (e: LibExercise) => e.muscle_group === "core" && e.category === "core";

const SLOTS: Record<Exclude<Focus, "light">, Slot[]> = {
  full: [], // ниг. fullSlots()
  upper: [
    { core: true, match: group("chest", "push") },
    { core: true, match: group("back", "pull") },
    { match: group("shoulders") },
    { match: (e) => e.muscle_group === "chest" || e.muscle_group === "back" },
    { match: group("arms", "pull") },
    { match: group("arms", "push") },
    { match: coreEx },
    { match: group("shoulders") },
  ],
  lower: [
    { core: true, match: legs("squat") },
    { match: legs("hinge") },
    { match: legs("lunge") },
    { match: coreEx },
    { match: legs("other", "hinge", "squat") },
    { match: coreEx },
    { match: legs("lunge", "squat") },
  ],
};

/**
 * Тамоми бадан. Ҷойи 4-ум навбат ба навбат китф ё даст аст (аз рӯи тартиби рӯз дар ҳафта),
 * то дар ҳафта ҳамаи гурӯҳҳо (пой, сина, пушт, китф, даст, шикам) машқ карда шаванд.
 */
function fullSlots(ordinal: number): Slot[] {
  const a = ordinal % 2 === 0 ? group("shoulders") : group("arms");
  const b = ordinal % 2 === 0 ? group("arms") : group("shoulders");
  return [
    { core: true, match: legs("squat") },
    { core: true, match: group("chest", "push") },
    { core: true, match: group("back", "pull") },
    { match: a },
    { match: coreEx },
    { match: legs("hinge", "lunge") },
    { match: b },
    { match: coreEx },
  ];
}

function exerciseCount(stage: number, stageWeek: number, focus: Focus): number {
  if (focus === "light") return 5;
  if (stage === 1) return stageWeek <= 1 ? 5 : 6;
  if (stage === 2) return 6;
  if (stage === 3) return 7;
  return stageWeek % 2 === 1 ? 6 : 7;
}

export function availableEquipment(p: TrainingProfile): Set<Equipment> {
  if (p.location === "gym") return new Set<Equipment>(["gym", "dumbbell", "band", "pullup_bar", "none"]);
  return new Set<Equipment>(["none", ...p.home_equipment.filter((e) => e !== "gym")]);
}

/** Афзалият: марҳилаи 1 — бе вазн; 2–3 — гантел; 4 дар зал — дастгоҳ ё гантел */
function preference(e: LibExercise, stage: number): number {
  if (stage === 1) return 0;
  if (e.equipment === "dumbbell") return stage === 4 ? 1 : 0;
  if (e.equipment === "gym") return stage === 4 ? 0 : 2;
  if (e.equipment === "band") return 3;
  return 4;
}

function stressesPain(e: LibExercise, pains: Pain[]) {
  return e.stresses.some((s) => pains.includes(s));
}

type Chosen = { ex: LibExercise; replacedFrom: LibExercise | null };

function pickForSlots(
  slots: Slot[], count: number, p: TrainingProfile, stage: number, rotation: number,
  lib: LibExercise[], subs: LibSubstitute[],
): Chosen[] {
  const equip = availableEquipment(p);
  const allowed = (e: LibExercise) =>
    (e.category === "strength" || e.category === "core") &&
    LEVEL_ORDER[e.level] <= LEVEL_ORDER[p.level] &&
    equip.has(e.equipment) &&
    !(p.light && e.high_impact) &&
    (stage !== 1 || e.equipment === "none" || e.equipment === "pullup_bar");

  const byId = new Map(lib.map((e) => [e.id, e]));
  const used = new Set<number>();
  const picks: Chosen[] = [];

  for (const slot of slots) {
    if (picks.length >= count) break;
    const pool = lib.filter((e) => allowed(e) && slot.match(e) && !used.has(e.id));
    if (pool.length === 0) continue;
    // беҳтаринҳо аз рӯи афзалият
    const best = Math.min(...pool.map((e) => preference(e, stage)));
    let tier = pool.filter((e) => preference(e, stage) === best).sort((a, b) => a.slug.localeCompare(b.slug));
    let chosen: LibExercise;
    if (slot.core) {
      // машқҳои асосӣ ҳар ҳафта мемонанд, то пешрафти вазн дида шавад
      const lifts = tier.filter((e) => e.is_core_lift);
      chosen = (lifts.length ? lifts : tier)[0];
    } else {
      chosen = tier[rotation % tier.length];
    }

    let replacedFrom: LibExercise | null = null;
    if (stressesPain(chosen, p.pain_areas)) {
      const candidates = subs
        .filter((s) => s.exercise_id === chosen.id && (s.pain === null || p.pain_areas.includes(s.pain)))
        .sort((a, b) => (a.pain === null ? 1 : 0) - (b.pain === null ? 1 : 0))
        .map((s) => byId.get(s.substitute_id))
        .filter((e): e is LibExercise => !!e && allowed(e) && !used.has(e.id) && !stressesPain(e, p.pain_areas));
      const fallback = pool.filter((e) => !stressesPain(e, p.pain_areas));
      tier = fallback;
      const sub = candidates[0] ?? fallback[0];
      if (!sub) continue; // барои ин ҷой машқи бехатар нест
      replacedFrom = chosen;
      chosen = sub;
    }
    used.add(chosen.id);
    picks.push({ ex: chosen, replacedFrom });
  }
  return picks;
}

/* ------------------------------------------------------------------ */
/* Гармкунӣ ва кашиш                                                     */
/* ------------------------------------------------------------------ */

/** Қадамҳои гармкунӣ (бо дарди зону — glute bridge ба ҷойи squat) */
export function warmupSteps(p: Pick<TrainingProfile, "pain_areas">): string[] {
  const knee = p.pain_areas.includes("knee");
  return [
    "Қадамзании ҷойгир ё пиёдагардии тез — 3 дақиқа",
    "Чархзании гардан, китф ва дастҳо — 1 дақиқа",
    "Чархзании кос, зону ва буғуми пой — 1 дақиқа",
    knee ? "Бардоштани кос дар пушт (glute bridge) — 2 × 10" : "Squat бе вазн, оҳиста — 2 × 10",
    "Тела додан аз девор — 2 × 10",
    "Тоб додани пойҳо ба пеш ва ба паҳлу — 1 дақиқа",
  ];
}

export const COOLDOWN_STEPS = [
  "Қадамзании ором — 2 дақиқа, нафасро ором кунед",
  "Кашиши пушти рон — 30 сония ҳар пой",
  "Кашиши пеши рон (истода) — 30 сония ҳар пой",
  "Кашиши сина дар назди девор — 30 сония ҳар тараф",
  "Кашиши китф (дастро ба сина кашед) — 30 сония ҳар даст",
  "Ҳолати кӯдак (child's pose) — 45 сония, нафаси чуқур",
];

/* ------------------------------------------------------------------ */
/* Сохтани рӯз                                                           */
/* ------------------------------------------------------------------ */

function repsLabel(base: [number, number], bonus: number) {
  return `${base[0] + bonus}–${base[1] + bonus}`;
}

function toItem(pick: Chosen, p: TrainingProfile, ctx: PlanContext, sets: number, reps: string, rest: number, stageForWeights: number): PlanItem {
  const e = pick.ex;
  const stored = ctx.weights[e.id];
  const dumbbell = e.uses_weight && e.equipment === "dumbbell";
  const range = dumbbell ? exerciseRange(p.age, p.level, e) : null;
  let weight: number | null = null;
  if (e.uses_weight && stageForWeights > 1) {
    weight = stored?.weight_kg ?? (range ? range.min : null);
    if (weight != null && ctx.deload) weight = deloadWeight(weight);
  }
  return {
    exercise_id: e.id, slug: e.slug, name: e.name_tj, name_alt: e.name_alt, muscle_group: e.muscle_group,
    size: e.size, equipment: e.equipment, uses_weight: e.uses_weight && stageForWeights > 1, dumbbell: dumbbell && stageForWeights > 1,
    sets, reps, rest_sec: rest, weight_kg: weight, range: dumbbell && stageForWeights > 1 ? range : null,
    replaced_from: pick.replacedFrom ? pick.replacedFrom.name_tj : null,
    video_url: e.video_url, image_url: e.image_url,
  };
}

export function buildDayPlan(p: TrainingProfile, ctx: PlanContext, lib: LibExercise[], subs: LibSubstitute[]): DayPlan {
  const dow = isoDow(ctx.date);
  const focus = focusFor(p, dow);
  if (!focus) return { kind: "rest", date: ctx.date, message: REST_MESSAGE };

  const stage = Math.min(4, Math.max(1, p.stage));
  const week = weekNumber(ctx.date);
  const cut = ctx.fatigueCut ? 0.8 : 1;
  const mins = sectionMinutes(p.level, focus, stage, p.light);
  const scale = (m: number) => (m > 0 ? Math.max(5, Math.round((m * cut) / 5) * 5) : 0);

  // ---- машқҳо
  const ordinal = [...new Set(p.training_days)].sort((a, b) => a - b).indexOf(dow);
  const slots = focus === "light" || focus === "full" ? fullSlots(ordinal) : SLOTS[focus];
  const count = exerciseCount(stage, ctx.stageWeek, focus);
  // машқҳои ёрирасон ҳар ҳафта ва ҳар рӯз каме иваз мешаванд
  const picks = pickForSlots(slots, count, p, stage, week + ordinal, lib, subs);

  let format: PlanSection["format"] = "sets";
  let rounds: number | null = null;
  let note: string | null = null;
  let sets = 3;
  let base: [number, number] = [10, 12];
  let rest = 75;
  if (focus === "light") {
    sets = 2; base = [12, 15]; rest = 60; note = "Вазни сабук, бе шитоб";
  } else if (stage === 1) {
    sets = ctx.stageWeek <= 1 ? 2 : 3; base = [12, 15]; rest = 75; note = "Техникаро омӯзед. Истироҳат 60–90 сония";
  } else if (stage === 2) {
    sets = 3; base = [10, 12]; rest = 75; note = "Истироҳат 60–90 сония";
  } else if (stage === 3) {
    format = "circuit"; rounds = ctx.stageWeek <= 3 ? 3 : 4; sets = rounds; rest = 20;
    note = "Машқҳо пай дар пай: 40 сония кор, 20 сония истироҳат. Пас аз давр 1–2 дақиқа истироҳат";
  } else {
    sets = 4; base = [8, 12]; rest = 90; note = "Вазни вазнинтар, истироҳат 90 сония";
  }
  if (ctx.fatigueCut) {
    if (format === "circuit" && rounds) { rounds = Math.max(2, rounds - 1); sets = rounds; }
    else sets = Math.max(2, sets - 1);
  }

  const items = picks.map((pk) => {
    const e = pk.ex;
    const bonus = ctx.weights[e.id]?.reps_bonus ?? 0;
    let reps: string;
    if (format === "circuit") reps = "40 с кор / 20 с истироҳат";
    else if (HOLD_SLUGS.has(e.slug)) reps = `${30 + bonus * 5}–${45 + bonus * 5} с`;
    else reps = repsLabel(base, e.uses_weight && stage > 1 ? 0 : bonus);
    return toItem(pk, p, ctx, sets, reps, rest, stage);
  });

  const sections: PlanSection[] = [
    { key: "warmup", title: "Гармкунӣ", minutes: scale(mins.warmup), format: "steps", rounds: null, note: null, steps: warmupSteps(p), items: [] },
    { key: "main", title: "Машқҳо", minutes: scale(mins.main), format, rounds, note, steps: [], items },
  ];

  // ---- HIIT
  if (mins.hiit > 0) {
    const equip = availableEquipment(p);
    const pool = lib
      .filter((e) => e.category === "hiit" && LEVEL_ORDER[e.level] <= LEVEL_ORDER[p.level] && equip.has(e.equipment)
        && !stressesPain(e, p.pain_areas))
      .sort((a, b) => a.slug.localeCompare(b.slug));
    if (pool.length) {
      const chosen = [0, 1, 2].map((i) => pool[(week + i) % pool.length]).filter((e, i, a) => a.indexOf(e) === i);
      const hm = scale(mins.hiit);
      const r = Math.max(2, Math.floor((hm * 60) / (chosen.length * 60)));
      sections.push({
        key: "hiit", title: "HIIT", minutes: hm, format: "interval", rounds: r,
        note: `30 сония бо ҳадди имкон, 30 сония истироҳат. ${r} давр`, steps: [],
        items: chosen.map((e) => toItem({ ex: e, replacedFrom: null }, p, ctx, r, "30 с кор / 30 с истироҳат", 30, stage)),
      });
    } else {
      mins.cardio += mins.hiit;
    }
  }

  // ---- кардио
  const cardioPool = lib
    .filter((e) => e.category === "cardio" && !e.high_impact && availableEquipment(p).has(e.equipment))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  const gymCardio = cardioPool.filter((e) => e.equipment === "gym");
  const cardio = (p.location === "gym" && gymCardio.length ? gymCardio : cardioPool)[week % Math.max(1, (p.location === "gym" && gymCardio.length ? gymCardio : cardioPool).length)];
  const cm = scale(mins.cardio);
  sections.push({
    key: "cardio", title: level0Cardio(p.level, focus), minutes: cm, format: "steady", rounds: null,
    note: "Суръат: нафас тез, аммо гап зада метавонед", steps: [],
    items: cardio ? [toItem({ ex: cardio, replacedFrom: null }, p, ctx, 1, `${cm} дақиқа`, 0, stage)] : [],
  });
  sections.push({ key: "cooldown", title: "Кашиш", minutes: scale(mins.cooldown), format: "steps", rounds: null, note: null, steps: COOLDOWN_STEPS, items: [] });

  const total = sections.reduce((s, x) => s + x.minutes, 0);
  return {
    kind: "workout", date: ctx.date, focus, title: FOCUS_TITLE[focus], stage, level: p.level,
    minutes: total, deload: ctx.deload, fatigueCut: ctx.fatigueCut, light: p.light, sections,
  };
}

function level0Cardio(level: Level, focus: Focus) {
  if (focus === "light" || level === "beginner") return "Кардиои сабук";
  if (level === "advanced") return "Кардиои ором";
  return "Кардио";
}
