import "server-only";
import { createClient } from "../supabase/server";

/** Шаҳрҳо ва залҳои тасдиқшуда (ҳамчунин зали худи корбар, агар ҳанӯз тасдиқ нашуда бошад) */
export async function getPlaces() {
  const supabase = await createClient();
  const [{ data: cities }, { data: gyms }] = await Promise.all([
    supabase.from("cities").select("id, name").order("sort").order("name"),
    supabase.from("gyms").select("id, city_id, name").is("merged_into_id", null).order("name"),
  ]);
  return { cities: cities ?? [], gyms: gyms ?? [] };
}
