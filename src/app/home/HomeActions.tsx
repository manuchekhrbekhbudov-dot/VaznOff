"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "@/components/ui";
import { answerDeload, answerLevelOffer, markNotificationRead } from "@/app/actions/training";
import type { ActionResult } from "@/app/actions/account";

function TwoButtons({ yes, no, onYes, onNo }: {
  yes: string; no: string; onYes: () => Promise<ActionResult>; onNo: () => Promise<ActionResult>;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? r.message ?? null : r.error);
    router.refresh();
  });
  if (msg) return <p className="text-sm font-semibold">{msg}</p>;
  return (
    <div className="mt-3 flex gap-2">
      <Button className="w-auto flex-1" disabled={pending} onClick={() => run(onYes)}>{yes}</Button>
      <Button className="w-auto flex-1" variant="secondary" disabled={pending} onClick={() => run(onNo)}>{no}</Button>
    </div>
  );
}

export function LevelOffer({ label }: { label: string }) {
  return (
    <Alert tone="success" title={`Сатҳро ба «${label}» баланд кунем?`}>
      <p>Шумо марҳиларо бомуваффақият тамом кардед. Бо сатҳи нав давомнокӣ, рӯзҳо ва вазни гантел ҳам иваз мешаванд.</p>
      <TwoButtons yes="Ҳа, баланд кун" no="Ҳоло не" onYes={() => answerLevelOffer(true)} onNo={() => answerLevelOffer(false)} />
    </Alert>
  );
}

export function DeloadOffer() {
  return (
    <Alert tone="info" title="Хуш омадед! Аз ҳафтаи сабук оғоз кунем?">
      <p>Шумо 2 ҳафта ё зиёдтар тренировка накардед. Пешниҳод: як ҳафта вазни гантел 20% камтар, то бадан одат кунад.</p>
      <TwoButtons yes="Ҳа, ҳафтаи сабук" no="Не, муқаррарӣ" onYes={() => answerDeload(true)} onNo={() => answerDeload(false)} />
    </Alert>
  );
}

export function NotificationItem({ id, title, body }: { id: number; title: string; body: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        {body && <p className="text-sm text-slate-600">{body}</p>}
      </div>
      <button type="button" disabled={pending} aria-label="Хондам"
        onClick={() => start(async () => { await markNotificationRead(id); router.refresh(); })}
        className="min-h-11 min-w-11 rounded-xl text-slate-500 ring-1 ring-slate-200">✓</button>
    </div>
  );
}
