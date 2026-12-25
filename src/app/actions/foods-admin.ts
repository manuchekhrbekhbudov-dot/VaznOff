"use server";

import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAllFoods } from "@/lib/data/foods";
import { libraryChanged } from "@/lib/data/library";
import { dishSchema, productSchema, productVerified, type DishInput, type ProductInput } from "@/lib/food-form";
import { heavyText } from "@/lib/heavy";
import { todayISO } from "@/lib/health";
import { foodHeavyReasons, indexFoods, mondayOf } from "@/lib/nutrition";
import { addDays } from "@/lib/training/plan";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const FAIL: ActionResult = { ok: false, error: "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед." };
const FIX = "Хатоҳоро ислоҳ кунед";
const MEDIA = () => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/`;

/** Маҳсулот (рақам дар 100 г + манбаъ). Рақами таомҳо бо он худкор аз нав ҳисоб мешавад (триггери база). */
export async function saveProduct(id: number | null, input: ProductInput): Promise<ActionResult> {
  await requireUser(["admin"]);
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FIX, fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const verified = productVerified(d);
  const supabase = await createClient(); // RLS: танҳо админ менависад
  if (id && (!verified || !d.active)) {
    const { count } = await supabase.from("food_recipe_items").select("recipe_id", { count: "exact", head: true }).eq("ingredient_id", id);
    if (count) return { ok: false, error: `Ин маҳсулот дар ${count} таом аст: рақамҳо ва манбаъ бояд пурра бошанд ва онро пинҳон кардан мумкин нест` };
  }
  const row = {
    ...d, name_alt: d.name_alt || null, portion_g: d.portion_g!, portion_label: d.portion_label || null,
    source: d.source || null, source_url: d.source_url || null, verified, needs_verification: !verified,
  };
  const { data, error } = id
    ? await supabase.from("foods").update(row).eq("id", id).eq("is_recipe", false).select("id").single()
    : await supabase.from("foods").insert({ ...row, slug: `p_${randomUUID().slice(0, 8)}` }).select("id").single();
  if (error) return FAIL;
  libraryChanged();
  return {
    ok: true, data: { id: String(data.id) },
    message: verified ? "Нигоҳ дошта шуд" : "Нигоҳ дошта шуд. Бе рақам ва манбаъ ба мизоҷон нишон дода намешавад.",
  };
}

/** Таом: ном, қадамҳо, вақт ва «дар меню». Хӯроки вазнин ба меню намедарояд. */
export async function saveDish(id: number, input: DishInput): Promise<ActionResult> {
  await requireUser(["admin"]);
  const parsed = dishSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: FIX, fields: fieldErrors(parsed.error) };
  const d = parsed.data;
  const foods = await getAllFoods();
  const food = foods.find((f) => f.id === id);
  if (!food?.is_recipe) return FAIL;
  if (d.on_menu) {
    const g = Number(food.portion_g), kcal = (Number(food.kcal_100 ?? 0) * g) / 100;
    if (food.verified === false || !kcal) return { ok: false, error: "Рақам ё манбаъи таркибаш пурра нест: ба меню намедарояд" };
    // ҳиссаи рӯз барои ҳар мизоҷ алоҳида дар меню санҷида мешавад, ин ҷо танҳо худи таом
    const why = foodHeavyReasons({ ...food, name_tj: d.name_tj, name_alt: d.name_alt }, kcal, g, Infinity, indexFoods(foods));
    if (why.length) return { ok: false, error: `Хӯроки вазнин, ба меню намедарояд: ${heavyText(why)}` };
    if (!d.steps.length || !d.cook_minutes) return { ok: false, error: "Барои меню вақт ва қадамҳои пухтан лозим" };
  }
  // таоми нав ба менюи худкор аз душанбеи оянда медарояд: барои ин ҳафта мардум аллакай бозор кардаанд
  const next = d.on_menu && !food.on_menu && "menu_from" in food ? addDays(mondayOf(todayISO()), 7) : null;
  const { error } = await (await createClient()).from("foods").update({ ...d, name_alt: d.name_alt || null, ...(next && { menu_from: next }) }).eq("id", id);
  if (error) return FAIL;
  libraryChanged();
  return { ok: true, message: next ? "Нигоҳ дошта шуд. Ба менюи худкор аз душанбе медарояд, дар «Иваз кардан» ҳозир ҳаст." : "Нигоҳ дошта шуд" };
}

/** Акси воқеӣ: танҳо файли худи захира (дар браузер фишурда шуда). null — акс нест мешавад, расм бармегардад. */
export async function setFoodImage(id: number, url: string | null): Promise<ActionResult> {
  await requireUser(["admin"]);
  if (url !== null && !url.startsWith(`${MEDIA()}foods/`)) return FAIL;
  const supabase = await createClient();
  const { data: old } = await supabase.from("foods").select("image_url").eq("id", id).single();
  const { error } = await supabase.from("foods").update({ image_url: url }).eq("id", id);
  if (error) return FAIL;
  libraryChanged();
  if (old?.image_url && old.image_url !== url && old.image_url.startsWith(MEDIA())) {
    await createAdminClient().storage.from("exercise-media").remove([old.image_url.slice(MEDIA().length)]);
  }
  return { ok: true, message: url ? "Акс нигоҳ дошта шуд" : "Акс нест карда шуд" };
}
