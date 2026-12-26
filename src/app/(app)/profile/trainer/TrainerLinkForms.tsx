"use client";

import { useState, useTransition } from "react";
import { Button, Field, Input } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { endMyTrainer, findTrainerByCode, requestTrainer, type FoundTrainer } from "@/app/actions/trainer";
import { ask } from "@/lib/net";

export function CodeSearch() {
  const a = useAction();
  const [code, setCode] = useState("");
  const [found, setFound] = useState<FoundTrainer | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <form noValidate className="space-y-3" onSubmit={(e) => {
        e.preventDefault();
        setFound(null); setErr(null);
        start(async () => {
          const r = await ask(() => findTrainerByCode(code));
          if (r.ok) setFound(r.trainer); else setErr(r.error);
        });
      }}>
        <Field label="Рамзи даъвати тренер" htmlFor="tcode" error={err ?? undefined} hint="Рамзро аз худи тренер пурсед">
          <div className="flex gap-2">
            <Input id="tcode" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters"
              autoComplete="off" placeholder="масалан AB12CD" invalid={!!err} className="font-mono text-lg tracking-widest placeholder:font-sans placeholder:text-base placeholder:tracking-normal" />
            <Button type="submit" loading={pending} className="w-auto shrink-0 px-5" disabled={code.trim().length < 4}>Ёфтан</Button>
          </div>
        </Field>
      </form>
      {found && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-soft p-4 ring-1 ring-brand-line">
          <div className="min-w-0">
            <p className="font-bold" translate="no">{found.full_name}</p>
            {found.city && <p className="text-sm text-fg-muted"><span data-xl="city">{found.city}</span></p>}
          </div>
          <Button className="btn-sm w-auto" loading={a.pending} onClick={() => a.run(() => requestTrainer(found.id))}>Дархост</Button>
        </div>
      )}
      <Msg m={a.msg} />
    </div>
  );
}

export function RequestButton({ trainerId }: { trainerId: string }) {
  const a = useAction();
  return (
    <div className="shrink-0 text-right">
      <Button className="btn-sm w-auto" variant="secondary" loading={a.pending} onClick={() => a.run(() => requestTrainer(trainerId))}>Дархост</Button>
      {a.msg && !a.msg.ok && <p role="alert" className="mt-1 max-w-44 text-xs text-danger-ink">{a.msg.text}</p>}
    </div>
  );
}

export function EndButton({ pending }: { pending: boolean }) {
  const a = useAction();
  return (
    <div className="space-y-2">
      <Button variant="secondary" loading={a.pending}
        onClick={() => { if (confirm(pending ? "Дархостро бекор кунем?" : "Тренерро бекор кунем? Ӯ дигар маълумоти шуморо намебинад. Таърихи шумо нигоҳ дошта мешавад.")) a.run(() => endMyTrainer()); }}>
        {pending ? "Дархостро бекор кардан" : "Тренерро бекор кардан"}
      </Button>
      <Msg m={a.msg} />
    </div>
  );
}
