"use client";

import { useState, useTransition } from "react";
import { Alert } from "@/components/ui";
import type { ActionResult } from "@/app/actions/account";
import { ask } from "@/lib/net";

/**
 * Амали сервер + паёми натиҷа + хатоҳои майдонҳо (ҳамаашон бо забони тоҷикӣ).
 * Саҳифаро худи амал нав мекунад (refresh ё revalidatePath дар он): ҷавобаш саҳифаи навро дорад, router.refresh() зиёдатист.
 */
export function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (fn: () => Promise<ActionResult>, after?: () => void) => start(async () => {
    const r = await ask(fn);
    setMsg(r.ok ? { ok: true, text: r.message ?? "Нигоҳ дошта шуд" } : { ok: false, text: r.error });
    setErrors(r.ok ? {} : r.fields ?? {});
    if (r.ok) after?.();
  });
  return { pending, msg, errors, run, setMsg, setErrors };
}

export const Msg = ({ m }: { m: { ok: boolean; text: string } | null }) =>
  m ? <Alert tone={m.ok ? "success" : "error"}>{m.text}</Alert> : null;
