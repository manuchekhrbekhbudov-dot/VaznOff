"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { isPhotoPath } from "@/lib/photo";
import { notifyWeight, recheckGoal } from "@/lib/data/notify";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";

/** Рақам аз матн: «82,5» ҳам қабул мешавад; ҳарф ва холӣ — хато */
const num = (label: string, min: number, max: number, unit: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(",", "."))) : v),
    z.number({ error: `${label}: рақам нависед` })
      .refine((n) => Number.isFinite(n), `${label}: рақам нависед`)
      .min(min, `${label}: на камтар аз ${min} ${unit}`)
      .max(max, `${label}: на зиёда аз ${max} ${unit}`),
  );
/** Майдони ихтиёрӣ: холӣ = нест (на хато) */
const optNum = (label: string, min: number, max: number, unit: string) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), num(label, min, max, unit).optional());

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Сана нодуруст аст")
  .refine((d) => d <= todayISO(), "Санаи оянда мумкин нест")
  .refine((d) => d >= "2024-01-01", "Сана хеле кӯҳна аст");

function refresh() {
  revalidatePath("/progress");
  revalidatePath("/home");
}

// ---------------------------------------------------------------- вазн
const weightSchema = z.object({ kg: num("Вазн", 30, 300, "кг"), date: dateSchema.optional() });

export async function logWeight(input: z.input<typeof weightSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = weightSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const date = parsed.data.date ?? todayISO();
  const supabase = await createClient();
  const { error } = await supabase.from("weight_logs").upsert(
    { client_id: user.id, log_date: date, weight: Math.round(parsed.data.kg * 10) / 10, by_trainer: false, entered_by: user.id },
    { onConflict: "client_id,log_date,by_trainer" },
  );
  if (error) return { ok: false, error: GENERIC_ERROR };
  await notifyWeight(user.id);
  refresh();
  return { ok: true, message: "Вазн нигоҳ дошта шуд" };
}

export async function deleteWeight(id: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase.from("weight_logs").delete().eq("id", id).eq("client_id", user.id).eq("by_trainer", false);
  if (error) return { ok: false, error: GENERIC_ERROR };
  await recheckGoal(user.id);
  refresh();
  return { ok: true, message: "Нест карда шуд" };
}

// ---------------------------------------------------------------- андозаҳо
const measureSchema = z.object({
  date: dateSchema.optional(),
  waist: optNum("Камар", 40, 250, "см"),
  chest: optNum("Сина", 50, 250, "см"),
  arm: optNum("Бозу", 15, 80, "см"),
  thigh: optNum("Рон", 25, 120, "см"),
  neck: optNum("Гардан", 25, 70, "см"),
}).refine((m) => m.waist ?? m.chest ?? m.arm ?? m.thigh ?? m.neck, { message: "Ақаллан як андозаро нависед", path: ["waist"] });

export async function saveMeasurements(input: z.input<typeof measureSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = measureSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const { date, ...m } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("measurements").upsert({
    client_id: user.id, measured_on: date ?? todayISO(), entered_by: user.id,
    waist: m.waist ?? null, chest: m.chest ?? null, arm: m.arm ?? null, thigh: m.thigh ?? null, neck: m.neck ?? null,
  }, { onConflict: "client_id,measured_on" });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Андозаҳо нигоҳ дошта шуданд" };
}

// ---------------------------------------------------------------- хоб ва қадамҳо
const dailySchema = z.object({
  day: dateSchema.optional(),
  sleep: optNum("Хоб", 0, 24, "соат"),
  steps: optNum("Қадамҳо", 0, 100000, "қадам").refine((n) => n == null || Number.isInteger(n), "Қадамҳо: рақами бутун нависед"),
}).refine((d) => d.sleep != null || d.steps != null, { message: "Хоб ё қадамҳоро нависед", path: ["sleep"] });

export async function saveDailyMetrics(input: z.input<typeof dailySchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = dailySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const day = parsed.data.day ?? todayISO();
  const row: { client_id: string; day: string; sleep_hours?: number; steps?: number } = { client_id: user.id, day };
  if (parsed.data.sleep != null) row.sleep_hours = Math.round(parsed.data.sleep * 10) / 10;
  if (parsed.data.steps != null) row.steps = parsed.data.steps;
  const { error } = await supabase.from("daily_metrics").upsert(row, { onConflict: "client_id,day" });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Нигоҳ дошта шуд" };
}

// ---------------------------------------------------------------- аксҳои «пеш ва баъд» (танҳо худи мизоҷ)
const BUCKET = "progress-photos";

export async function saveProgressPhoto(input: { front_path?: string | null; side_path?: string | null }): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const ok = (p?: string | null) => p == null || isPhotoPath(p, user.id);
  if (!ok(input.front_path) || !ok(input.side_path) || (!input.front_path && !input.side_path)) {
    return { ok: false, error: "Ақаллан як акс бор кунед" };
  }
  const supabase = await createClient();
  const files = [input.front_path, input.side_path].filter((x): x is string => !!x);
  // дархости такрорӣ: ин аксҳо аллакай дар рӯйхатанд
  const { data: saved } = await supabase.from("progress_photos").select("id")
    .eq("client_id", user.id).eq(input.front_path ? "front_path" : "side_path", files[0]).limit(1);
  const { error } = saved?.length ? { error: null } : await supabase.from("progress_photos").insert({
    client_id: user.id, taken_on: todayISO(), front_path: input.front_path ?? null, side_path: input.side_path ?? null,
  });
  if (error) {
    await supabase.storage.from(BUCKET).remove(files);
    return { ok: false, error: GENERIC_ERROR };
  }
  refresh();
  return { ok: true, message: "Аксҳо нигоҳ дошта шуданд. Онҳоро танҳо шумо мебинед" };
}

export async function deleteProgressPhoto(id: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: row, error: rowError } = await supabase.from("progress_photos").select("front_path, side_path")
    .eq("id", id).eq("client_id", user.id).maybeSingle();
  if (rowError) return { ok: false, error: GENERIC_ERROR };
  // сатр набошад, онро дархости пештара нест кардааст
  const files = [row?.front_path, row?.side_path].filter((x): x is string => !!x);
  if (files.length) await supabase.storage.from(BUCKET).remove(files);
  const { error } = await supabase.from("progress_photos").delete().eq("id", id).eq("client_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Акс нест карда шуд" };
}
