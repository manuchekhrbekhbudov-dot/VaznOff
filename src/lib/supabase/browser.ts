import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../database.types";

/** Дар браузер танҳо аз ./client.ts бор мешавад (≈ 63 КБ) */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
