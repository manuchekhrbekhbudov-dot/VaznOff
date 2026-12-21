"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
const uuid = z.string().uuid();

const numText = (label: string, min: number, max: number, unit: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(",", "."))) : v),
    z.number({ error: `${label}: рақам нависед` })
      .refine((n) => Number.isFinite(n), `${label}: рақам нависед`)
      .min(min, `${label}: на камтар аз ${min} ${unit}`)
      .max(max, `${label}: на зиёда аз ${max} ${unit}`),
  );

// ================================================================ мизоҷ: «Тренер дорам»
export type FoundTrainer = { id: string; full_name: string; city: string | null };

export async function findTrainerByCode(code: string): Promise<{ ok: true; trainer: FoundTrainer } | { ok: false; error: string }> {
  await requireUser(["client"]);
  const c = String(code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(c)) return { ok: false, error: "Рамзро дуруст нависед (ҳарф ва рақамҳои лотинӣ)" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("find_trainer_by_code", { p_code: c });
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (!data?.length) return { ok: false, error: "Бо ин рамз тренер ёфт нашуд. Рамзро аз тренер боз пурсед." };
  return { ok: true, trainer: data[0] };
}

export async function requestTrainer(trainerId: string): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!uuid.safeParse(trainerId).success) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: open } = await supabase.from("trainer_clients").select("id, status")
    .eq("client_id", user.id).in("status", ["pending", "active"]).maybeSingle();
  if (open) return { ok: false, error: open.status === "active" ? "Шумо аллакай тренер доред. Аввал онро бекор кунед." : "Дархости шумо аллакай фиристода шудааст — интизор шавед ё онро бекор кунед." };
  const { error } = await supabase.from("trainer_clients").insert({ trainer_id: trainerId, client_id: user.id, status: "pending" });
  if (error) return { ok: false, error: error.code === "23503" ? "Тренер ёфт нашуд" : GENERIC_ERROR };
  revalidatePath("/profile/trainer");
  return { ok: true, message: "Дархост фиристода шуд ✅ Вақте тренер тасдиқ кунад, ӯ маълумоти шуморо мебинад." };
}

/** Мизоҷ дархост ё тренерашро бекор мекунад (таърихи маълумот нигоҳ дошта мешавад) */
export async function endMyTrainer(): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("trainer_clients").update({ status: "ended" })
    .eq("client_id", user.id).in("status", ["pending", "active"]).select("id");
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/profile/trainer");
  revalidatePath("/home");
  return { ok: true, message: "Бекор карда шуд" };
}

// ================================================================ тренер
async function assertMyClient(clientId: string) {
  const user = await requireUser(["trainer"]);
  if (!uuid.safeParse(clientId).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("trainer_clients").select("id")
    .eq("trainer_id", user.id).eq("client_id", clientId).eq("status", "active").maybeSingle();
  return data ? { user, supabase } : null;
}

export async function respondRequest(linkId: number, accept: boolean): Promise<ActionResult> {
  const user = await requireUser(["trainer"]);
  if (!Number.isInteger(linkId) || linkId <= 0) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.from("trainer_clients").update({ status: accept ? "active" : "rejected" })
    .eq("id", linkId).eq("trainer_id", user.id).eq("status", "pending").select("id");
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/trainer");
  return { ok: true, message: accept ? "Мизоҷ қабул шуд ✅" : "Дархост рад шуд" };
}

export async function removeClient(clientId: string): Promise<ActionResult> {
  const ctx = await assertMyClient(clientId);
  if (!ctx) return { ok: false, error: "Ин мизоҷ дар рӯйхати шумо нест" };
  const { error } = await ctx.supabase.from("trainer_clients").update({ status: "ended" })
    .eq("trainer_id", ctx.user.id).eq("client_id", clientId).eq("status", "active");
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/trainer");
  return { ok: true, message: "Мизоҷ аз рӯйхат хориҷ шуд" };
}

const weightSchema = z.object({ kg: numText("Вазн", 30, 300, "кг") });
export async function trainerLogWeight(clientId: string, input: z.input<typeof weightSchema>): Promise<ActionResult> {
  const ctx = await assertMyClient(clientId);
  if (!ctx) return { ok: false, error: "Ин мизоҷ дар рӯйхати шумо нест" };
  const parsed = weightSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const { error } = await ctx.supabase.from("weight_logs").upsert(
    { client_id: clientId, log_date: todayISO(), weight: Math.round(parsed.data.kg * 10) / 10, by_trainer: true, entered_by: ctx.user.id },
    { onConflict: "client_id,log_date,by_trainer" },
  );
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/clients/${clientId}`);
  return { ok: true, message: "Вазн нигоҳ дошта шуд ✅ (вазни тренер асосӣ ҳисоб мешавад)" };
}

const goalSchema = z.object({
  pct: z.union([z.literal("auto"), numText("Мақсади ҳафтаина", 0.5, 1.5, "%")]),
  level: z.enum(["beginner", "intermediate", "advanced"], { error: "Сатҳро интихоб кунед" }),
});
export async function trainerSetPlan(clientId: string, input: z.input<typeof goalSchema>): Promise<ActionResult> {
  const ctx = await assertMyClient(clientId);
  if (!ctx) return { ok: false, error: "Ин мизоҷ дар рӯйхати шумо нест" };
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const pct = parsed.data.pct === "auto" ? null : Math.round(Number(parsed.data.pct) * 10) / 10;
  const { error } = await ctx.supabase.from("client_profiles")
    .update({ weekly_goal_pct: pct, level: parsed.data.level }).eq("user_id", clientId);
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/clients/${clientId}`);
  return { ok: true, message: "Нигоҳ дошта шуд ✅ Норми калория ва барнома худкор аз нав ҳисоб мешаванд." };
}

const commentSchema = z.object({ text: z.string().trim().max(500, "Шарҳ хеле дароз аст (то 500 аломат)") });
export async function commentFood(logId: number, input: z.input<typeof commentSchema>): Promise<ActionResult> {
  await requireUser(["trainer"]);
  if (!Number.isInteger(logId) || logId <= 0) return { ok: false, error: GENERIC_ERROR };
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("food_logs")
    .update({ trainer_comment: parsed.data.text || null }).eq("id", logId).select("client_id");
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/clients/${data[0].client_id}`);
  return { ok: true, message: parsed.data.text ? "Шарҳ нигоҳ дошта шуд 💬" : "Шарҳ нест карда шуд" };
}
