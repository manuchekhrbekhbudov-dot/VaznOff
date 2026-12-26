"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";

const groupSchema = z.object({
  name: z.string().trim().min(2, "Номи гурӯҳ ақаллан 2 ҳарф").max(60, "Номи гурӯҳ хеле дароз аст (то 60 ҳарф)"),
  description: z.string().trim().max(300, "Тавсиф хеле дароз аст (то 300 ҳарф)").optional(),
  women_only: z.boolean().default(false),
});

/** Сутуни women_only танҳо вақте фиристода мешавад, ки лозим аст: то миграция ба база расад, гурӯҳи оддӣ мисли пештара кор мекунад */
const womenOnly = (on: boolean) => (on ? { women_only: true } : {});

const idSchema = z.number().int().positive();
const codeSchema = z.string().trim().regex(/^[0-9a-fA-F]{6}$/, "Рамз 6 аломат дорад, масалан 3FA9C1. Онро аз тренер пурсед.");

/** Тренер гурӯҳи нав мекушояд */
export async function createGroup(input: z.input<typeof groupSchema>): Promise<ActionResult> {
  const user = await requireUser(["trainer"]);
  const parsed = groupSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  // дархости такрорӣ (ҷавоб дар роҳ гум шуд): гурӯҳ аллакай кушода шудааст
  const { data: same } = await supabase.from("trainer_groups").select("id").eq("trainer_id", user.id).eq("name", parsed.data.name)
    .is("archived_at", null).gte("created_at", new Date(Date.now() - 10 * 60_000).toISOString()).limit(1).maybeSingle();
  const { data, error } = same ? { data: same, error: null } : await supabase.from("trainer_groups")
    .insert({ trainer_id: user.id, name: parsed.data.name, description: parsed.data.description || null, ...womenOnly(parsed.data.women_only) })
    .select("id").single();
  if (error || !data) {
    if (error?.message.includes("Ҳадди аксар")) return { ok: false, error: "Ҳадди аксар 20 гурӯҳи фаъол. Гурӯҳи кӯҳнаро бойгонӣ кунед." };
    return { ok: false, error: GENERIC_ERROR };
  }
  revalidatePath("/trainer");
  return { ok: true, message: "Гурӯҳ кушода шуд", data: { id: String(data.id) } };
}

/** Ном ва тавсифи гурӯҳро иваз мекунад */
export async function updateGroup(id: number, input: z.input<typeof groupSchema>): Promise<ActionResult> {
  await requireUser(["trainer"]);
  const parsed = groupSchema.safeParse(input);
  if (!idSchema.safeParse(id).success) return { ok: false, error: GENERIC_ERROR };
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase.from("trainer_groups")
    .update({ name: parsed.data.name, description: parsed.data.description || null, women_only: parsed.data.women_only })
    .eq("id", id).select("id");
  if (error?.message.includes("мард ҳаст")) return { ok: false, error: "Дар ин гурӯҳ мард ҳаст. Барои занон гурӯҳи нав кушоед." };
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/groups/${id}`);
  revalidatePath("/trainer");
  return { ok: true, message: "Нигоҳ дошта шуд" };
}

/** Бойгонӣ: ҳамроҳшавии нав қатъ мешавад, аъзо ва таърих мемонанд */
export async function setGroupArchived(id: number, archived: boolean): Promise<ActionResult> {
  await requireUser(["trainer"]);
  if (!idSchema.safeParse(id).success) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.from("trainer_groups")
    .update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/groups/${id}`);
  revalidatePath("/trainer");
  return { ok: true, message: archived ? "Гурӯҳ ба бойгонӣ гузошта шуд" : "Гурӯҳ боз фаъол шуд" };
}

/** Тренер мизоҷро аз гурӯҳ хориҷ мекунад (пайвасти тренер ва мизоҷ мемонад) */
export async function removeMember(groupId: number, clientId: string): Promise<ActionResult> {
  await requireUser(["trainer"]);
  if (!idSchema.safeParse(groupId).success || !z.uuid().safeParse(clientId).success) {
    return { ok: false, error: GENERIC_ERROR };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("group_members").delete().eq("group_id", groupId).eq("client_id", clientId);
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath(`/trainer/groups/${groupId}`);
  return { ok: true, message: "Аз гурӯҳ хориҷ шуд" };
}

/** Мизоҷ бо рамз ба гурӯҳ ҳамроҳ мешавад */
export async function joinGroup(code: string, showInRating: boolean): Promise<ActionResult> {
  await requireUser(["client"]);
  const parsed = codeSchema.safeParse(code);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Рамз нодуруст аст";
    return { ok: false, error: msg, fields: { code: msg } };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_group", { p_code: parsed.data, p_show_in_rating: showInRating });
  if (error) {
    // паёмҳои база аллакай бо забони тоҷикӣ ва барои корбар фаҳмоанд
    const known = ["ёфт нашуд", "аллакай", "тренери дигар", "барои занон"].some((k) => error.message.includes(k));
    // аллакай дар гурӯҳ (масалан, дархости такрорӣ): саҳифа гурӯҳро нишон медиҳад
    if (error.message.includes("аллакай")) revalidatePath("/group");
    return { ok: false, error: known ? error.message : GENERIC_ERROR, fields: known ? { code: error.message } : undefined };
  }
  revalidatePath("/group");
  revalidatePath("/home");
  return { ok: true, message: "Шумо ба гурӯҳ ҳамроҳ шудед" };
}

/** Розигии мизоҷ барои нишон додани номаш дар рейтинг */
export async function setRatingVisibility(show: boolean): Promise<ActionResult> {
  await requireUser(["client"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_rating_visibility", { p_show: show });
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/group");
  return { ok: true, message: show ? "Номи шумо дар рейтинг нишон дода мешавад" : "Номи шумо аз рейтинг пинҳон шуд" };
}

/** Мизоҷ аз гурӯҳ мебарояд (тренераш мемонад) */
export async function leaveGroup(): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const { error } = await supabase.from("group_members").delete().eq("client_id", user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  revalidatePath("/group");
  revalidatePath("/home");
  return { ok: true, message: "Шумо аз гурӯҳ баромадед" };
}
