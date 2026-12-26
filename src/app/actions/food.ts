"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getClientProfile } from "@/lib/data/client";
import { getWeekMenu } from "@/lib/data/foods";
import { todayISO } from "@/lib/health";
import { addDays } from "@/lib/training/plan";
import { fieldErrors } from "@/lib/validation";
import { isHeavy } from "@/lib/heavy";
import { isPhotoPath } from "@/lib/photo";
import { DOCTOR_FIRST_TEXT } from "@/lib/safety";
import { tapTime } from "@/lib/tap";
import { MEALS, PORTION_MULT, mondayOf, portionSizeOf, swapOptions, type Meal } from "@/lib/nutrition";
import type { TablesInsert } from "@/lib/database.types";
import type { ActionResult } from "./account";

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
const NO_KCAL = "Калорияи ин хӯрок ҳоло дар база нест — админ бояд онро пур кунад. Хӯроки шабеҳро интихоб кунед.";

const mealSchema = z.enum(MEALS as [Meal, ...Meal[]], { error: "Вақти хӯрокро интихоб кунед" });
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Хӯроки вазнин сабт шуд: танбеҳ нест, на гуруснагӣ ва на машқи «ҷазо» */
const CALM = "Илова шуд. Хӯроки навбатиро муқаррарӣ хӯред: гурусна намонед, машқи иловагӣ лозим нест.";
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

type FoodNumbers = { id: number; name_tj: string; name_alt: string | null; kcal_100: number | null; protein_100: number | null; fat_100: number | null; carb_100: number | null; portion_g: number; active: boolean };

/** Калория ҳамеша дар сервер аз базаи хӯрокҳо ҳисоб мешавад — ба рақами браузер бовар намекунем */
function numbersFor(f: FoodNumbers, grams: number) {
  const k = (v: number | null) => (v == null ? null : Math.round((Number(v) * grams) / 100 * 10) / 10);
  return { kcal: Math.round((Number(f.kcal_100) * grams) / 100 * 10) / 10, protein: k(f.protein_100), fat: k(f.fat_100), carb: k(f.carb_100) };
}

async function loadFoods(ids: number[]) {
  const supabase = await createClient();
  const { data } = await supabase.from("foods")
    .select("id, name_tj, name_alt, kcal_100, protein_100, fat_100, carb_100, portion_g, active").in("id", ids);
  return new Map((data ?? []).map((f) => [f.id, f as FoodNumbers]));
}

/**
 * Лаҳзаи пахши тугма (аз телефон) — created_at-и сатр. Интернет канда шавад, Next.js ҳамон дархостро такрор мекунад:
 * сатре, ки ҳамин лаҳзаро дорад, аллакай навишта шудааст ва дубора илова намешавад.
 */
async function tap(userId: string, at?: number) {
  const created_at = tapTime(at);
  const { data } = await (await createClient()).from("food_logs").select("id").eq("client_id", userId).eq("created_at", created_at).limit(1);
  return { created_at, again: !!data?.length };
}

// ---------------------------------------------------------------- аз рӯйхат
const listSchema = z.object({
  meal: mealSchema,
  food_id: z.number().int().positive("Хӯрокро интихоб кунед"),
  portion: z.enum(["small", "medium", "large", "custom"], { error: "Андозаи порсияро интихоб кунед" }),
  grams: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Вазни хӯрок", 1, 3000, "г").optional()),
}).refine((v) => v.portion !== "custom" || v.grams != null, { path: ["grams"], message: "Вазни хӯрокро бо грамм нависед" });

export async function logFood(input: z.input<typeof listSchema>, at?: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = listSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const [{ created_at, again }, foods] = await Promise.all([tap(user.id, at), loadFoods([v.food_id])]);
  const food = foods.get(v.food_id);
  if (!food || !food.active) return { ok: false, error: "Ин хӯрок ёфт нашуд" };
  if (food.kcal_100 == null) return { ok: false, error: NO_KCAL };
  const grams = v.portion === "custom" ? v.grams! : food.portion_g * PORTION_MULT[v.portion];
  const supabase = await createClient();
  const { error } = again ? { error: null } : await supabase.from("food_logs").insert({
    client_id: user.id, eaten_on: todayISO(), meal: v.meal, food_id: food.id, created_at,
    portion_size: v.portion, grams: Math.round(grams * 10) / 10, ...numbersFor(food, grams), from_menu: false,
  });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  const heavy = isHeavy({ name: food.name_tj, alt: food.name_alt, kcal: null, grams: null }, 1);
  return { ok: true, message: heavy ? CALM : "Илова шуд" };
}

// ---------------------------------------------------------------- бо дасти худ
const customSchema = z.object({
  meal: mealSchema,
  name: z.string().trim().min(2, "Номи хӯрокро нависед").max(120, "Ном хеле дароз аст"),
  kcal: numText("Калория", 0, 5000, "ккал"),
  grams: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), numText("Вазни хӯрок", 1, 3000, "г").optional()),
});

export async function logCustomFood(input: z.input<typeof customSchema>, at?: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = customSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const v = parsed.data;
  const [{ created_at, again }, supabase] = await Promise.all([tap(user.id, at), createClient()]);
  const { error } = again ? { error: null } : await supabase.from("food_logs").insert({
    client_id: user.id, eaten_on: todayISO(), meal: v.meal, custom_name: v.name, created_at,
    portion_size: "custom", grams: v.grams ?? null, kcal: Math.round(v.kcal), from_menu: false,
  });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: isHeavy({ name: v.name, kcal: null, grams: null }, 1) ? CALM : "Илова шуд" };
}

// ---------------------------------------------------------------- «Аз меню хӯрдам»
const menuSchema = z.object({ date: dateSchema, meal: mealSchema });

/** Сервер менюи имрӯзро худаш аз нав месозад: ба рақами браузер бовар намекунем */
export async function logMenuMeal(input: z.input<typeof menuSchema>, at?: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: GENERIC_ERROR };
  const today = todayISO();
  if (parsed.data.date !== today) return { ok: false, error: "Рӯз иваз шуд. Саҳифаро нав кунед." };
  const [{ created_at, again }, p] = await Promise.all([tap(user.id, at), getClientProfile(user.id)]);
  if (!p) return { ok: false, error: GENERIC_ERROR };
  if (p.medical.length) return { ok: false, error: DOCTOR_FIRST_TEXT };
  const { week } = await getWeekMenu(user.id, p, today);
  const m = week.find((d) => d.date === today)?.meals.find((x) => x.meal === parsed.data.meal);
  const common = { client_id: user.id, eaten_on: today, meal: parsed.data.meal, from_menu: true, created_at };
  const rows: TablesInsert<"food_logs">[] = m?.custom
    ? [{ ...common, custom_name: m.custom.name, portion_size: "custom", grams: m.custom.grams, kcal: Math.round(m.custom.kcal) }]
    : (m?.dish ? [m.dish, ...m.sides] : []).map((i) => ({
      ...common, food_id: i.food_id, portion_size: portionSizeOf(i.mult), grams: i.grams,
      kcal: i.kcal, protein: i.protein, fat: i.fat, carb: i.carb,
    }));
  if (!rows.length) return { ok: false, error: "Хӯроки меню ёфт нашуд. Саҳифаро нав кунед." };
  const supabase = await createClient();
  const { error } = again ? { error: null } : await supabase.from("food_logs").insert(rows);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Офарин! Аз меню сабт шуд" };
}

// ---------------------------------------------------------------- «Иваз кардан»
const swapSchema = z.object({ date: dateSchema, meal: mealSchema, food_id: z.number().int().positive() });

const inThisWeek = (date: string, today: string) => date >= today && date <= addDays(mondayOf(today), 6);

export async function swapMenuDish(input: z.input<typeof swapSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = swapSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: GENERIC_ERROR };
  const { date, meal, food_id } = parsed.data;
  const today = todayISO();
  if (!inThisWeek(date, today)) return { ok: false, error: "Хӯроки ин рӯзро иваз кардан мумкин нест" };
  const p = await getClientProfile(user.id);
  if (!p) return { ok: false, error: GENERIC_ERROR };
  if (p.medical.length) return { ok: false, error: DOCTOR_FIRST_TEXT };
  const { foods, week } = await getWeekMenu(user.id, p, today);
  // дархости такрорӣ: ин хӯрок аллакай дар ҷояш аст
  const now = week.find((d) => d.date === date)?.meals.find((x) => x.meal === meal)?.dish;
  if (now?.food_id === food_id) {
    refresh();
    return { ok: true, message: `Иваз шуд: ${now.name}` };
  }
  // ҳамон қоидаҳо: ҳамон вақти хӯрок, фарқ то 10 %, на вазнин, дар ҳафта на зиёда аз 2 бор
  const hit = swapOptions({ foods, week, date, meal, targets: p.targets, basis: p.weekTargets, seed: user.id, max: Infinity })
    .find((o) => o.food_id === food_id);
  if (!hit) return { ok: false, error: "Ин хӯрок ин ҷо намешавад: дар ҳафта аллакай 2 бор ҳаст ё калорияаш мувофиқ нест." };
  const { error } = await createAdminClient().from("menu_picks").upsert({
    client_id: user.id, menu_date: date, meal, food_id, custom_name: null, custom_kcal: null, grams: null,
    set_by: "client", trainer_id: null, note: null, created_at: new Date().toISOString(),
  }, { onConflict: "client_id,menu_date,meal" });
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: `Иваз шуд: ${hit.name}` };
}

/** Бозгашт ба хӯроки аввалаи меню */
export async function resetMenuDish(input: z.input<typeof menuSchema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = menuSchema.safeParse(input);
  if (!parsed.success || !inThisWeek(parsed.data.date, todayISO())) return { ok: false, error: GENERIC_ERROR };
  const { error } = await createAdminClient().from("menu_picks").delete()
    .eq("client_id", user.id).eq("menu_date", parsed.data.date).eq("meal", parsed.data.meal);
  if (error) return { ok: false, error: GENERIC_ERROR };
  refresh();
  return { ok: true, message: "Хӯроки аввалаи меню баргашт" };
}

// ---------------------------------------------------------------- нест кардан ва акс
export async function deleteFoodLog(id: number): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.from("food_logs").delete().eq("id", id).eq("client_id", user.id)
    .select("photo_path");
  if (error) return { ok: false, error: GENERIC_ERROR };
  // сатр набошад, онро дархости пештара нест кардааст
  if (data[0]?.photo_path) await supabase.storage.from("food-photos").remove([data[0].photo_path]);
  refresh();
  return { ok: true, message: "Нест карда шуд" };
}

export async function attachFoodPhoto(id: number, path: string): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  if (!Number.isInteger(id) || id <= 0 || !isPhotoPath(path, user.id)) return { ok: false, error: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: old } = await supabase.from("food_logs").select("photo_path").eq("id", id).eq("client_id", user.id).maybeSingle();
  const { data, error } = await supabase.from("food_logs").update({ photo_path: path }).eq("id", id).eq("client_id", user.id).select("id");
  if (error || !data?.length) {
    await supabase.storage.from("food-photos").remove([path]);
    return { ok: false, error: GENERIC_ERROR };
  }
  if (old?.photo_path && old.photo_path !== path) await supabase.storage.from("food-photos").remove([old.photo_path]);
  refresh();
  return { ok: true, message: "Акс илова шуд. Тренер онро мебинад." };
}
