import "server-only";
import { createClient } from "../supabase/server";
import { ageFromBirthYear, bmi, estimateGoal, needsLightProgram, riskReasons, weeklyGoalPct } from "../health";

export async function getClientProfile(userId: string) {
  const supabase = await createClient();
  const { data: cp } = await supabase.from("client_profiles")
    .select("*, city:cities(name), gym:gyms(name, approved)")
    .eq("user_id", userId).maybeSingle();
  if (!cp) return null;
  const { data: last } = await supabase.from("effective_weights").select("weight, log_date")
    .eq("client_id", userId).order("log_date", { ascending: false }).limit(1).maybeSingle();
  const age = ageFromBirthYear(cp.birth_year);
  const currentWeight = last ? Number(last.weight) : Number(cp.start_weight);
  const height = Number(cp.height_cm);
  const currentBmi = bmi(currentWeight, height);
  const health = { heart: cp.health_heart, bp: cp.health_bp, diabetes: cp.health_diabetes, joint: cp.health_joint };
  return {
    ...cp,
    age,
    currentWeight,
    currentBmi,
    weeklyPct: weeklyGoalPct(currentBmi, cp.weekly_goal_pct == null ? null : Number(cp.weekly_goal_pct)),
    eta: estimateGoal({
      startKg: currentWeight, goalKg: Number(cp.goal_weight), heightCm: height,
      trainerPct: cp.weekly_goal_pct == null ? null : Number(cp.weekly_goal_pct),
    }),
    risks: riskReasons({ age, bmi: currentBmi, ...health }),
    lightProgram: needsLightProgram({ age, bmi: currentBmi, ...health }),
  };
}
