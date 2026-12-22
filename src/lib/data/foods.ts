import "server-only";
import { cache } from "react";
import { createClient } from "../supabase/server";
import { addDays } from "../training/plan";
import { buildWeekMenu, mondayOf, type FoodRow, type Meal, type MenuPick } from "../nutrition";
import type { ClientProfile } from "./client";

const PAGE = 1000;

/** Ҳамаи хӯрокҳои фаъол бо таркибашон. `select("*")`: то миграция сутунҳои нав набошанд ҳам, саҳифа кор мекунад. */
export const getFoods = cache(async (): Promise<(FoodRow & { needs_verification: boolean })[]> => {
  const supabase = await createClient();
  const items: { recipe_id: number; ingredient_id: number; grams: number }[] = [];
  const loadItems = async () => {
    for (let from = 0; ; from += PAGE) {
      const { data } = await supabase.from("food_recipe_items").select("recipe_id, ingredient_id, grams")
        .order("recipe_id").order("grams", { ascending: false }).order("ingredient_id").range(from, from + PAGE - 1);
      items.push(...(data ?? []));
      if ((data ?? []).length < PAGE) return;
    }
  };
  const [{ data: foods }] = await Promise.all([
    supabase.from("foods").select("*").eq("active", true).order("name_tj"),
    loadItems(),
  ]);
  const parts = new Map<number, { food_id: number; grams: number }[]>();
  for (const i of items) {
    const list = parts.get(i.recipe_id) ?? [];
    list.push({ food_id: i.ingredient_id, grams: Number(i.grams) });
    parts.set(i.recipe_id, list);
  }
  return (foods ?? []).filter((f) => f.verified !== false).map((f) => ({ ...f, parts: parts.get(f.id) ?? [] })) as (FoodRow & { needs_verification: boolean })[];
});

/** Ивазҳои мизоҷ ва пешниҳодҳои тренер барои як ҳафта */
export async function getPicks(clientId: string, date: string): Promise<MenuPick[]> {
  const supabase = await createClient();
  const monday = mondayOf(date);
  const { data } = await supabase.from("menu_picks")
    .select("menu_date, meal, food_id, custom_name, custom_kcal, grams, set_by, note")
    .eq("client_id", clientId).gte("menu_date", monday).lte("menu_date", addDays(monday, 6));
  return (data ?? []).map((r) => ({
    date: r.menu_date, meal: r.meal as Meal, food_id: r.food_id, custom_name: r.custom_name,
    custom_kcal: r.custom_kcal == null ? null : Number(r.custom_kcal), grams: r.grams == null ? null : Number(r.grams),
    set_by: r.set_by === "trainer" ? "trainer" : "client", note: r.note,
  }));
}

/** Менюи ҳафтаи мизоҷ: як ҷо барои «Имрӯз», «Хӯрок», саҳифаи тренер ва чат */
export async function getWeekMenu(clientId: string, p: ClientProfile, date: string) {
  const [foods, picks] = await Promise.all([getFoods(), getPicks(clientId, date)]);
  const week = buildWeekMenu({ foods, date, targets: p.targets, basis: p.weekTargets, seed: clientId, picks });
  return { foods, picks, week };
}
