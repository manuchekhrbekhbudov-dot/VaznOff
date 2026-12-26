import "server-only";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { createClient } from "../supabase/server";
import { dbFetch } from "../supabase/wait";

/** Шаҳрҳо ва залҳои тасдиқшуда (ҳамчунин зали худи корбар, агар ҳанӯз тасдиқ нашуда бошад) */
export async function getPlaces() {
  const supabase = await createClient();
  const [{ data: cities }, { data: gyms }] = await Promise.all([
    supabase.from("cities").select("id, name").order("sort").order("name").throwOnError(),
    supabase.from("gyms").select("id, city_id, name").is("merged_into_id", null).order("name").throwOnError(),
  ]);
  return { cities, gyms };
}

/**
 * Шаҳрҳо ва залҳои тасдиқшуда барои меҳмон (саҳифаҳои статикии сабти ном).
 * Бе cookie — бо калиди оммавӣ (anon), ҳамон чизе ки меҳмон мебинад.
 */
export async function getPublicPlaces() {
  const supabase = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: dbFetch },
  });
  const [c, g] = await Promise.all([
    supabase.from("cities").select("id, name").order("sort").order("name"),
    supabase.from("gyms").select("id, city_id, name").is("merged_into_id", null).order("name"),
  ]);
  // Хато бошад — саҳифаи кӯҳна мемонад (рӯйхати холӣ нашр намешавад)
  if (c.error || g.error) throw new Error("Рӯйхати шаҳру залҳо бор нашуд");
  return { cities: c.data ?? [], gyms: g.data ?? [] };
}
