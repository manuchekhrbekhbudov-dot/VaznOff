import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../database.types";
import { dbFetch } from "./wait";

/**
 * Клиенти service_role — RLS-ро давр мезанад. ТАНҲО дар сервер ва танҳо пас аз санҷиши ҳуқуқ.
 */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY гузошта нашудааст");
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: dbFetch },
  });
}
