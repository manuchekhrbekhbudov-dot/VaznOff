"use server";

import { z } from "zod";
import { reportError } from "@/lib/error-report";

const Input = z.object({ route: z.string().max(300), message: z.string().max(2000) });

/** Хато дар браузери корбар. Барои меҳмон ҳам кушода аст, пас дар як соат на зиёда аз 3 хабар ба админ меравад. */
export async function reportBrowserError(input: unknown): Promise<void> {
  const p = Input.safeParse(input);
  if (p.success) await reportError({ place: "browser", ...p.data });
}
