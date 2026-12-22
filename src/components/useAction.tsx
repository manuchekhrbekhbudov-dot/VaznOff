"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui";
import type { ActionResult } from "@/app/actions/account";

/** Амали сервер + паёми натиҷа + хатоҳои майдонҳо (ҳамаашон бо забони тоҷикӣ) */
export function useAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const run = (fn: () => Promise<ActionResult>, after?: () => void) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: r.message ?? "Нигоҳ дошта шуд" } : { ok: false, text: r.error });
    setErrors(r.ok ? {} : r.fields ?? {});
    if (r.ok) { after?.(); router.refresh(); }
  });
  return { pending, msg, errors, run, setMsg, setErrors };
}

export const Msg = ({ m }: { m: { ok: boolean; text: string } | null }) =>
  m ? <Alert tone={m.ok ? "success" : "error"}>{m.text}</Alert> : null;
