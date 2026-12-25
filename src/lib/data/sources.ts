import "server-only";
import { unstable_cache } from "next/cache";
import { inMemory } from "../memo";
import { createAdminClient } from "../supabase/admin";
import { LIBRARY_CACHE } from "./library";

/** alt = «English / Русский»: барои саҳифаи русӣ ва англисӣ */
export type LibraryName = { tg: string; alt: string | null };
export type MetRow = { met: number; code: string; name: string; exercises: LibraryName[] };
export type ProductRow = LibraryName & { kcal: number; ndb: string | null; url: string };

/** Танҳо маълумоти оммавии китобхона (ном, MET, калория, манбаъ), ҳеҷ чизи корбарон. Як соат дар хотира мемонад. */
const load = unstable_cache(async (): Promise<{ mets: MetRow[]; products: ProductRow[] }> => {
  const admin = createAdminClient();
  const [ex, fo] = await Promise.all([
    admin.from("exercises").select("name_tj, name_alt, met, met_code, met_name").eq("active", true).eq("verified", true).order("met", { ascending: false }).order("name_tj"),
    admin.from("foods").select("name_tj, name_alt, kcal_100, usda_ndb, source_url").eq("active", true).eq("verified", true).not("source_url", "is", null).not("kcal_100", "is", null).order("name_tj"),
  ]);
  // хато дар хотира нигоҳ дошта намешавад
  if (ex.error || fo.error) throw new Error(ex.error?.message ?? fo.error?.message);
  const mets: MetRow[] = [];
  for (const e of ex.data) {
    if (e.met == null || !e.met_code) continue;
    const row = mets.find((m) => m.code === e.met_code);
    const name = { tg: e.name_tj, alt: e.name_alt };
    if (row) row.exercises.push(name);
    else mets.push({ met: Number(e.met), code: e.met_code, name: e.met_name ?? "", exercises: [name] });
  }
  return { mets, products: fo.data.map((f) => ({ tg: f.name_tj, alt: f.name_alt, kcal: Number(f.kcal_100), ndb: f.usda_ndb, url: f.source_url! })) };
}, ["public-sources-2"], { revalidate: 3600, tags: ["library"] });

/** Барои русӣ ва англисӣ: номи ҳамаи машқҳо ва хӯрокҳо, [тоҷикӣ, «English / Русский»] */
const loadNames = unstable_cache(async (): Promise<[string, string | null][]> => {
  const admin = createAdminClient();
  const [ex, fo] = await Promise.all([admin.from("exercises").select("name_tj, name_alt").order("id"), admin.from("foods").select("name_tj, name_alt").order("id")]);
  if (ex.error || fo.error) throw new Error(ex.error?.message ?? fo.error?.message);
  return [...ex.data, ...fo.data].map((r) => [r.name_tj, r.name_alt]);
}, ["library-names-1"], LIBRARY_CACHE);
const names = inMemory(loadNames);
/** Агар база ҷавоб надиҳад, номҳо тоҷикӣ мемонанд, саҳифа вайрон намешавад */
export const getLibraryNames = () => names().catch((e: unknown) => { console.error("names:", e instanceof Error ? e.message : e); return []; });

/** Ҷадвалҳои китобхона барои /sources. Агар база ҷавоб надиҳад, саҳифа бе ҷадвал кушода мешавад. */
export async function getLibrarySources(): Promise<{ mets: MetRow[]; products: ProductRow[] }> {
  try {
    return await load();
  } catch (e) {
    console.error("sources:", e instanceof Error ? e.message : e);
    return { mets: [], products: [] };
  }
}
