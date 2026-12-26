"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { libraryChanged } from "@/lib/data/library";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";

const optionalNumber = (min: number, max: number, message: string) => z.preprocess(
  (v) => (typeof v === "string" ? (v.trim() === "" ? null : Number(v.trim().replace(",", "."))) : v),
  z.number({ error: message }).min(min, message).max(max, message).nullable(),
).optional();

const exerciseSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9_]{3,40}$/, "Танҳо ҳарфҳои лотинии хурд, рақам ва _ (3–40)"),
  name_tj: z.string().trim().min(2, "Номро нависед").max(80),
  name_alt: z.string().trim().max(80).optional(),
  muscle_group: z.enum(["legs", "chest", "back", "shoulders", "arms", "core", "full_body"]),
  category: z.enum(["strength", "core", "cardio", "hiit", "stretch", "balance"]),
  equipment: z.enum(["gym", "dumbbell", "kettlebell", "band", "pullup_bar", "rope", "bike", "none"]),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  size: z.enum(["big", "small"]),
  pattern: z.enum(["squat", "hinge", "lunge", "push", "pull", "other"]),
  is_core_lift: z.boolean(),
  uses_weight: z.boolean(),
  high_impact: z.boolean(),
  plan_use: z.enum(["all", "extra", "none"]),
  each_side: z.boolean(),
  dose_sets: optionalNumber(1, 10, "Аз 1 то 10 давр"),
  dose_reps: z.string().trim().regex(/^([0-9]{1,3}(–[0-9]{1,3})?( с| дақиқа)?)?$/, "Масалан: 10–12, 30 с ё 20 дақиқа").optional(),
  source_name: z.string().trim().max(120).optional(),
  source_url: z.string().trim().max(500).regex(/^(https:\/\/\S+)?$/, "Пайванд бояд бо https:// оғоз шавад").optional(),
  stresses: z.array(z.enum(["knee", "back", "shoulder"])),
  technique: z.string().trim().min(20, "Техникаро дар 2–3 ҷумла нависед").max(1500),
  video_url: z.string().trim().max(500).optional(),
  active: z.boolean(),
  // MET танҳо бо рамзи Compendium қабул мешавад: рақами бе манбаъ ба мизоҷ нишон дода намешавад
  met: optionalNumber(1, 25, "MET аз 1 то 25"),
  met_code: z.string().trim().max(20).optional(),
  muscles: z.string().trim().max(200).optional(),
  mistake: z.string().trim().max(300).optional(),
  easy_variant: z.string().trim().max(300).optional(),
  home_variant: z.string().trim().max(300).optional(),
}).superRefine((d, ctx) => {
  if (d.met != null && !d.met_code) ctx.addIssue({ code: "custom", path: ["met_code"], message: "Рамзи Compendium-ро нависед, масалан 02054" });
});
export type ExerciseInput = z.input<typeof exerciseSchema>;

/** Пайванди видео: файли бор кардашуда ё пайванди https */
function cleanUrl(u: string | undefined): string | null | false {
  if (!u) return null;
  if (!/^https:\/\/\S+$/.test(u) && !u.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/`)) return false;
  return u;
}

const MEDIA_PREFIX = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/`;

/** Файли кӯҳнаи захираро нест мекунад (пайвандҳои берунӣ дахл надоранд) */
async function removeStoredMedia(url: string | null | undefined) {
  if (!url || !url.startsWith(MEDIA_PREFIX())) return;
  await createAdminClient().storage.from("exercise-media").remove([url.slice(MEDIA_PREFIX().length)]);
}

function refresh(slug?: string) {
  libraryChanged(); // рӯйхати умумии машқҳо дар хотираи сервер
  revalidatePath("/admin/exercises");
  revalidatePath("/exercises");
  if (slug) revalidatePath(`/exercises/${slug}`);
}

export async function saveExercise(id: number | null, input: ExerciseInput): Promise<ActionResult> {
  await requireUser(["admin"]);
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const video = cleanUrl(parsed.data.video_url);
  if (video === false) return { ok: false, error: "Пайванди видео бояд бо https:// оғоз шавад", fields: { video_url: "Пайванди нодуруст" } };
  const d = parsed.data;
  const row = {
    ...d, name_alt: d.name_alt || null, video_url: video, met: d.met ?? null, met_code: d.met_code || null,
    muscles: d.muscles || null, mistake: d.mistake || null, easy_variant: d.easy_variant || null, home_variant: d.home_variant || null,
    dose_sets: d.dose_sets ?? null, dose_reps: d.dose_reps || null, source_name: d.source_name || null, source_url: d.source_url || null,
    // бе манбаъ (MET ва рамзаш) машқ ба мизоҷ нишон дода намешавад
    verified: d.met != null && !!d.met_code,
  };
  const supabase = await createClient(); // RLS: танҳо админ менависад
  const res = id
    ? await supabase.from("exercises").update(row).eq("id", id).select("id").single()
    : await supabase.from("exercises").insert(row).select("id").single();
  if (res.error) {
    if (res.error.code === "23505") return { ok: false, error: "Ин slug аллакай ҳаст", fields: { slug: "Ин slug аллакай ҳаст" } };
    return { ok: false, error: GENERIC_ERROR };
  }
  refresh(row.slug);
  return { ok: true, message: id ? "Нигоҳ дошта шуд" : "Машқ илова шуд", data: { id: String(res.data.id) } };
}

/** Акс: танҳо файли худи захираи exercise-media (дар браузер фишурда шуда) */
export async function setExerciseImage(id: number, url: string | null): Promise<ActionResult> {
  await requireUser(["admin"]);
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/`;
  if (url !== null && !url.startsWith(prefix)) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: old } = await supabase.from("exercises").select("image_url").eq("id", id).single();
  const { data, error } = await supabase.from("exercises").update({ image_url: url }).eq("id", id).select("slug").single();
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (old?.image_url !== url) await removeStoredMedia(old?.image_url);
  refresh(data.slug);
  return { ok: true, message: url ? "Акс нигоҳ дошта шуд" : "Акс нест карда шуд" };
}

export async function setExerciseVideo(id: number, url: string | null): Promise<ActionResult> {
  await requireUser(["admin"]);
  const clean = cleanUrl(url ?? undefined);
  if (clean === false) return { ok: false, error: "Пайванди нодуруст" };
  const supabase = await createClient();
  const { data: old } = await supabase.from("exercises").select("video_url").eq("id", id).single();
  const { data, error } = await supabase.from("exercises").update({ video_url: clean }).eq("id", id).select("slug").single();
  if (error) return { ok: false, error: GENERIC_ERROR };
  if (old?.video_url !== clean) await removeStoredMedia(old?.video_url);
  refresh(data.slug);
  return { ok: true, message: clean ? "Видео нигоҳ дошта шуд" : "Видео нест карда шуд" };
}

/** Нест кардан. Агар мизоҷон ин машқро иҷро карда бошанд — танҳо пинҳон мешавад, то таърих гум нашавад. */
export async function deleteExercise(id: number): Promise<ActionResult> {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { count } = await supabase.from("exercise_logs").select("id", { count: "exact", head: true }).eq("exercise_id", id);
  if ((count ?? 0) > 0) {
    const { error } = await supabase.from("exercises").update({ active: false }).eq("id", id);
    if (error) return { ok: false, error: GENERIC_ERROR };
    refresh();
    return { ok: true, message: "Машқ дар таърихи мизоҷон ҳаст, бинобар ин пинҳон карда шуд (нест нашуд)" };
  }
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Машқ нест карда шуд" };
}

export async function addSubstitute(exerciseId: number, substituteId: number, pain: "knee" | "back" | "shoulder" | null): Promise<ActionResult> {
  await requireUser(["admin"]);
  if (exerciseId === substituteId) return { ok: false, error: "Машқ худашро иваз карда наметавонад" };
  const supabase = await createClient();
  const { error } = await supabase.from("exercise_substitutes").insert({ exercise_id: exerciseId, substitute_id: substituteId, pain });
  if (error) return { ok: false, error: error.code === "23505" ? "Ин ивазкунанда аллакай ҳаст" : GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Илова шуд" };
}

export async function removeSubstitute(id: number): Promise<ActionResult> {
  await requireUser(["admin"]);
  const supabase = await createClient();
  const { error } = await supabase.from("exercise_substitutes").delete().eq("id", id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Нест шуд" };
}
