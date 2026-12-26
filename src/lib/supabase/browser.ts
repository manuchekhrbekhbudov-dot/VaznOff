import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../database.types";

/** Интернети суст ҷавоби калонро дер меорад; бе ҳад тугмаи «Ворид шудан» дақиқаҳо тоб мехӯрд */
const ANSWER_MS = 20_000;
/** Акс ва видео */
const FILE_MS = 120_000;

/** Дар браузер танҳо аз ./client.ts бор мешавад (≈ 63 КБ) */
export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        // AbortSignal.timeout дар Safari то 16 нест: он ҷо танҳо ҳадди худи браузер мемонад
        fetch: (input, init) => fetch(input, {
          ...init, signal: init?.signal ?? AbortSignal.timeout?.(String(input).includes("/storage/v1/") ? FILE_MS : ANSWER_MS),
        }),
      },
    },
  );
}
