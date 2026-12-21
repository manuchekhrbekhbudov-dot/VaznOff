"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { fieldErrors } from "@/lib/validation";
import { MEALS, PORTION_MULT, portionSizeOf } from "@/lib/nutrition";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
const NO_KCAL = "Калорияи ин хӯрок ҳоло дар база нест — админ бояд онро пур кунад. Хӯроки шабеҳро интихоб кунед.";

const mealSchema = z.enum(MEALS as [string, ...string[]], { error: "Вақти хӯрокро интихоб кунед" });
const numText = (label: string, min: number, max: number, unit: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.replace(",", "."))) : v),
    z.number({ error: `${label}: рақам нависед` })
      .refine((n) => Number.isFinite(n), `${label}: рақам нависед`)
      .min(min, `${label}: на камтар аз ${min} ${unit}`)
      .max(max, `${label}: на зиёда аз ${max} ${unit}`),
  );

function refresh() {
  revalidatePath("/food");
  revalidatePath("/home");
}

type FoodNumbers = { id: number; kcal_100: number | null; protein_100: number | null; fat_100: number | null; carb_100: number | null; portion_g: number; active: boolean };

/** Калория ҳамеша дар сервер аз базаи хӯрокҳо ҳисоб мешавад — ба рақами браузер бовар намекунем */
function numbersFor(f: FoodNumbers, grams: number) {
  const k = (v: number | null) => (v == null ? null : Math.round((Number(v) * grams) / 100 * 10) / 10);
  return { kcal: Math.round((Number(f.kcal_100) * grams) / 100 * 10) / 10, protein: k(f.protein_100), fat: k(f.fat_100), carb: k(f.carb_100) };
}

async function loadFoods(ids: number[]) {
  const supabase = await createClient();
  const { data } = await supabase.from("foods")
    .select("id, kcal_100, protein_100, fat_100, carb_100, portion_g, active").in("id", ids);
  return new Map((data ?? []).map((f) => [f.id, f as FoodNumbers]));
}

// ---------------------------------------------------------------- аз рӯйхат
const listSchema = z.object({
  meal: mealSchema,
  food_id: z.number().int().positive("Хӯрокро интихоб кунед"),
  portion: z.enum(["small", "medium", "large", "custom"], { error: "Андозаи порсияро интихоб кунед" }),
  grams: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Вазни хӯрок", 1, 3000, "г").optional()),
}).refine((v) => v.portion !== "custom" || v.grams != null, { path: ["grams"], message: "Вазни хӯрокро бо грамм нависед" });

export async function logFood(input: z.input<typeof listSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = listSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const food = (await loadFoods([v.food_id])).get(v.food_id);
  if (!food || !food.active) return { ok: false, error: "Ин хӯрок ёфт нашуд" };
  if (food.kcal_100 == null) return { ok: false, error: NO_KCAL };
  const grams = v.portion === "custom" ? v.grams! : food.portion_g * PORTION_MULT[v.portion];
  const supabase = await createClient();
  const { error } = await supabase.from("food_logs").insert({
    client_id: user.id, eaten_on: todayISO(), meal: v.meal as never, food_id: food.id,
    portion_size: v.portion, grams: Math.round(grams * 10) / 10, ...numbersFor(food, grams), from_menu: false,
  });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Илова шуд ✅" };
}

// ---------------------------------------------------------------- бо дасти худ
const customSchema = z.object({
  meal: mealSchema,
  name: z.string().trim().min(2, "Номи хӯрокро нависед").max(120, "Ном хеле дароз аст"),
  kcal: numText("Калория", 0, 5000, "ккал"),
  grams: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Вазни хӯрок", 1, 3000, "г").optional()),
});

export async function logCustomFood(input: z.input<typeof customSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = customSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("food_logs").insert({
    client_id: user.id, eaten_on: todayISO(), meal: v.meal as never, custom_name: v.name,
    portion_size: "custom", grams: v.grams ?? null, kcal: Math.round(v.kcal), from_menu: false,
  });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Илова шуд ✅" };
}

// ---------------------------------------------------------------- «Аз меню хӯрдам»
const menuSchema = z.object({
  meal: mealSchema,
  items: z.array(z.object({ food_id: z.number().int().positive(), mult: z.number().min(0.25).max(3) })).min(1).max(6),
});

export async function logMenuMeal(input: z.input<typeof menuSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: GENERIC_ERROR };
  const { meal, items } = parsed.data;
  const foods = await loadFoods(items.map((i) => i.food_id));
  const rows = [];
  for (const it of items) {
    const f = foods.get(it.food_id);
    if (!f || !f.active) return { ok: false, error: "Хӯроки меню ёфт нашуд. Саҳифаро нав кунед." };
    if (f.kcal_100 == null) return { ok: false, error: NO_KCAL };
    const grams = f.portion_g * it.mult;
    rows.push({
      client_id: user.id, eaten_on: todayISO(), meal: meal as never, food_id: f.id,
      portion_size: portionSizeOf(it.mult), grams: Math.round(grams * 10) / 10, ...numbersFor(f, grams), from_menu: true,
    });
  }
  const supabase = await createClient();
  const { error } = await supabase.from("food_logs").insert(rows);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Офарин! Аз меню сабт шуд ✅" };
}

// ---------------------------------------------------------------- нест кардан ва акс
export async function deleteFoodLog(id: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.from("food_logs").delete().eq("id", id).eq("client_id", user.id)
    .select("photo_path");
  if (error || !data?.length) return { ok: false, error: GENERIC_ERROR };
  if (data[0].photo_path) await supabase.storage.from("food-photos").remove([data[0].photo_path]);
  refresh();
  return { ok: true, message: "Нест карда шуд" };
}

export async function attachFoodPhoto(id: number, path: string): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const re = new RegExp(`^${user.id}/[\\w.-]+\\.(jpg|webp)$`);
  if (!Number.isInteger(id) || id <= 0 || !re.test(path)) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: old } = await supabase.from("food_logs").select("photo_path").eq("id", id).eq("client_id", user.id).maybeSingle();
  const { data, error } = await supabase.from("food_logs").update({ photo_path: path }).eq("id", id).eq("client_id", user.id).select("id");
  if (error || !data?.length) {
    await supabase.storage.from("food-photos").remove([path]);
    return { ok: false, error: GENERIC_ERROR };
  }
  if (old?.photo_path && old.photo_path !== path) await supabase.storage.from("food-photos").remove([old.photo_path]);
  refresh();
  return { ok: true, message: "Акс илова шуд — тренер онро мебинад 📸" };
}
