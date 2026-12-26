"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { defaultDays, type Level } from "@/lib/health";
import { getLibrary, loadTrainingState, syncStage, todayPlan } from "@/lib/data/training";
import { notify } from "@/lib/data/notify";
import { formatPhone } from "@/lib/phone";
import { addDays, isSafeFor, isStepEachSide, swapReps, STOPPED_MESSAGE, type DayPlan, type PlanItem } from "@/lib/training/plan";
import { activeSeconds, kcalOf } from "@/lib/training/energy";
import { DOCTOR_FIRST, DOCTOR_FIRST_TEXT } from "@/lib/safety";
import { adjustDays, isStopped } from "@/lib/training/progress";
import { MAX_TRAINING_DAYS, MIN_TRAINING_DAYS } from "@/lib/training/week";
import {
  exerciseRange, MAX_KG, MIN_KG, nextRepsBonus, nextWeight, undoRating, weightWarning, WARNING_TEXT, type Rating,
} from "@/lib/training/dumbbell";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
type WorkoutPlan = Extract<DayPlan, { kind: "workout" }>;

function refresh() {
  revalidatePath("/home");
  revalidatePath("/workout");
}

async function clientState() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const state = await loadTrainingState(user.id, supabase);
  return { user, supabase, state };
}

function findItem(plan: WorkoutPlan, exerciseId: number): PlanItem | null {
  // нақшаи қатъшуда («Ҳолам бад шуд») қисм надорад
  for (const s of plan.sections ?? []) for (const i of s.items) if (i.exercise_id === exerciseId) return i;
  return null;
}

/** Оғози тренировкаи имрӯз: нақша нигоҳ дошта мешавад, то дар давоми рӯз иваз нашавад */
export async function startWorkout(): Promise<ActionResult> {
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  // база ҳам ҳаминро манъ мекунад (триггери workouts_medical)
  if (state.medical.length) return { ok: false, error: `${DOCTOR_FIRST}. ${DOCTOR_FIRST_TEXT}` };
  if (state.todayRow?.status === "done") return { ok: false, error: "Тренировкаи имрӯз аллакай тамом шудааст" };
  if (state.todayRow?.started_at) {
    refresh();
    return { ok: true };
  }
  const plan = await todayPlan(state);
  if (plan.kind !== "workout") return { ok: false, error: "Имрӯз рӯзи истироҳат аст" };

  const row = {
    client_id: user.id, workout_date: state.today, status: "planned" as const,
    plan, minutes_planned: plan.minutes, started_at: new Date().toISOString(),
  };
  const { error } = state.todayRow
    ? await supabase.from("workouts").update({ plan, minutes_planned: plan.minutes, started_at: row.started_at }).eq("id", state.todayRow.id)
    : await supabase.from("workouts").insert(row);
  if (error) return { ok: false, error: GENERIC_ERROR };

  // ҳафтаи санҷиши вазни гантел — бори аввал, ки гантел дар барнома пайдо мешавад
  const hasDumbbell = plan.sections.some((s) => s.items.some((i) => i.dumbbell));
  if (hasDumbbell && !state.cp.weight_test_started_on) {
    await supabase.from("client_profiles").update({ weight_test_started_on: state.today }).eq("user_id", user.id);
  }
  refresh();
  return { ok: true };
}

const completeSchema = z.object({
  workoutId: z.number().int().positive(),
  exerciseId: z.number().int().positive(),
  weight: z.number().min(MIN_KG).max(MAX_KG).nullable(),
  rating: z.enum(["easy", "ok", "hard"]).nullable(),
  failedTest: z.boolean().default(false),
});

type Db = Awaited<ReturnType<typeof createClient>>;
type State = NonNullable<Awaited<ReturnType<typeof loadTrainingState>>>;

/** Як машқро қайд мекунад ва вазн ё такрори навбатиро ҳисоб мекунад. Матни натиҷа ё null (хато). */
async function saveItem(o: {
  supabase: Db; state: State; userId: string; workoutId: number; plan: WorkoutPlan; item: PlanItem;
  weight: number | null; rating: Rating | null; was: Rating | null | undefined; failedTest: boolean;
}): Promise<string | null> {
  const { supabase, state, userId, workoutId, plan, item, weight, rating, was, failedTest } = o;
  const id = item.exercise_id;
  const { error } = await supabase.from("exercise_logs").upsert({
    client_id: userId, workout_id: workoutId, exercise_id: id, log_date: state.today,
    weight_kg: item.uses_weight ? weight : null, sets: item.sets, reps: item.reps, rating, failed_test: failedTest,
  }, { onConflict: "workout_id,exercise_id" });
  if (error) return null;

  // Вазн ё такрори навбатӣ. Дар ҳафтаи сабук вазни асосӣ иваз намешавад.
  const isMain = plan.sections.find((s) => s.key === "main")?.items.some((i) => i.exercise_id === id);
  if (!rating || !isMain || state.deload) return "Қайд шуд";
  const stored = state.weightMap[id];
  if (item.uses_weight) {
    if (weight == null) return "Қайд шуд";
    const next = nextWeight(weight, rating, state.profile.age, item, state.profile.sex, failedTest);
    await supabase.from("exercise_weights").upsert({ client_id: userId, exercise_id: id, weight_kg: next, reps_bonus: stored?.reps_bonus ?? 0, set_by: "auto" });
    const warn = item.range ? weightWarning(next, item.range) : null;
    const text = next > weight ? `Офарин! Дафъаи навбатӣ: ${next} кг`
      : next < weight ? `Дафъаи навбатӣ вазн камтар: ${next} кг` : `Дафъаи навбатӣ ҳамин вазн: ${next} кг`;
    return warn ? `${text}. ${WARNING_TEXT.above_norm}` : text;
  }
  const before = undoRating(stored?.reps_bonus ?? 0, was);
  const bonus = nextRepsBonus(before, rating);
  await supabase.from("exercise_weights").upsert({ client_id: userId, exercise_id: id, weight_kg: null, reps_bonus: bonus, set_by: "auto" });
  return bonus > before ? "Офарин! Дафъаи навбатӣ +2 такрор" : bonus < before ? "Дафъаи навбатӣ 2 такрор камтар" : "Қайд шуд";
}

/** Тренировкаи имрӯзаи худи мизоҷ */
async function openWorkout(supabase: Db, state: State, workoutId: number): Promise<{ plan: WorkoutPlan; rated: Map<number, Rating | null> } | { error: string }> {
  const { data: w } = await supabase.from("workouts").select("id, workout_date, status, plan, exercise_logs(exercise_id, rating)").eq("id", workoutId).single();
  const plan = w?.plan as DayPlan | null | undefined;
  if (!w || w.workout_date !== state.today || plan?.kind !== "workout") return { error: "Танҳо тренировкаи имрӯзро қайд кардан мумкин аст" };
  return { plan, rated: new Map(w.exercise_logs.map((l) => [l.exercise_id, l.rating as Rating | null])) };
}

/** «Иҷро кардам» + «Осон / Мӯътадил / Душвор» → вазни навбатӣ худкор */
export async function completeExercise(input: z.input<typeof completeSchema>): Promise<ActionResult> {
  const parsed = completeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Маълумот нодуруст аст" };
  const { workoutId, exerciseId, weight, rating, failedTest } = parsed.data;
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const w = await openWorkout(supabase, state, workoutId);
  if ("error" in w) return { ok: false, error: w.error };
  const item = findItem(w.plan, exerciseId);
  if (!item) return { ok: false, error: "Машқ дар нақшаи имрӯз нест" };
  const message = await saveItem({ supabase, state, userId: user.id, workoutId, plan: w.plan, item, weight, rating, was: w.rated.get(exerciseId), failedTest });
  if (message == null) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message };
}

const circuitSchema = z.object({
  workoutId: z.number().int().positive(),
  section: z.enum(["main", "hiit"]),
  rating: z.enum(["easy", "ok", "hard"]).nullable(),
});

/** Давра (circuit) ё HIIT тамом шуд: ҳамаи машқҳои он якбора қайд мешаванд, вазнҳо аз нақша */
export async function completeCircuit(input: z.input<typeof circuitSchema>): Promise<ActionResult> {
  const parsed = circuitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Маълумот нодуруст аст" };
  const { workoutId, section, rating } = parsed.data;
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const w = await openWorkout(supabase, state, workoutId);
  if ("error" in w) return { ok: false, error: w.error };
  const items = w.plan.sections.find((s) => s.key === section)?.items ?? [];
  if (!items.length) return { ok: false, error: "Машқ дар нақшаи имрӯз нест" };
  const done = await Promise.all(items.map((item) =>
    saveItem({ supabase, state, userId: user.id, workoutId, plan: w.plan, item, weight: item.weight_kg, rating, was: w.rated.get(item.exercise_id), failedTest: false })));
  refresh();
  if (done.some((m) => m == null)) return { ok: false, error: GENERIC_ERROR };
  return { ok: true, message: rating === "easy" ? "Офарин! Дафъаи навбатӣ каме душвортар мешавад" : rating === "hard" ? "Дафъаи навбатӣ каме осонтар мешавад" : "Қайд шуд" };
}

/** Мизоҷ вазнро бо дасти худ иваз мекунад */
export async function setExerciseWeight(workoutId: number, exerciseId: number, weight: number): Promise<ActionResult> {
  if (!Number.isFinite(weight) || weight < MIN_KG || weight > MAX_KG) {
    return { ok: false, error: `Вазн бояд аз ${MIN_KG} то ${MAX_KG} кг бошад` };
  }
  const w8 = Math.round(weight * 2) / 2;
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const { data: w } = await supabase.from("workouts").select("id, workout_date, plan").eq("id", workoutId).single();
  if (!w || w.workout_date !== state.today) return { ok: false, error: GENERIC_ERROR };
  const plan = w.plan as WorkoutPlan;
  const item = findItem(plan, exerciseId);
  if (!item || !item.uses_weight) return { ok: false, error: GENERIC_ERROR };
  item.weight_kg = w8;
  const { error } = await supabase.from("workouts").update({ plan }).eq("id", workoutId);
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (!state.deload) {
    await supabase.from("exercise_weights").upsert({
      client_id: user.id, exercise_id: exerciseId, weight_kg: w8,
      reps_bonus: state.weightMap[exerciseId]?.reps_bonus ?? 0, set_by: "client",
    });
  }
  refresh();
  return { ok: true, message: `Вазн: ${w8} кг` };
}

/** Иваз кардани машқ ба машқи ивазкунанда (масалан ҳангоми дард) */
export async function swapExercise(workoutId: number, exerciseId: number, substituteId: number): Promise<ActionResult> {
  const { supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const { data: w } = await supabase.from("workouts").select("id, workout_date, status, plan").eq("id", workoutId).single();
  if (!w || w.workout_date !== state.today || w.status === "done") return { ok: false, error: GENERIC_ERROR };
  const lib = await getLibrary();
  const allowed = lib.substitutes.some((s) => s.exercise_id === exerciseId && s.substitute_id === substituteId);
  const sub = lib.exercises.find((e) => e.id === substituteId);
  if (!allowed || !sub) return { ok: false, error: "Ин машқ ивазкунанда нест" };
  if (!isSafeFor(state.profile, sub)) return { ok: false, error: "Ин машқ барои шумо мувофиқ нест: бо дард ё BMI аз 30 боло ҷаҳиш мумкин нест" };
  const plan = w.plan as WorkoutPlan;
  const done: ActionResult = { ok: true, message: `Иваз шуд: ${sub.name_tj}` };
  const there = findItem(plan, substituteId);
  if (!findItem(plan, exerciseId)) {
    if (!there) return { ok: false, error: GENERIC_ERROR };
    refresh(); // дархости такрорӣ: машқ аллакай иваз шудааст
    return done;
  }
  if (there) return { ok: false, error: "Ин машқ аллакай дар нақша ҳаст" };

  for (const s of plan.sections) {
    const idx = s.items.findIndex((i) => i.exercise_id === exerciseId);
    if (idx < 0) continue;
    const old = s.items[idx];
    const dumbbell = sub.uses_weight && sub.equipment === "dumbbell" && old.uses_weight;
    const range = dumbbell ? exerciseRange(state.profile.age, state.profile.level, sub, state.profile.sex) : null;
    const usesWeight = sub.uses_weight && plan.stage > 1;
    const reps = swapReps(old.reps, sub);
    const eachSide = isStepEachSide(sub, reps);
    s.items[idx] = {
      ...old, reps,
      exercise_id: sub.id, slug: sub.slug, name: sub.name_tj, name_alt: sub.name_alt, muscle_group: sub.muscle_group,
      size: sub.size, equipment: sub.equipment, uses_weight: usesWeight, dumbbell: dumbbell && plan.stage > 1,
      weight_kg: usesWeight ? (state.weightMap[sub.id]?.weight_kg ?? range?.min ?? null) : null,
      range: dumbbell && plan.stage > 1 ? range : null,
      replaced_from: old.replaced_from ?? old.name, video_url: sub.video_url, image_url: sub.image_url,
      each_side: eachSide, muscles: sub.muscles ?? null, met: sub.met ?? null,
      kcal: kcalOf(sub.met, state.profile.weight_kg, activeSeconds(old.sets, reps, eachSide)),
    };
    s.kcal = s.items.reduce((n, i) => n + (i.kcal ?? 0), 0) || null;
    plan.kcal = plan.sections.reduce((n, x) => n + (x.kcal ?? 0), 0) || null;
    const { error } = await supabase.from("workouts").update({ plan }).eq("id", workoutId);
    if (error) return { ok: false, error: GENERIC_ERROR };
    refresh();
    return done;
  }
  return { ok: false, error: GENERIC_ERROR };
}

/** «Ҳолам бад шуд»: тренировкаи имрӯз қатъ, ҳафтаи оянда вазнҳо 20% камтар, тренер хабар мегирад */
export async function stopFeelingBad(workoutId: number): Promise<ActionResult> {
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  if (state.todayRow?.id === workoutId && isStopped(state.todayRow.plan)) {
    refresh(); // дархости такрорӣ: тренер аллакай хабар гирифт
    return { ok: true };
  }
  const w = await openWorkout(supabase, state, workoutId);
  if ("error" in w) return { ok: false, error: w.error };
  const plan: DayPlan = { kind: "rest", date: state.today, message: STOPPED_MESSAGE, stopped: true };
  const { error } = await supabase.from("workouts").update({ plan }).eq("id", workoutId);
  if (error) return { ok: false, error: GENERIC_ERROR };
  const [{ data: link }] = await Promise.all([
    supabase.from("trainer_clients").select("trainer_id").eq("client_id", user.id).eq("status", "active").maybeSingle(),
    supabase.from("client_profiles").update({ deload_until: addDays(state.today, 7), deload_offered_on: state.today }).eq("user_id", user.id),
  ]);
  if (link) {
    await notify({
      user_id: link.trainer_id, kind: "client_feel_bad", title: "Ҳоли мизоҷ бад шуд",
      body: `${user.full_name} тренировкаро қатъ кард. Ба ӯ занг занед: ${formatPhone(user.phone)}`, data: { client_id: user.id },
    });
  }
  refresh();
  return { ok: true };
}

/** «Тренировка тамом шуд» + «Чӣ қадар хаста шудед?» */
export async function finishWorkout(workoutId: number, fatigue: "low" | "medium" | "high"): Promise<ActionResult> {
  if (!["low", "medium", "high"].includes(fatigue)) return { ok: false, error: GENERIC_ERROR };
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const w = await openWorkout(supabase, state, workoutId);
  if ("error" in w) return { ok: false, error: w.error };
  const { error } = await supabase.from("workouts")
    .update({ status: "done", fatigue, finished_at: new Date().toISOString() }).eq("id", workoutId);
  if (error) return { ok: false, error: GENERIC_ERROR };
  const fresh = await loadTrainingState(user.id, supabase);
  const stageUp = fresh ? await syncStage(fresh, supabase) : false;
  refresh();
  let message = "Офарин! Тренировка тамом шуд.";
  if (fatigue === "high") message += " Тренировкаи навбатӣ 20% кӯтоҳтар мешавад.";
  if (stageUp) message += " Шумо ба марҳилаи нав гузаштед!";
  return { ok: true, message };
}

/** Пешниҳоди баланд кардани сатҳ: мизоҷ тасдиқ ё рад мекунад */
export async function answerLevelOffer(accept: boolean): Promise<ActionResult> {
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  if (!state.cp.level_offer) {
    refresh(); // ҷавоб аллакай дода шудааст
    return { ok: true };
  }
  if (!accept) {
    await supabase.from("client_profiles").update({ level_offer: null }).eq("user_id", user.id);
    refresh();
    return { ok: true, message: "Хуб, сатҳ ҳамин хел мемонад" };
  }
  const level = state.cp.level_offer as Level;
  // рӯзҳоро худи мизоҷ интихоб кардааст: онҳо мемонанд
  const days = adjustDays(state.cp.training_days, Math.min(MAX_TRAINING_DAYS, Math.max(MIN_TRAINING_DAYS, state.cp.training_days.length)), defaultDays(level));
  const { error } = await supabase.from("client_profiles")
    .update({ level, level_offer: null, training_days: days }).eq("user_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  // вазни гантел ба диапазони сатҳи нав мерасад
  const lib = await getLibrary();
  for (const [id, w] of Object.entries(state.weightMap)) {
    const ex = lib.exercises.find((e) => e.id === Number(id));
    if (!ex || ex.equipment !== "dumbbell" || w.weight_kg == null) continue;
    const r = exerciseRange(state.profile.age, level, ex, state.profile.sex);
    if (w.weight_kg < r.min) {
      await supabase.from("exercise_weights").update({ weight_kg: r.min, set_by: "auto" })
        .eq("client_id", user.id).eq("exercise_id", ex.id);
    }
  }
  refresh();
  revalidatePath("/profile");
  return { ok: true, message: "Сатҳ баланд шуд! Рӯзҳо ҳамон мемонанд, онҳоро дар профил иваз кардан мумкин аст." };
}

/** Пас аз 2 ҳафта танаффус: ҳафтаи сабук (вазн 20% камтар) */
export async function answerDeload(accept: boolean): Promise<ActionResult> {
  const { user, supabase, state } = await clientState();
  if (!state) return { ok: false, error: GENERIC_ERROR };
  const { error } = await supabase.from("client_profiles").update({
    deload_offered_on: state.today, deload_until: accept ? addDays(state.today, 6) : state.cp.deload_until,
  }).eq("user_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: accept ? "Ин ҳафта вазн 20% камтар аст" : "Хуб, барномаи муқаррарӣ" };
}

export async function markNotificationRead(id: number): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/home");
  revalidatePath("/trainer");
  return { ok: true };
}
