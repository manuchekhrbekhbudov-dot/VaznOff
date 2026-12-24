import "server-only";
import { createClient } from "../supabase/server";
import { ageFromBirthYear, bmi, needsLightProgram, riskReasons, todayISO, type Sex } from "../health";
import { dailyTargets, estimateGoal, weeklyLossKg } from "../energy";
import { healthUnknown, medicalFlags, minGoalKg } from "../safety";
import { paceOf } from "../pace";
import { activityDays } from "@/lib/training/week";
import { keepOf } from "../keep";
import { mondayOf } from "../nutrition";
import type { WeightPoint } from "../progress";

/**
 * Профили мизоҷ бо ҳамаи ҳисобҳо. Норми калория, сафеда ва иловаи бехатарӣ танҳо дар ҳамин ҷо
 * ҳисоб мешаванд, то ҳамаи саҳифаҳо як рақамро нишон диҳанд.
 */
export async function getClientProfile(userId: string) {
  const supabase = await createClient();
  const [{ data: cp }, { data: rows }] = await Promise.all([
    supabase.from("client_profiles").select("*, city:cities(name), gym:gyms(name, approved)").eq("user_id", userId).maybeSingle(),
    supabase.from("effective_weights").select("weight, log_date").eq("client_id", userId).order("log_date"),
  ]);
  if (!cp) return null;
  const today = todayISO();
  const startDate = cp.created_at.slice(0, 10);
  const startKg = Number(cp.start_weight);
  const logged = (rows ?? []).flatMap((w) => (w.log_date && w.weight != null ? [{ date: w.log_date, kg: Number(w.weight) }] : []));
  const weights: WeightPoint[] = [
    { date: startDate, kg: logged.find((w) => w.date === startDate)?.kg ?? startKg },
    ...logged.filter((w) => w.date > startDate),
  ];

  const age = ageFromBirthYear(cp.birth_year);
  const currentWeight = logged.length ? logged[logged.length - 1].kg : startKg;
  const height = Number(cp.height_cm);
  const currentBmi = bmi(currentWeight, height);
  // мақсади кӯҳнаи аз ҳад кам (то қоидаи BMI 18,5) дар ҳисоб истифода намешавад
  const minGoal = minGoalKg(height);
  const goalKg = Math.max(Number(cp.goal_weight), minGoal);
  const trainerPct = cp.weekly_goal_pct == null ? null : Number(cp.weekly_goal_pct);
  // то миграция ба база расад, сутун нест: ҳамаи мизоҷони пешина мард буданд
  const sex: Sex = cp.sex ?? "male";
  const base = { sex, heightCm: height, age, trainingDays: activityDays(cp.training_days, cp.stage), goalKg, trainerPct, maintenance: cp.mode === "maintenance" };

  const pace = paceOf(weights, today);
  // баъди расидан ба мақсад камбуд нест, то вазн аз доира боло наравад
  const keep = keepOf(weights, goalKg, startKg);
  const targets = dailyTargets({ ...base, weightKg: currentWeight, bonus: pace.bonus, maintenance: base.maintenance || !!keep.since });
  // меню аз рӯи норми аввали ҳафта интихоб мешавад (ниг. buildWeekMenu)
  const monday = mondayOf(today);
  const atMonday = weights.filter((w) => w.date <= monday);
  const weekTargets = dailyTargets({
    ...base, weightKg: atMonday.length ? atMonday[atMonday.length - 1].kg : startKg, bonus: paceOf(atMonday, monday).bonus,
    maintenance: base.maintenance || !!keepOf(atMonday, goalKg, startKg).since,
  });
  const health = { heart: cp.health_heart, bp: cp.health_bp, diabetes: cp.health_diabetes, joint: cp.health_joint };
  return {
    ...cp,
    sex, age, startKg, startDate, currentWeight, currentBmi, weights, goalKg,
    /** вазн дар ҳамин ҳафта навишта шудааст */
    weighedThisWeek: logged.some((w) => w.date >= monday),
    goalRaised: goalKg > Number(cp.goal_weight),
    pace, keep, targets, weekTargets,
    weeklyKg: targets.maintenance ? 0 : weeklyLossKg(targets.deficit),
    eta: keep.since ? null : estimateGoal({ sex, startKg: currentWeight, goalKg, heightCm: height, age, trainingDays: activityDays(cp.training_days, cp.stage), trainerPct }),
    medical: medicalFlags(cp),
    askHealth: healthUnknown(cp),
    risks: riskReasons({ age, bmi: currentBmi, ...health }),
    lightProgram: needsLightProgram({ age, bmi: currentBmi, ...health }),
  };
}

export type ClientProfile = NonNullable<Awaited<ReturnType<typeof getClientProfile>>>;
