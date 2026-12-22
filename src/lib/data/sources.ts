import "server-only";
import { unstable_cache } from "next/cache";
import { createAdminClient } from "../supabase/admin";

export type MetRow = { met: number; code: string; name: string; exercises: string[] };
export type ProductRow = { name: string; kcal: number; ndb: string | null; url: string };

/** Танҳо маълумоти оммавии китобхона (ном, MET, калория, манбаъ), ҳеҷ чизи корбарон. Як соат дар хотира мемонад. */
const load = unstable_cache(async (): Promise<{ mets: MetRow[]; products: ProductRow[] }> => {
  const admin = createAdminClient();
  const [ex, fo] = await Promise.all([
    admin.from("exercises").select("name_tj, met, met_code, met_name").eq("active", true).eq("verified", true).order("met", { ascending: false }).order("name_tj"),
    admin.from("foods").select("name_tj, kcal_100, usda_ndb, source_url").eq("active", true).eq("verified", true).not("source_url", "is", null).not("kcal_100", "is", null).order("name_tj"),
  ]);
  // хато дар хотира нигоҳ дошта намешавад
  if (ex.error || fo.error) throw new Error(ex.error?.message ?? fo.error?.message);
  const mets: MetRow[] = [];
  for (const e of ex.data) {
    if (e.met == null || !e.met_code) continue;
    const row = mets.find((m) => m.code === e.met_code);
    if (row) row.exercises.push(e.name_tj);
    else mets.push({ met: Number(e.met), code: e.met_code, name: e.met_name ?? "", exercises: [e.name_tj] });
  }
  return { mets, products: fo.data.map((f) => ({ name: f.name_tj, kcal: Number(f.kcal_100), ndb: f.usda_ndb, url: f.source_url! })) };
}, ["public-sources"], { revalidate: 3600, tags: ["library"] });

/** Ҷадвалҳои китобхона барои /sources. Агар база ҷавоб надиҳад, саҳифа бе ҷадвал кушода мешавад. */
export async function getLibrarySources(): Promise<{ mets: MetRow[]; products: ProductRow[] }> {
  try {
    return await load();
  } catch (e) {
    console.error("sources:", e instanceof Error ? e.message : e);
    return { mets: [], products: [] };
  }
}
