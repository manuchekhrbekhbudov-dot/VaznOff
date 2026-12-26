import "server-only";
import { cache } from "react";
import { createClient } from "../supabase/server";

/** База чанд сония ҷавоб надиҳад, саҳифаи хато нишон дода мешавад (на интизории беохир) */
export const DB_WAIT_MS = 8000;

/**
 * Сатри мизоҷ. Хато бошад, мепартояд: пештар хатои базаро «мизоҷ нест» мефаҳмидем ва ӯро ба «Профил» мефиристодем.
 */
export async function readClientRow(userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("client_profiles").select("*, city:cities(name), gym:gyms(name, approved)")
    .eq("user_id", userId).abortSignal(AbortSignal.timeout(DB_WAIT_MS)).maybeSingle();
  if (error) throw new Error(`DB no answer: ${error.message}`);
  return data;
}

/** Ҳамон сатр, як бор дар як дархост: қолаб, саҳифа ва барномаи машқ аз як хондан мегиранд */
export const clientRow = cache(readClientRow);

/** Вазнҳои мизоҷ бо ислоҳи тренер, аз кӯҳна ба нав. База дар як ҷавоб то 1000 сатр медиҳад: навтаринҳо мемонанд. */
export const clientWeights = cache(async (userId: string): Promise<{ date: string; kg: number }[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("effective_weights").select("weight, log_date")
    .eq("client_id", userId).order("log_date", { ascending: false }).limit(1000).abortSignal(AbortSignal.timeout(DB_WAIT_MS));
  if (error) throw new Error(`DB no answer: ${error.message}`);
  return data.flatMap((w) => (w.log_date && w.weight != null ? [{ date: w.log_date, kg: Number(w.weight) }] : [])).reverse();
});
