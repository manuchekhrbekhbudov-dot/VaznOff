import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createClient } from "../supabase/server";
import { createAdminClient } from "../supabase/admin";
import { ageFromBirthYear, bmi, needsLightProgram, todayISO, type Level } from "../health";
import {
  addDays, buildDayPlan, daysBetween, mustNotJump, weekKinds, type DayPlan, type LibExercise, type LibSubstitute,
  type Pain, type StoredWeight, type TrainingProfile, type Equipment,
} from "../training/plan";
import { inMemory } from "../memo";
import { healthUnknown, medicalFlags } from "../safety";
import { LIBRARY_CACHE, light } from "./library";
import { checkStage, isStopped, levelOfferAfter, shouldOfferDeload, lastMissed, weekMarks } from "../training/progress";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Китобхонаи машқҳо барои ҳама якхела аст, бинобар ин дар хотираи сервер мемонад: вагарна ҳар саҳифа
 * садҳо КБ аз база мегирифт. Дар он ҳеҷ чизи корбарон нест. Админ чизеро иваз кунад — libraryChanged(),
 * баъди миграция — худаш дар давоми 20 дақиқа.
 */
const loadLibrary = unstable_cache(async () => {
  const admin = createAdminClient();
  const [ex, subs] = await Promise.all([
    // «*»: то миграция ба база расад, сутунҳои нав набошанд ҳам, сайт кор мекунад
    admin.from("exercises").select("*").eq("active", true).order("id"),
    admin.from("exercise_substitutes").select("exercise_id, substitute_id, pain").order("id"),
  ]);
  // хато дар хотира нигоҳ дошта намешавад
  if (ex.error || subs.error) throw new Error(ex.error?.message ?? subs.error?.message);
  // машқи бе манбаъ (verified = false) ба мизоҷ нишон дода намешавад; RLS ҳам ҳаминро мекунад
  const exercises = ex.data.filter((e) => e.verified !== false).map((e) => light({ ...e, met: e.met == null ? null : Number(e.met) }));
  return { exercises: exercises as (LibExercise & { technique: string })[], substitutes: subs.data as LibSubstitute[] };
}, ["library-2"], LIBRARY_CACHE);
export const getLibrary = cache(inMemory(loadLibrary));

/** Ҳамаи маълумоте, ки барои тренировкаи мизоҷ лозим аст */
export async function loadTrainingState(userId: string, supabase?: Supabase) {
  const db = supabase ?? (await createClient());
  const today = todayISO();
  const { data: cp } = await db.from("client_profiles").select("*").eq("user_id", userId).single();
  if (!cp) return null;

  const [{ data: lastWeight }, { data: workouts }, { data: weights }] = await Promise.all([
    db.from("effective_weights").select("weight").eq("client_id", userId).order("log_date", { ascending: false }).limit(1).maybeSingle(),
    db.from("workouts").select("id, workout_date, status, fatigue, started_at, finished_at, plan")
      .eq("client_id", userId).gte("workout_date", addDays(today, -120)).order("workout_date", { ascending: false }),
    db.from("exercise_weights").select("exercise_id, weight_kg, reps_bonus").eq("client_id", userId),
  ]);

  const age = ageFromBirthYear(cp.birth_year);
  const weight = lastWeight ? Number(lastWeight.weight) : Number(cp.start_weight);
  const nowBmi = bmi(weight, Number(cp.height_cm));
  const light = needsLightProgram({
    age, bmi: nowBmi, heart: cp.health_heart, bp: cp.health_bp, diabetes: cp.health_diabetes, joint: cp.health_joint,
  });
  const pain = cp.pain_areas as Pain[];
  const profile: TrainingProfile = {
    sex: cp.sex ?? "male", age, level: cp.level as Level, stage: cp.stage, location: cp.train_location,
    home_equipment: cp.home_equipment as Equipment[], pain_areas: pain, light,
    no_jump: mustNotJump({ bmi: nowBmi, pain_areas: pain, light }), weight_kg: weight,
    training_days: cp.training_days,
  };

  const list = workouts ?? [];
  const doneDates = list.filter((w) => w.status === "done").map((w) => w.workout_date);
  const stoppedDates = list.filter((w) => w.status !== "done" && isStopped(w.plan)).map((w) => w.workout_date);
  const lastDone = list.find((w) => w.status === "done");
  const startDate = cp.created_at.slice(0, 10);
  const todayRow = list.find((w) => w.workout_date === today) ?? null;
  const weightMap: Record<number, StoredWeight> = {};
  for (const w of weights ?? []) {
    weightMap[w.exercise_id] = { weight_kg: w.weight_kg == null ? null : Number(w.weight_kg), reps_bonus: w.reps_bonus };
  }
  const deload = !!cp.deload_until && daysBetween(today, cp.deload_until) >= 0;
  const stageWeek = Math.max(1, Math.floor(daysBetween(cp.stage_started_on, today) / 7) + 1);
  const weightTestActive = !!cp.weight_test_started_on && daysBetween(cp.weight_test_started_on, today) < 7;

  return {
    cp, profile, today, startDate, doneDates, todayRow, weightMap, deload, stageWeek, weightTestActive,
    /** бо ин ҳолатҳо нақшаи машқ дода намешавад: «Аввал ба духтур» */
    medical: medicalFlags(cp),
    askHealth: healthUnknown(cp),
    lastFatigueHigh: lastDone?.fatigue === "high",
    stageCheck: checkStage({ stage: cp.stage, stageStartedOn: cp.stage_started_on, today, days: cp.training_days, doneDates }),
    week: weekMarks({ today, days: cp.training_days, doneDates, stoppedDates, startDate, kinds: weekKinds(cp.training_days, cp.stage) }),
    missed: lastMissed({ today, days: cp.training_days, doneDates, stoppedDates, startDate, kinds: weekKinds(cp.training_days, cp.stage) }),
    deloadOffer: shouldOfferDeload({
      today, lastActivity: lastDone?.workout_date ?? startDate, deloadUntil: cp.deload_until, offeredOn: cp.deload_offered_on,
    }),
  };
}

export type TrainingState = NonNullable<Awaited<ReturnType<typeof loadTrainingState>>>;

/** Нақшаи имрӯз: агар тренировка оғоз шуда бошад — нусхаи нигоҳдошта, вагарна нав сохта мешавад */
export async function todayPlan(state: TrainingState): Promise<DayPlan> {
  if (state.todayRow && state.todayRow.plan && (state.todayRow.plan as { kind?: string }).kind) {
    return state.todayRow.plan as DayPlan;
  }
  const lib = await getLibrary();
  return buildDayPlan(state.profile, {
    date: state.today, stageWeek: state.stageWeek, weights: state.weightMap,
    deload: state.deload, fatigueCut: state.lastFatigueHigh,
  }, lib.exercises, lib.substitutes);
}

/**
 * Агар мӯҳлати марҳила гузашта бошад ва 80% иҷро шуда бошад — ба марҳилаи навбатӣ мегузарад.
 * Бармегардонад: оё марҳила иваз шуд.
 */
export async function syncStage(state: TrainingState, supabase?: Supabase): Promise<boolean> {
  if (!state.stageCheck.advance) return false;
  const db = supabase ?? (await createClient());
  const oldStage = state.cp.stage;
  const offer = levelOfferAfter(oldStage, state.cp.level as Level);
  const { error } = await db.from("client_profiles").update({
    stage: oldStage + 1, stage_started_on: state.today, level_offer: offer ?? state.cp.level_offer,
  }).eq("user_id", state.cp.user_id).eq("stage", oldStage);
  if (error) return false;
  // паёми система — танҳо сервер менависад
  await createAdminClient().from("notifications").insert({
    user_id: state.cp.user_id, kind: "stage_up",
    title: `Табрик! Марҳилаи ${oldStage + 1}`,
    body: `Шумо ${state.stageCheck.percent}% тренировкаҳоро иҷро кардед ва ба марҳилаи навбатӣ гузаштед.`,
  });
  return true;
}
