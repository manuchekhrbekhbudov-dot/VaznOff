import type { SupabaseClient } from "@supabase/supabase-js";

/** База чанд сония ҷавоб надиҳад, дархост қатъ мешавад: одам саҳифаи хатои фаҳморо мебинад, на интизории беохир */
const DB_MS = 8000;
/** Акс калонтар аст */
const FILE_MS = 30_000;

/** fetch барои Supabase дар сервер, бо ҳадди вақт */
export const dbFetch: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const limit = AbortSignal.timeout(url.includes("/storage/v1/") ? FILE_MS : DB_MS);
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit });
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
