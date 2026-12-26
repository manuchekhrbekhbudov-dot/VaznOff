import type { SupabaseClient } from "@supabase/supabase-js";

/** База чанд сония ҷавоб надиҳад, дархост қатъ мешавад: одам саҳифаи хатои фаҳморо мебинад, на интизории беохир */
const DB_MS = 8000;
/** Акс калонтар аст */
const FILE_MS = 30_000;

/** Нишонаи proxy барои саҳифа: сервери вуруд хомӯш аст, дубора интизор нашав */
export const SILENT = "x-vz-silent";

/** fetch барои Supabase дар сервер, бо ҳадди вақт */
export const dbFetch: typeof fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const limit = AbortSignal.timeout(url.includes("/storage/v1/") ? FILE_MS : DB_MS);
  try {
    return await fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
  } catch (e) {
    // Китобхона баъди хатои шабака се бори дигар мепурсад (хуб: қатъи лаҳзагӣ намоён намешавад).
    // Баъди 8 сонияи хомӯшӣ такрор карданро манъ мекунем: саҳифа 40 сония интизор мешуд.
    throw limit.aborted ? new DOMException("Supabase no answer", "AbortError") : e;
  }
};

/**
 * Сессияи корбар. `unsure`: Supabase ҷавоб надод, пас «ворид нашудааст» гуфтан нодуруст аст: пештар дар чунин ҳолат
 * одам ба саҳифаи вуруд партофта мешуд. Китобхона худаш то 30 сония такрор мекунад, мо ин қадар интизор намешавем.
 */
export async function readClaims(auth: Pick<SupabaseClient["auth"], "getClaims">) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<null>((ok) => { timer = setTimeout(ok, DB_MS, null); });
  const answer = await Promise.race([auth.getClaims(), late]);
  clearTimeout(timer);
  return { claims: answer?.data?.claims ?? null, unsure: !answer || answer.error?.name === "AuthRetryableFetchError" };
}
