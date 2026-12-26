"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getClientProfile } from "@/lib/data/client";
import { getWeekMenu } from "@/lib/data/foods";
import { notify, notifyWeight } from "@/lib/data/notify";
import { todayISO } from "@/lib/health";
import { heavyReasons, heavyText } from "@/lib/heavy";
import { formatISODateTj } from "@/lib/labels";
import { MEALS, MEAL_LABEL, buildWeekMenu, foodHeavyReasons, indexFoods, mondayOf, timesInWeek, weeklyLimit, type Meal, type MenuPick } from "@/lib/nutrition";
import { addDays } from "@/lib/training/plan";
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
  const sent = "Дархост фиристода шуд. Вақте тренер тасдиқ кунад, ӯ маълумоти шуморо мебинад.";
  const { data: open } = await supabase.from("trainer_clients").select("id, status, trainer_id")
    .eq("client_id", user.id).in("status", ["pending", "active"]).maybeSingle();
  if (open) revalidatePath("/profile/trainer");
  // дархости такрорӣ ба ҳамон тренер
  if (open?.status === "pending" && open.trainer_id === trainerId) return { ok: true, message: sent };
  if (open) return { ok: false, error: open.status === "active" ? "Шумо аллакай тренер доред. Аввал онро бекор кунед." : "Дархости шумо аллакай фиристода шудааст — интизор шавед ё онро бекор кунед." };
  const { error } = await supabase.from("trainer_clients").insert({ trainer_id: trainerId, client_id: user.id, status: "pending" });
  if (error) return { ok: false, error: error.code === "23503" ? "Тренер ёфт нашуд" : GENERIC_ERROR };
  revalidatePath("/profile/trainer");
  return { ok: true, message: sent };
}

/** Мизоҷ дархост ё тренерашро бекор мекунад (таърихи маълумот нигоҳ дошта мешавад) */
export async function endMyTrainer(): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const { error } = await supabase.from("trainer_clients").update({ status: "ended" })
    .eq("client_id", user.id).in("status", ["pending", "active"]);
  if (error) return { ok: false, error: GENERIC_ERROR };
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
  const status = accept ? "active" : "rejected";
  const { data, error } = await supabase.from("trainer_clients").update({ status })
    .eq("id", linkId).eq("trainer_id", user.id).eq("status", "pending").select("id");
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (!data.length) {
    // мизоҷ дархостро бекор кард ё ин дархости такрорӣ аст
    const { data: now } = await supabase.from("trainer_clients").select("status").eq("id", linkId).eq("trainer_id", user.id).maybeSingle();
    revalidatePath("/trainer");
    if (now?.status !== status) return { ok: false, error: "Ин дархост дигар нест: мизоҷ онро бекор кард" };
  }
  revalidatePath("/trainer");
  return { ok: true, message: accept ? "Мизоҷ қабул шуд" : "Дархост рад шуд" };
}

export async function removeClient(clientId: string): Promise<ActionResult> {
  const user = await requireUser(["trainer"]);
  if (!uuid.safeParse(clientId).success) return { ok: false, error: GENERIC_ERROR };
  const { error } = await (await createClient()).from("trainer_clients").update({ status: "ended" })
    .eq("trainer_id", user.id).eq("client_id", clientId).eq("status", "active");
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
  await notifyWeight(clientId);
  revalidatePath(`/trainer/clients/${clientId}`);
  return { ok: true, message: "Вазн нигоҳ дошта шуд. Вазни тренер асосӣ ҳисоб мешавад." };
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
  return { ok: true, message: "Нигоҳ дошта шуд. Норми калория ва барнома худкор аз нав ҳисоб мешаванд." };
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
  return { ok: true, message: parsed.data.text ? "Шарҳ нигоҳ дошта шуд" : "Шарҳ нест карда шуд" };
}

// ================================================================ пешниҳоди хӯрок
const suggestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Рӯзро интихоб кунед"),
  meal: z.enum(MEALS as [Meal, ...Meal[]], { error: "Вақти хӯрокро интихоб кунед" }),
  food_id: z.number().int().positive().nullable(),
  name: z.string().trim().max(80, "Ном хеле дароз аст (то 80 аломат)").optional(),
  grams: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Грамм", 20, 3000, "г").optional()),
  kcal: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Калория", 1, 3000, "ккал").optional()),
  note: z.string().trim().max(200, "Эзоҳ хеле дароз аст (то 200 аломат)").optional(),
}).superRefine((v, ctx) => {
  if (v.food_id != null) return;
  if (!v.name || v.name.length < 2) ctx.addIssue({ code: "custom", path: ["name"], message: "Номи хӯрокро нависед" });
  if (v.grams == null) ctx.addIssue({ code: "custom", path: ["grams"], message: "Грамм: рақам нависед" });
  if (v.kcal == null) ctx.addIssue({ code: "custom", path: ["kcal"], message: "Калория: рақам нависед" });
});

/** Тренер хӯрок пешниҳод мекунад. Хӯроки вазнин қабул намешавад: ҳамон isHeavy(), ки барои менюи худкор. */
export async function suggestFood(clientId: string, input: z.input<typeof suggestSchema>): Promise<ActionResult> {
  const ctx = await assertMyClient(clientId);
  if (!ctx) return { ok: false, error: "Ин мизоҷ дар рӯйхати шумо нест" };
  const parsed = suggestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const today = todayISO();
  if (v.date < today || v.date > addDays(mondayOf(today), 13)) return { ok: false, error: "Рӯзро аз имрӯз то охири ҳафтаи оянда интихоб кунед" };
  const p = await getClientProfile(clientId);
  if (!p) return { ok: false, error: GENERIC_ERROR };
  if (p.medical.length) return { ok: false, error: "Ин мизоҷ аввал бояд ба духтур муроҷиат кунад: меню ва пешниҳоди хӯрок хомӯш аст." };

  const { foods, picks, week } = await getWeekMenu(clientId, p, v.date);
  let row: { food_id: number | null; custom_name: string | null; custom_kcal: number | null; grams: number | null };
  let name: string;
  if (v.food_id != null) {
    const food = foods.find((f) => f.id === v.food_id);
    if (!food || food.kcal_100 == null) return { ok: false, error: "Ин хӯрок ёфт нашуд" };
    const limit = weeklyLimit(food, indexFoods(foods));
    if (timesInWeek(week, food.id, { date: v.date, meal: v.meal }) >= limit) {
      return { ok: false, error: `«${food.name_tj}» дар ин ҳафта аллакай ${limit} бор ҳаст. Хӯроки дигарро интихоб кунед.` };
    }
    // ҳамон порцияе, ки мизоҷ мебинад: бо грамми тренер ё аз рӯи норма
    const pick: MenuPick = { date: v.date, meal: v.meal, food_id: food.id, custom_name: null, custom_kcal: null, grams: v.grams ?? null, set_by: "trainer", note: null };
    const trial = buildWeekMenu({ foods, date: v.date, targets: p.targets, basis: p.weekTargets, seed: clientId, picks: [...picks.filter((x) => x.date !== v.date || x.meal !== v.meal), pick] })
      .find((d) => d.date === v.date)!.meals.find((m) => m.meal === v.meal)!;
    const grams = v.grams ?? Number(food.portion_g);
    const reasons = trial.dish?.food_id === food.id ? [] : foodHeavyReasons(food, (Number(food.kcal_100) * grams) / 100, grams, p.targets.kcal, indexFoods(foods));
    if (reasons.length || trial.dish?.food_id !== food.id) {
      return { ok: false, error: `«${food.name_tj}» хӯроки вазнин аст: ${heavyText(reasons.length ? reasons : ["big"])}. Чизи сабуктарро интихоб кунед.` };
    }
    row = { food_id: food.id, custom_name: null, custom_kcal: null, grams: v.grams ?? null };
    name = food.name_tj;
  } else {
    const reasons = heavyReasons({ name: v.name!, kcal: v.kcal!, grams: v.grams! }, p.targets.kcal);
    if (reasons.length) return { ok: false, error: `«${v.name}» хӯроки вазнин аст: ${heavyText(reasons)}. Чизи сабуктарро пешниҳод кунед.` };
    row = { food_id: null, custom_name: v.name!, custom_kcal: v.kcal!, grams: v.grams! };
    name = v.name!;
  }
  const { error } = await createAdminClient().from("menu_picks").upsert({
    client_id: clientId, menu_date: v.date, meal: v.meal, ...row,
    set_by: "trainer", trainer_id: ctx.user.id, note: v.note || null, created_at: new Date().toISOString(),
  }, { onConflict: "client_id,menu_date,meal" });
  if (error) return { ok: false, error: GENERIC_ERROR };
  await notify({
    user_id: clientId, kind: "trainer_food", title: "Тренер хӯрок пешниҳод кард",
    body: `${v.date === today ? "Имрӯз" : formatISODateTj(v.date)}, ${MEAL_LABEL[v.meal].toLowerCase()}: ${name}.${v.note ? ` ${v.note}` : ""}`,
    data: { menu_date: v.date, meal: v.meal },
  });
  revalidatePath(`/trainer/clients/${clientId}`);
  return { ok: true, message: `Фиристода шуд: ${name}` };
}
