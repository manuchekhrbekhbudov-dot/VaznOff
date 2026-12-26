/**
 * Сохтани тренировкаи як рӯз.
 * Ҳафта: 3 рӯз қувва + 20 дақиқа кардио, 2 рӯз 45 дақиқа роҳгардии тез ё велосипед, 2 рӯз истироҳати фаъол.
 * Навомӯз 2 ҳафтаи аввал: танҳо 3 рӯз, 20–30 дақиқа.
 * Аввал бехатарӣ (дард, BMI аз 30 боло: бе ҷаҳиш, берпи ва ресмон), баъд сарфи калория (MET), баъд навбат.
 * Функсияи тоза: ба база ё вақт вобаста нест, ҳамаи маълумот ворид карда мешавад.
 */
import type { Level, Sex } from "../health";
import { homeEquipmentFor } from "../labels";
import { deloadWeight, exerciseRange, type Range } from "./dumbbell";
import { MET_STRETCH, MET_WARMUP, activeSeconds, kcalOf } from "./energy";
import { CARDIO_DAY_MINUTES, INTRO_CARDIO_MINUTES, weekKinds, type DayKind } from "./week";

export { weekKinds, type DayKind };

export type Pain = "knee" | "back" | "shoulder";
export type Equipment = "gym" | "dumbbell" | "kettlebell" | "band" | "pullup_bar" | "rope" | "bike" | "none";

export type LibExercise = {
  id: number;
  slug: string;
  name_tj: string;
  name_alt: string | null;
  muscle_group: "legs" | "chest" | "back" | "shoulders" | "arms" | "core" | "full_body";
  category: "strength" | "core" | "cardio" | "hiit" | "stretch" | "balance";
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
  /** 2024 Compendium of Physical Activities; то миграция ба база расад, набуда метавонад */
  met?: number | null;
  muscles?: string | null;
  mistake?: string | null;
  easy_variant?: string | null;
  home_variant?: string | null;
  /**
   * Дар барномаи худкор: all — ҳама ҷо, extra — танҳо машқи ёрирасон (машқи асосии мизоҷ иваз намешавад),
   * none — танҳо дар китобхона (кашиш, мувозинат, машқҳои барқарорсозӣ, варзиш). Холӣ — ҳамчун all.
   */
  plan_use?: string | null;
  /** такрор барои ҳар пой ё ҳар даст */
  each_side?: boolean | null;
  /** чӣ қадар иҷро кардан: «10–12», «30 с», «20 дақиқа». Холӣ — қоидаи умумӣ */
  dose_sets?: number | null;
  dose_reps?: string | null;
  source_name?: string | null;
  source_url?: string | null;
};
export type LibSubstitute = { exercise_id: number; substitute_id: number; pain: Pain | null };

export type TrainingProfile = {
  sex: Sex;
  age: number;
  level: Level;
  stage: number; // 1–4
  location: "gym" | "home";
  home_equipment: Equipment[];
  pain_areas: Pain[];
  light: boolean; // барномаи сабук (саломатӣ / синну сол / BMI): бе HIIT
  no_jump: boolean; // BMI аз 30, дарди зону ё миён: бе ҷаҳиш
  weight_kg: number; // барои ≈ ккал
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
  // майдонҳои нав: нақшаҳои кӯҳнаи нигоҳдошта онҳоро надоранд
  each_side?: boolean;
  muscles?: string | null;
  met?: number | null;
  kcal?: number | null; // ≈, танҳо вақти кор, бе истироҳат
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
  kcal?: number | null;
};

/** light — танҳо дар нақшаҳои кӯҳнаи нигоҳдошта */
export type Focus = "full" | "upper" | "lower" | "cardio" | "light";

export type DayPlan =
  /** stopped — мизоҷ тренировкаро бо «Ҳолам бад шуд» қатъ кард: имрӯз дигар машқ нест */
  | { kind: "rest"; date: string; message: string; stopped?: true }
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
      no_jump?: boolean;
      kcal?: number | null;
      sections: PlanSection[];
    };

export const REST_MESSAGE = "Истироҳати фаъол: 30 дақиқа пиёдагардии ором ё кашиш";

export const STOPPED_MESSAGE = "Имрӯз дигар машқ накунед. Агар ҳолатон беҳтар нашавад, ба духтур равед.";

export const STAGE_NAMES: Record<number, string> = { 1: "Оғоз", 2: "Асос", 3: "Шиддат", 4: "Пешрафта" };
export const STAGE_WEEKS: Record<number, number | null> = { 1: 2, 2: 4, 3: 6, 4: null };
export const FOCUS_TITLE: Record<Focus, string> = {
  full: "Тамоми бадан",
  upper: "Боло: сина, пушт, китф, даст",
  lower: "Поён: пой ва шикам",
  cardio: "Кардио",
  light: "Тренировкаи сабук",
};

const LEVEL_ORDER: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };
const HOLD_SLUGS = new Set(["plank", "side_plank", "wall_sit"]);
/** Такрор барои ҳар тараф: ҳар пой ё ҳар даст (машқҳои нав инро дар база доранд: each_side) */
const EACH_SIDE = new Set(["lunge_bw", "lunge_db", "step_up", "db_row_one_arm", "side_plank"]);

/** Такрор барои ҳар тараф ҳисоб мешавад? Дар кори аз рӯи вақт (даврӣ, HIIT) вақт аллакай умумӣ аст. */
export function isStepEachSide(e: Pick<LibExercise, "slug" | "each_side">, reps: string): boolean {
  return (!!e.each_side || EACH_SIDE.has(e.slug)) && !/кор/.test(reps);
}

/** Машқи нигоҳдорӣ (планка, кашиш): ба ҷои такрор сония, [аз, то]. null — машқ бо такрор */
export function holdSeconds(e: Pick<LibExercise, "slug" | "dose_reps">): [number, number] | null {
  const m = e.dose_reps?.match(/^(\d+)(?:–(\d+))? с$/);
  if (m) return [Number(m[1]), Number(m[2] ?? m[1])];
  return HOLD_SLUGS.has(e.slug) ? [30, 45] : null;
}
const holdLabel = ([a, b]: [number, number]) => (a === b ? `${a} с` : `${a}–${b} с`);

/** Чӣ қадар иҷро кардан, агар машқ дар барномаи имрӯз набошад (саҳифаи машқ дар китобхона) */
export function defaultDose(e: Pick<LibExercise, "slug" | "category" | "dose_sets" | "dose_reps">): { sets: number; reps: string; rest: number } {
  const hold = holdSeconds(e);
  const [sets, reps, rest] = ({
    cardio: [1, "20 дақиқа", 60], hiit: [3, "30 с кор / 30 с истироҳат", 75],
    stretch: [2, holdLabel([30, 30]), 15], balance: [3, "10", 30], strength: [3, "10–12", 75], core: [3, "10–12", 75],
  } as const)[e.category];
  return { sets: e.dose_sets ?? sets, reps: e.dose_reps ?? (hold ? holdLabel(hold) : reps), rest };
}

/** «Иваз кардан»: аз такрор ба сония ва баръакс (планка ↔ кранч). Кори аз рӯи вақт (давра, HIIT, кардио) ҳамон мемонад */
export function swapReps(oldReps: string, sub: Pick<LibExercise, "slug" | "dose_reps">): string {
  if (/кор|дақиқа/.test(oldReps)) return oldReps;
  const hold = holdSeconds(sub);
  if (hold) return holdLabel(hold);
  return / с$/.test(oldReps) ? "10–12" : oldReps;
}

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
/* Самти рӯз                                                            */
/* ------------------------------------------------------------------ */

const prevDow = (d: number) => (d === 1 ? 7 : d - 1);
const nextDow = (d: number) => (d === 7 ? 1 : d + 1);

/**
 * Самти тренировка. Ду рӯз пай дар пай як гурӯҳи мушак машқ карда намешавад:
 * агар рӯзҳои қувва ҳамсоя бошанд, поён ва боло навбат мегиранд.
 */
export function focusFor(p: Pick<TrainingProfile, "training_days" | "stage">, dow: number): Focus | null {
  const kinds = weekKinds(p.training_days, p.stage);
  if (kinds[dow] === "rest") return null;
  if (kinds[dow] === "cardio") return "cardio";
  const strong = (d: number) => kinds[d] === "strength";
  if (strong(prevDow(dow)) || strong(nextDow(dow))) {
    let start = dow;
    for (let guard = 0; strong(prevDow(start)) && guard < 7; guard++) start = prevDow(start);
    let pos = 0;
    for (let d = start; d !== dow; d = nextDow(d)) pos++;
    return pos % 2 === 0 ? "lower" : "upper";
  }
  if (p.stage < 4) return "full";
  // марҳилаи 4: боло, поён ва тамоми бадан — ҳар гурӯҳ дар ҳафта 2 бор
  const alone = [1, 2, 3, 4, 5, 6, 7].filter((d) => strong(d) && !strong(prevDow(d)) && !strong(nextDow(d)));
  return alone.length < 3 ? "full" : (["upper", "lower", "full"] as const)[alone.indexOf(dow) % 3];
}

/* ------------------------------------------------------------------ */
/* Бехатарӣ                                                             */
/* ------------------------------------------------------------------ */

/** Ҷаҳиш, берпи ва ресмон манъ: BMI аз 30, дарди зону ё миён, барномаи сабук */
export function mustNotJump(o: { bmi: number; pain_areas: readonly Pain[]; light: boolean }): boolean {
  return o.bmi >= 30 || o.light || o.pain_areas.includes("knee") || o.pain_areas.includes("back");
}

function stressesPain(e: Pick<LibExercise, "stresses">, pains: readonly Pain[]) {
  return e.stresses.some((s) => pains.includes(s));
}

/** Оё машқ барои ҳамин одам безарар аст (дард ва ҷаҳиш). Дар нақша, иваз ва саҳифаи машқ истифода мешавад. */
export function isSafeFor(p: Pick<TrainingProfile, "pain_areas" | "no_jump" | "light">, e: Pick<LibExercise, "stresses" | "high_impact" | "category">): boolean {
  if (stressesPain(e, p.pain_areas)) return false;
  if (p.light && e.category === "hiit") return false;
  if (p.no_jump) {
    if (e.high_impact) return false;
    // кардиое, ки зонуро вазнин бор мекунад (зинапоя), ҳам не: роҳгардӣ, роҳ ба боло, велосипед, эллипсоид
    if (e.category !== "strength" && e.stresses.includes("knee")) return false;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Интихоби машқҳо                                                       */
/* ------------------------------------------------------------------ */

type Match = (e: LibExercise) => boolean;
/** match: агар барои шарти якум машқ набошад, шарти навбатӣ */
type Slot = { core?: boolean; match: Match[] };

const legs = (...patterns: LibExercise["pattern"][]): Match => (e) => e.muscle_group === "legs" && patterns.includes(e.pattern);
const group = (g: LibExercise["muscle_group"], pattern?: LibExercise["pattern"]): Match => (e) =>
  e.muscle_group === g && (!pattern || e.pattern === pattern);
const coreEx: Match = (e) => e.muscle_group === "core" && e.category === "core";

const SLOTS: Record<"upper" | "lower", Slot[]> = {
  upper: [
    { core: true, match: [group("chest", "push")] },
    { core: true, match: [group("back", "pull"), group("back")] },
    { match: [group("shoulders")] },
    { match: [(e) => e.muscle_group === "chest" || e.muscle_group === "back"] },
    { match: [group("arms", "pull"), group("arms")] },
    { match: [group("arms", "push"), coreEx] },
    { match: [coreEx] },
    { match: [group("shoulders")] },
  ],
  lower: [
    { core: true, match: [legs("squat")] },
    { match: [legs("hinge")] },
    { match: [legs("lunge")] },
    { match: [coreEx] },
    { match: [legs("other", "hinge", "squat")] },
    { match: [coreEx] },
    { match: [legs("lunge", "squat")] },
  ],
};

/**
 * Тамоми бадан: аввал мушакҳои калон (пой, сина, пушт), онҳо бештар энергия сарф мекунанд.
 * Ҷойи навбатӣ китф ё даст аст (аз рӯи тартиби рӯз), то дар ҳафта ҳамаи гурӯҳҳо машқ карда шаванд.
 */
function fullSlots(ordinal: number, sex: Sex): Slot[] {
  const a = ordinal % 2 === 0 ? "shoulders" : "arms";
  const b = ordinal % 2 === 0 ? "arms" : "shoulders";
  const lower: Match = legs("hinge", "lunge");
  // Зан: рӯз дар миён ҷойи панҷум низ ба пой ва сурин меравад, китф ва даст рӯзи дигар мемонад
  const [fifth, sixth] = sex === "female" && ordinal % 2 === 0 ? [[lower], [group(a), lower]] : [[group(a), lower], [lower]];
  return [
    { core: true, match: [legs("squat")] },
    { core: true, match: [group("chest", "push")] },
    { core: true, match: [group("back", "pull"), group("back")] },
    { match: [coreEx] },
    { match: fifth },
    { match: sixth },
    { match: [group(b), coreEx] },
    { match: [coreEx] },
  ];
}

export function availableEquipment(p: Pick<TrainingProfile, "sex" | "location" | "home_equipment">): Set<Equipment> {
  if (p.location === "gym") return new Set<Equipment>(["gym", "dumbbell", "kettlebell", "band", "pullup_bar", "rope", "none"]);
  const own: readonly Equipment[] = homeEquipmentFor(p.sex);
  return new Set<Equipment>(["none", ...p.home_equipment.filter((e) => own.includes(e))]);
}

/** Афзалият: марҳилаи 1 — бе вазн; 2–3 — гантел; 4 дар зал — дастгоҳ ё гантел */
function preference(e: LibExercise, stage: number): number {
  if (stage === 1) return 0;
  if (e.equipment === "dumbbell") return stage === 4 ? 1 : 0;
  if (e.equipment === "gym") return stage === 4 ? 0 : 2;
  if (e.equipment === "band") return 3;
  return 4;
}

type Chosen = { ex: LibExercise; replacedFrom: LibExercise | null };

function pickForSlots(
  slots: Slot[], count: number, p: TrainingProfile, stage: number, rotation: number,
  lib: LibExercise[], subs: LibSubstitute[],
): Chosen[] {
  const equip = availableEquipment(p);
  const allowed = (e: LibExercise) =>
    (e.category === "strength" || e.category === "core") && e.plan_use !== "none" &&
    LEVEL_ORDER[e.level] <= LEVEL_ORDER[p.level] &&
    equip.has(e.equipment) &&
    !(p.no_jump && e.high_impact) &&
    (stage !== 1 || e.equipment === "none" || e.equipment === "pullup_bar");

  const byId = new Map(lib.map((e) => [e.id, e]));
  const used = new Set<number>();
  const picks: Chosen[] = [];

  for (const slot of slots) {
    if (picks.length >= count) break;
    const free = slot.match.map((m) => lib.filter((e) => allowed(e) && m(e) && !used.has(e.id))).find((x) => x.length) ?? [];
    // ҷойи машқи асосӣ: машқҳои ёрирасон танҳо вақте, ки дигар машқ нест
    const main = slot.core ? free.filter((e) => e.plan_use !== "extra") : [];
    const pool = main.length ? main : free;
    if (pool.length === 0) continue;
    // беҳтаринҳо аз рӯи афзалият
    const best = Math.min(...pool.map((e) => preference(e, stage)));
    const tier = pool.filter((e) => preference(e, stage) === best).sort((a, b) => a.slug.localeCompare(b.slug));
    let chosen: LibExercise;
    if (slot.core) {
      // машқҳои асосӣ ҳар ҳафта мемонанд, то пешрафти вазн дида шавад
      const lifts = tier.filter((e) => e.is_core_lift);
      chosen = (lifts.length ? lifts : tier)[0];
    } else {
      chosen = tier[rotation % tier.length];
    }

    let replacedFrom: LibExercise | null = null;
    if (!isSafeFor(p, chosen)) {
      const candidates = subs
        .filter((s) => s.exercise_id === chosen.id && (s.pain === null || p.pain_areas.includes(s.pain)))
        .sort((a, b) => (a.pain === null ? 1 : 0) - (b.pain === null ? 1 : 0))
        .map((s) => byId.get(s.substitute_id))
        .filter((e): e is LibExercise => !!e && allowed(e) && !used.has(e.id) && isSafeFor(p, e));
      const sub = candidates[0] ?? pool.find((e) => isSafeFor(p, e));
      if (!sub) continue; // барои ин ҷой машқи бехатар нест
      replacedFrom = chosen;
      chosen = sub;
    }
    used.add(chosen.id);
    picks.push({ ex: chosen, replacedFrom });
  }
  return picks;
}

/** Ин кардиоҳо 20 дақиқа пай дар пай намешаванд: танҳо 30 сония кор / 30 сония истироҳат */
const INTERVAL_SLUGS = new Set(["jump_rope", "jumping_jack", "stair_climb"]);
/** Рӯзи кардио: роҳгардии тез ё велосипед */
const CARDIO_DAY_SLUGS = ["brisk_walk", "bike_outdoor", "stationary_bike"];
/** Аз чанд машқи серсарф навбат ба навбат интихоб мешавад: танҳо аз рӯи MET интихоб кардан дуруст нест */
const TOP_BY_MET = 3;

const byMet = (a: LibExercise, b: LibExercise) => (b.met ?? 0) - (a.met ?? 0) || a.slug.localeCompare(b.slug);

function cardioFor(p: TrainingProfile, lib: LibExercise[], rotation: number): LibExercise | null {
  const equip = availableEquipment(p);
  const pool = lib.filter((e) => e.category === "cardio" && e.plan_use !== "none" && !INTERVAL_SLUGS.has(e.slug) && equip.has(e.equipment)
    && LEVEL_ORDER[e.level] <= LEVEL_ORDER[p.level] && isSafeFor(p, e));
  const gym = pool.filter((e) => e.equipment === "gym");
  const top = (p.location === "gym" && gym.length ? gym : pool).sort(byMet).slice(0, TOP_BY_MET);
  return top.length ? top[rotation % top.length] : null;
}

function hiitFor(p: TrainingProfile, lib: LibExercise[], rotation: number): LibExercise[] {
  if (p.light) return [];
  const equip = availableEquipment(p);
  const pool = lib.filter((e) => (e.category === "hiit" || INTERVAL_SLUGS.has(e.slug)) && e.plan_use !== "none" && equip.has(e.equipment)
    && LEVEL_ORDER[e.level] <= LEVEL_ORDER[p.level] && isSafeFor(p, e)).sort(byMet);
  if (pool.length < 2) return [];
  return [0, 1, 2].map((i) => pool[(rotation + i) % pool.length]).filter((e, i, a) => a.indexOf(e) === i);
}

/* ------------------------------------------------------------------ */
/* Гармкунӣ ва кашиш                                                     */
/* ------------------------------------------------------------------ */

/** Қадамҳои гармкунӣ (бо дарди зону — «кӯпрук аз кос» ба ҷойи «нишасту хез»). short: 5 дақиқа барои 2 ҳафтаи аввал */
export function warmupSteps(p: Pick<TrainingProfile, "pain_areas">, short = false): string[] {
  const knee = p.pain_areas.includes("knee");
  const move = knee ? "Кӯпрук аз кос (хобида)" : "Нишасту хези бе вазн, оҳиста";
  if (short) {
    return [
      "Қадамзании ҷойгир ё пиёдагардии тез — 2 дақиқа",
      "Чархзании гардан, китф ва дастҳо — 1 дақиқа",
      "Чархзании кос, зону ва буғуми пой — 1 дақиқа",
      `${move} — 1 × 10`,
    ];
  }
  return [
    "Қадамзании ҷойгир ё пиёдагардии тез — 3 дақиқа",
    "Чархзании гардан, китф ва дастҳо — 1 дақиқа",
    "Чархзании кос, зону ва буғуми пой — 1 дақиқа",
    `${move} — 2 × 10`,
    "Тела додан аз девор — 2 × 10",
    "Тоб додани пойҳо ба пеш ва ба паҳлу — 1 дақиқа",
  ];
}

export const COOLDOWN_STEPS = [
  "Қадамзании ором — 1 дақиқа, нафасро ором кунед",
  "Кашиши пушти рон — 30 сония ҳар пой",
  "Кашиши пеши рон (истода) — 30 сония ҳар пой",
  "Кашиши сина дар назди девор — 30 сония ҳар тараф",
  "Кашиши китф (дастро ба сина кашед) — 30 сония ҳар даст",
  "Ҳолати кӯдак — 30 сония, нафаси чуқур",
];

/* ------------------------------------------------------------------ */
/* Сохтани рӯз                                                           */
/* ------------------------------------------------------------------ */

function repsLabel(base: [number, number], bonus: number) {
  return `${base[0] + bonus}–${base[1] + bonus}`;
}

function toItem(pick: Chosen, p: TrainingProfile, ctx: PlanContext, sets: number, reps: string, rest: number, stage: number): PlanItem {
  const e = pick.ex;
  const stored = ctx.weights[e.id];
  const dumbbell = e.uses_weight && e.equipment === "dumbbell";
  const range = dumbbell ? exerciseRange(p.age, p.level, e, p.sex) : null;
  let weight: number | null = null;
  if (e.uses_weight && stage > 1) {
    weight = stored?.weight_kg ?? (range ? range.min : null);
    if (weight != null && ctx.deload) weight = deloadWeight(weight);
  }
  const eachSide = isStepEachSide(e, reps);
  return {
    exercise_id: e.id, slug: e.slug, name: e.name_tj, name_alt: e.name_alt, muscle_group: e.muscle_group,
    size: e.size, equipment: e.equipment, uses_weight: e.uses_weight && stage > 1, dumbbell: dumbbell && stage > 1,
    sets, reps, rest_sec: rest, weight_kg: weight, range: dumbbell && stage > 1 ? range : null,
    replaced_from: pick.replacedFrom ? pick.replacedFrom.name_tj : null,
    video_url: e.video_url, image_url: e.image_url,
    each_side: eachSide, muscles: e.muscles ?? null, met: e.met ?? null,
    kcal: kcalOf(e.met, p.weight_kg, activeSeconds(sets, reps, eachSide)),
  };
}

const round5 = (m: number) => Math.max(5, Math.round(m / 5) * 5);
const sum = (xs: (number | null | undefined)[]) => xs.reduce<number>((s, x) => s + (x ?? 0), 0);

/** Вақти қисми асосӣ: кор ва истироҳати ҳамаи сетҳо (рақами воқеӣ, на навишта) */
function setsMinutes(items: PlanItem[]): number {
  return sum(items.map((i) => activeSeconds(i.sets, i.reps, i.each_side) + i.sets * i.rest_sec)) / 60;
}

export function buildDayPlan(p: TrainingProfile, ctx: PlanContext, lib: LibExercise[], subs: LibSubstitute[]): DayPlan {
  const dow = isoDow(ctx.date);
  const focus = focusFor(p, dow);
  if (!focus) return { kind: "rest", date: ctx.date, message: REST_MESSAGE };

  const stage = Math.min(4, Math.max(1, p.stage));
  const week = weekNumber(ctx.date);
  const cut = ctx.fatigueCut ? 0.8 : 1;
  const kinds = weekKinds(p.training_days, stage);
  const sections: PlanSection[] = [];
  const done = (): DayPlan => ({
    kind: "workout", date: ctx.date, focus, title: FOCUS_TITLE[focus], stage, level: p.level,
    minutes: sum(sections.map((s) => s.minutes)), deload: ctx.deload, fatigueCut: ctx.fatigueCut, light: p.light, no_jump: p.no_jump,
    kcal: sections.some((s) => s.kcal) ? sum(sections.map((s) => s.kcal)) : null, sections,
  });

  // ---- рӯзи кардио: роҳгардии тез ё велосипед (45 дақиқа, дар марҳилаи 1 — 25)
  if (focus === "cardio") {
    const days = [1, 2, 3, 4, 5, 6, 7].filter((d) => kinds[d] === "cardio");
    const equip = availableEquipment(p);
    const pool = CARDIO_DAY_SLUGS.map((s) => lib.find((e) => e.slug === s))
      .filter((e): e is LibExercise => !!e && equip.has(e.equipment) && isSafeFor(p, e));
    const minutes = round5((stage === 1 ? INTRO_CARDIO_MINUTES : CARDIO_DAY_MINUTES) * cut);
    const ex = pool[days.indexOf(dow) % Math.max(1, pool.length)];
    if (!ex) return { kind: "rest", date: ctx.date, message: REST_MESSAGE };
    const item = toItem({ ex, replacedFrom: null }, p, ctx, 1, `${minutes} дақиқа`, 0, stage);
    sections.push({
      key: "cardio", title: "Кардио", minutes, format: "steady", rounds: null, kcal: item.kcal,
      note: "5 дақиқаи аввал ва 5 дақиқаи охир оҳиста. Суръат: нафас тез, вале гап зада метавонед.", steps: [], items: [item],
    });
    return done();
  }

  // ---- рӯзи қувва
  const strong = [1, 2, 3, 4, 5, 6, 7].filter((d) => kinds[d] === "strength");
  const ordinal = strong.indexOf(dow);
  const intro = stage === 1;

  let format: PlanSection["format"] = "sets";
  let rounds: number | null = null;
  let note: string;
  let count: number;
  let sets: number;
  let base: [number, number];
  let rest: number;
  if (intro) {
    count = ctx.stageWeek <= 1 ? 4 : 5; sets = 2; base = [12, 15]; rest = 60;
    note = "Техникаро омӯзед. Истироҳат 60 сония";
  } else if (stage === 2) {
    count = p.level === "beginner" ? 5 : 6; sets = 3; base = [10, 12]; rest = 75;
    note = "Истироҳат 60–90 сония";
  } else if (stage === 3) {
    format = "circuit"; rounds = ctx.stageWeek <= 3 ? 3 : 4; count = p.level === "beginner" ? 6 : 7; sets = rounds; base = [10, 12]; rest = 20;
    note = "Машқҳо пай дар пай: 40 сония кор, 20 сония истироҳат. Пас аз давр 1–2 дақиқа истироҳат";
  } else {
    count = 6; sets = 4; base = [8, 12]; rest = 90;
    note = "Вазни вазнинтар, истироҳат 90 сония";
  }
  if (ctx.fatigueCut) {
    if (format === "circuit" && rounds) { rounds = Math.max(2, rounds - 1); sets = rounds; }
    else if (intro) count -= 1;
    else sets -= 1;
  }

  // машқҳои ёрирасон ҳар ҳафта ва ҳар рӯз каме иваз мешаванд
  const slots = focus === "upper" || focus === "lower" ? SLOTS[focus] : fullSlots(ordinal, p.sex);
  const picks = pickForSlots(slots, count, p, stage, week + ordinal, lib, subs);
  const items = picks.map((pk, i) => {
    const e = pk.ex;
    const bonus = ctx.weights[e.id]?.reps_bonus ?? 0;
    // марҳилаи 4: ду машқи асосӣ бо 4 сет, боқимонда бо 3
    const n = stage === 4 && i >= 2 ? Math.max(2, sets - 1) : sets;
    let reps: string;
    const hold = holdSeconds(e);
    if (format === "circuit") reps = "40 с кор / 20 с истироҳат";
    else if (hold) {
      const from = Math.max(10, hold[0] + bonus * 5);
      reps = `${from}–${Math.max(from + 5, hold[1] + bonus * 5)} с`;
    }
    else reps = repsLabel(base, e.uses_weight && stage > 1 ? 0 : bonus);
    return toItem(pk, p, ctx, n, reps, rest, stage);
  });
  const mainMin = format === "circuit" ? (items.length * 60 * (rounds ?? 3) + 90 * ((rounds ?? 3) - 1)) / 60 : setsMinutes(items);

  const warmMin = intro ? 5 : 10;
  const coolMin = 5;
  sections.push({
    key: "warmup", title: "Гармкунӣ", minutes: warmMin, format: "steps", rounds: null, note: null,
    steps: warmupSteps(p, intro), items: [], kcal: kcalOf(MET_WARMUP, p.weight_kg, warmMin * 60),
  });
  sections.push({
    key: "main", title: "Машқҳо", minutes: round5(mainMin), format, rounds, note, steps: [], items, kcal: sum(items.map((i) => i.kcal)) || null,
  });

  // ---- 20 дақиқа кардио; аз марҳилаи 4 (пешрафта: аз марҳилаи 3) нисфаш HIIT, на ду рӯз пай дар пай
  if (!intro) {
    let steady = 20;
    const wantsHiit = (stage === 4 || (stage === 3 && p.level === "advanced")) && kinds[prevDow(dow)] !== "strength";
    const hiit = wantsHiit ? hiitFor(p, lib, week + ordinal) : [];
    if (hiit.length) {
      const hm = round5(10 * cut);
      steady = 10;
      const r = Math.max(2, Math.floor(hm / hiit.length));
      const hItems = hiit.map((e) => toItem({ ex: e, replacedFrom: null }, p, ctx, r, "30 с кор / 30 с истироҳат", 30, stage));
      sections.push({
        key: "hiit", title: "HIIT", minutes: hm, format: "interval", rounds: r,
        note: `30 сония тез, 30 сония истироҳат. ${r} давр. Агар сар чарх занад ё сина дард кунад, фавран қатъ кунед.`, steps: [],
        items: hItems, kcal: sum(hItems.map((i) => i.kcal)) || null,
      });
    }
    const ex = cardioFor(p, lib, week + ordinal);
    if (ex) {
      const minutes = round5(steady * cut);
      const item = toItem({ ex, replacedFrom: null }, p, ctx, 1, `${minutes} дақиқа`, 0, stage);
      sections.push({
        key: "cardio", title: "Кардио", minutes, format: "steady", rounds: null, kcal: item.kcal,
        note: "Суръат: нафас тез, вале гап зада метавонед.", steps: [], items: [item],
      });
    }
  }
  sections.push({
    key: "cooldown", title: "Кашиш", minutes: coolMin, format: "steps", rounds: null, note: null, steps: COOLDOWN_STEPS, items: [],
    kcal: kcalOf(MET_STRETCH, p.weight_kg, coolMin * 60),
  });
  return done();
}
