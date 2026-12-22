"use server";

import { z } from "zod";
import { revalidatePath, updateTag } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { currentYear, todayISO } from "@/lib/health";
import { normalizePhone } from "@/lib/phone";
import {
  bodySchema, fieldErrors, healthSchema, placeSchema, scheduleSchema, twoQuestionsSchema,
} from "@/lib/validation";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
/** PostgREST: чунин сутун дар база нест */
const UNKNOWN_COLUMN = "PGRST204";

const personalSchema = z.object({
  full_name: z.string().trim().min(2, "Ном ва насабро пурра нависед").max(80, "Ном хеле дароз аст"),
  phone2: z.string().optional(),
});

/** Номи ва рақами дуюм — барои ҳамаи нақшҳо */
export async function updatePersonal(input: z.input<typeof personalSchema>): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = personalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  let phone2: string | null = null;
  if (parsed.data.phone2 && parsed.data.phone2.replace(/\D/g, "") !== "") {
    phone2 = normalizePhone(parsed.data.phone2);
    if (!phone2) return { ok: false, error: "Рақами дуюм нодуруст аст", fields: { phone2: "Рақами дуюм нодуруст аст" } };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles")
    .update({ full_name: parsed.data.full_name, phone2 }).eq("id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  updateTag("reviews"); // ном дар зери отзыв
  revalidatePath("/", "layout");
  return { ok: true, message: "Нигоҳ дошта шуд" };
}

const clientProfileSchema = z.object({
  body: bodySchema,
  place: placeSchema,
  schedule: scheduleSchema,
  health: healthSchema,
  weigh_day: z.number().int().min(1).max(7),
});

const START_STAGE = { beginner: 1, intermediate: 2, advanced: 3 } as const;

/** Ҳамаи маълумоти профили мизоҷ */
export async function updateClientProfile(input: z.input<typeof clientProfileSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = clientProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const { body, place, schedule, health, weigh_day } = parsed.data;
  const supabase = await createClient();

  const { data: current } = await supabase.from("client_profiles")
    .select("*").eq("user_id", user.id).single();
  if (!current) return { ok: false, error: GENERIC_ERROR };

  let gymId: number | null = null;
  if (place.train_location === "gym") {
    if (place.gym_id) {
      gymId = place.gym_id;
    } else if (place.new_gym_name) {
      // зали нав тасдиқнашуда сохта мешавад; админ онро тасдиқ ё якҷоя мекунад
      const admin = createAdminClient();
      const name = place.new_gym_name.trim();
      const { data: list } = await admin.from("gyms").select("id, name, merged_into_id").eq("city_id", place.city_id);
      const same = list?.find((g) => g.name.trim().toLowerCase() === name.toLowerCase());
      if (same) gymId = same.merged_into_id ?? same.id;
      else {
        const { data: g, error } = await admin.from("gyms")
          .insert({ city_id: place.city_id, name, created_by: user.id }).select("id").single();
        if (error) return { ok: false, error: GENERIC_ERROR };
        gymId = g.id;
      }
    }
  }

  const levelChanged = current.level !== schedule.level;
  const changes = {
    birth_year: currentYear() - body.age,
    height_cm: body.height_cm,
    start_weight: body.start_weight,
    goal_weight: body.goal_weight,
    city_id: place.city_id,
    train_location: place.train_location,
    gym_id: gymId,
    home_equipment: place.train_location === "home" ? place.home_equipment : [],
    level: schedule.level,
    ...(levelChanged ? { stage: START_STAGE[schedule.level], stage_started_on: todayISO() } : {}),
    training_days: [...schedule.training_days].sort(),
    training_time: schedule.training_time,
    weigh_day,
    health_heart: health.health_heart,
    health_bp: health.health_bp,
    health_diabetes: health.health_diabetes,
    health_joint: health.health_joint,
    pain_areas: health.health_joint ? health.pain_areas : [],
    health_notes: health.health_notes || null,
  };
  let { error } = await supabase.from("client_profiles")
    .update({ ...changes, health_kidney: health.health_kidney, health_surgery: health.health_surgery }).eq("user_id", user.id);
  // то миграция ба база расад, ин ду сутун нест
  if (error?.code === UNKNOWN_COLUMN) ({ error } = await supabase.from("client_profiles").update(changes).eq("user_id", user.id));
  if (error) return { ok: false, error: error.message.includes("18") ? error.message : GENERIC_ERROR };
  revalidatePath("/", "layout");
  return { ok: true, message: "Профил нав шуд" };
}

/** Мизоҷони пешина: ду саволи нави саломатӣ дар «Имрӯз» */
export async function answerHealth(input: z.input<typeof twoQuestionsSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = twoQuestionsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Ба ҳарду савол ҷавоб диҳед", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("client_profiles").update(parsed.data).eq("user_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/", "layout");
  return { ok: true };
}

const trainerProfileSchema = z.object({
  city_id: z.number().int().positive({ error: "Шаҳрро интихоб кунед" }),
  gym_id: z.number().int().positive().nullable().optional(),
  new_gym_name: z.string().trim().max(80).optional(),
  experience_years: z.number({ error: "Таҷрибаро бо рақам нависед" }).int().min(0, "Аз 0 то 60").max(60, "Аз 0 то 60"),
  bio: z.string().trim().max(1000, "Матн хеле дароз аст").optional(),
});

export async function updateTrainerProfile(input: z.input<typeof trainerProfileSchema>): Promise<ActionResult> {
  const user = await requireUser(["trainer"]);
  const parsed = trainerProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  let gymId = d.gym_id ?? null;
  if (!gymId && d.new_gym_name && d.new_gym_name.length >= 2) {
    const admin = createAdminClient();
    const { data: list } = await admin.from("gyms").select("id, name, merged_into_id").eq("city_id", d.city_id);
    const same = list?.find((g) => g.name.trim().toLowerCase() === d.new_gym_name!.toLowerCase());
    if (same) gymId = same.merged_into_id ?? same.id;
    else {
      const { data: g } = await admin.from("gyms")
        .insert({ city_id: d.city_id, name: d.new_gym_name, created_by: user.id }).select("id").single();
      gymId = g?.id ?? null;
    }
  }
  const supabase = await createClient();
  const { error } = await supabase.from("trainer_profiles").update({
    city_id: d.city_id, gym_id: gymId, experience_years: d.experience_years, bio: d.bio || null,
  }).eq("user_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/profile");
  return { ok: true, message: "Профил нав шуд" };
}
