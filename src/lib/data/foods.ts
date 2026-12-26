import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { inMemory } from "../memo";
import { createAdminClient } from "../supabase/admin";
import { createClient } from "../supabase/server";
import { addDays } from "../training/plan";
import { LIBRARY_CACHE, light } from "./library";
import { buildWeekMenu, mondayOf, type FoodRow, type Meal, type MenuPick } from "../nutrition";
import type { ClientProfile } from "./client";

const PAGE = 1000;

export type FoodFull = FoodRow & { needs_verification: boolean; active: boolean; is_recipe: boolean; source: string | null; source_url?: string | null };

/** `select("*")`: то миграция сутунҳои нав набошанд ҳам, саҳифа кор мекунад */
async function readFoods(db: Awaited<ReturnType<typeof createClient>>): Promise<FoodFull[]> {
  const items: { recipe_id: number; ingredient_id: number; grams: number }[] = [];
  const loadItems = async () => {
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await db.from("food_recipe_items").select("recipe_id, ingredient_id, grams")
        .order("recipe_id").order("grams", { ascending: false }).order("ingredient_id").range(from, from + PAGE - 1);
      if (error) throw new Error(error.message);
      items.push(...data);
      if (data.length < PAGE) return;
    }
  };
  const [{ data: foods, error }] = await Promise.all([
    db.from("foods").select("*").order("name_tj").order("id"),
    loadItems(),
  ]);
  // хато дар хотира нигоҳ дошта намешавад ва ҳамчун «меню холист» нишон дода намешавад
  if (error) throw new Error(error.message);
  const parts = new Map<number, { food_id: number; grams: number }[]>();
  for (const i of items) {
    const list = parts.get(i.recipe_id) ?? [];
    list.push({ food_id: i.ingredient_id, grams: Number(i.grams) });
    parts.set(i.recipe_id, list);
  }
  return foods.map((f) => ({ ...f, parts: parts.get(f.id) ?? [] })) as FoodFull[];
}

/** Барои админ: ҳамаи хӯрокҳо бо таркибашон, пинҳон ва бе манбаъ ҳам (RLS). Ҳар дафъа рост аз база. */
export const getAllFoods = cache(async () => readFoods(await createClient()));

/**
 * Хӯрокҳо барои меню, ҷустуҷӯ ва чат: танҳо фаъол ва бо манбаъ (RLS ҳам ҳаминро мекунад). Рӯйхат ба ҳама
 * якхела аст ва ҳеҷ чизи корбарон надорад, бинобар ин дар хотираи сервер мемонад, мисли getLibrary().
 */
const loadFoods = unstable_cache(async () => (await readFoods(createAdminClient())).filter((f) => f.active && f.verified !== false).map(light),
  ["foods-1"], LIBRARY_CACHE);
export const getFoods = cache(inMemory(loadFoods));

/** Ивазҳои мизоҷ ва пешниҳодҳои тренер барои ҳафтае, ки аз ин душанбе сар мешавад. Як бор дар як дархост. */
const weekPicks = cache(async (clientId: string, monday: string): Promise<MenuPick[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("menu_picks")
    .select("menu_date, meal, food_id, custom_name, custom_kcal, grams, set_by, note")
    .eq("client_id", clientId).gte("menu_date", monday).lte("menu_date", addDays(monday, 6));
  // бе ин ивазҳо хӯроки дигар нишон дода мешуд ва «Аз меню хӯрдам» онро менавишт
  if (error) throw new Error(`DB no answer: ${error.message}`);
  return data.map((r) => ({
    date: r.menu_date, meal: r.meal as Meal, food_id: r.food_id, custom_name: r.custom_name,
    custom_kcal: r.custom_kcal == null ? null : Number(r.custom_kcal), grams: r.grams == null ? null : Number(r.grams),
    set_by: r.set_by === "trainer" ? "trainer" : "client", note: r.note,
  }));
});
const getPicks = (clientId: string, date: string) => weekPicks(clientId, mondayOf(date));

/** Саҳифа онро ҳамроҳи профил мехонад, то баъди профил боз як бор ба база наравад. Натиҷаро getWeekMenu мегирад. */
export const preloadPicks = (clientId: string, date: string): void => { getPicks(clientId, date).catch(() => {}); };

/** Менюи ҳафтаи мизоҷ: як ҷо барои «Имрӯз», «Хӯрок», саҳифаи тренер ва чат */
export async function getWeekMenu(clientId: string, p: ClientProfile, date: string) {
  const [foods, picks] = await Promise.all([getFoods(), getPicks(clientId, date)]);
  const week = buildWeekMenu({ foods, date, targets: p.targets, basis: p.weekTargets, seed: clientId, picks });
  return { foods, picks, week };
}
