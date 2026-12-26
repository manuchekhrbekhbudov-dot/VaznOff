"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Alert, Button, buttonClass } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { WeightScale } from "@/components/WeightScale";
import { fireworks, floatText, nudge } from "@/components/fx";
import { IconBell, IconCheck, IconClose, IconMinus, IconPlus, IconScale } from "@/components/icons";
import { answerDeload, answerLevelOffer, markNotificationRead } from "@/app/actions/training";
import { logMenuMeal } from "@/app/actions/food";
import { logWeight } from "@/app/actions/progress";
import { dec, decFixed } from "@/lib/format";
import type { Meal } from "@/lib/nutrition";
import { ask } from "@/lib/net";
import { ODD_JUMP_KG } from "@/lib/progress";
import type { ActionResult } from "@/app/actions/account";

function TwoButtons({ yes, no, onYes, onNo }: {
  yes: string; no: string; onYes: () => Promise<ActionResult>; onNo: () => Promise<ActionResult>;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>) => start(async () => {
    const r = await ask(fn);
    setMsg(r.ok ? r.message ?? null : r.error);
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
  const [pending, start] = useTransition();
  return (
    <li data-leaving={pending || undefined} className="note-row flex items-start gap-3 py-2.5">
      <IconBell size={20} className="mt-0.5 shrink-0 text-brand-ink" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{title}</p>
        {body && <p className="text-sm text-fg-muted">{body}</p>}
      </div>
      <button type="button" disabled={pending} aria-label="Хондам"
        onClick={() => start(async () => { await ask(() => markNotificationRead(id)); })}
        className="-my-1 grid min-h-11 min-w-11 place-items-center rounded-xl text-fg-subtle hover:bg-muted"><IconCheck size={20} /></button>
    </li>
  );
}

/** Тугмае, ки нигоҳ дошта шавад, такрор мекунад: то вазнро бо як ангушт зуд иваз кардан мумкин бошад */
function HoldButton({ onStep, label, children }: { onStep: () => void; label: string; children: ReactNode }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const step = useRef(onStep);
  useEffect(() => { step.current = onStep; });
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  const again = (ms: number) => {
    timer.current = setTimeout(() => { step.current(); again(Math.max(50, ms * 0.8)); }, ms);
  };
  return (
    <button type="button" aria-label={label} className="sheet-step"
      onPointerDown={(e) => { if (e.button === 0) { step.current(); again(420); } }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      // клавиатура ва хонандаи экран: пахш бе ангушт (detail = 0)
      onClick={(e) => { if (e.detail === 0) step.current(); }}>{children}</button>
  );
}

const parseKg = (t: string) => Number(t.trim().replace(",", "."));

/** Вазнро навиштан бе баромадан аз «Имрӯз»: варақи поён, ақрабаки тарозу бо рақам ҳаракат мекунад */
export function WeighButton({ start, now, goal, due, main = false, plain = false, keep = false }: {
  start: number; now: number; goal: number; due: boolean; main?: boolean; keep?: boolean;
  /** бе шкалаи мақсад (мизоҷе, ки аввал бояд ба духтур равад) */
  plain?: boolean;
}) {
  const a = useAction();
  const box = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState(() => decFixed(now));
  const kg = parseKg(text);
  const ok = Number.isFinite(kg) && kg >= 30 && kg <= 300;
  const step = (d: number) => {
    setText((t) => {
      const v = parseKg(t);
      return decFixed(Math.min(300, Math.max(30, Math.round(((Number.isFinite(v) ? v : now) + d) * 10) / 10)));
    });
    nudge(box.current?.querySelector(".sheet-num") ?? null, d > 0);
  };
  const open = () => { a.setMsg(null); setText(decFixed(now)); box.current?.showModal(); };
  const save = () => {
    if (!ok || (Math.abs(kg - now) >= ODD_JUMP_KG && !confirm(`Вазни охирин ${dec(now)} кг буд. ${dec(kg)} кг дуруст аст?`))) return;
    a.run(() => logWeight({ kg: text }), () => {
      box.current?.close();
      // ҷашн танҳо вақте ки кам шудани вазн мақсад аст: на барои касе, ки вазнро нигоҳ медорад ё аввал ба духтур меравад
      const lost = Math.round((now - kg) * 10) / 10;
      if (keep || plain || lost <= 0 || lost >= ODD_JUMP_KG) return;
      floatText(document.querySelector(".hero-green .scale-bar"), `−${dec(lost)} кг`);
      if (kg <= goal) fireworks(9);
    });
  };
  const id = main ? "weigh-main" : "weigh";
  return (
    <>
      <button type="button" onClick={open}
        className={main ? buttonClass("primary", "min-h-14 text-lg") : buttonClass(due ? "primary" : "secondary", "w-auto shrink-0", { small: true })}>
        <IconScale size={main ? 24 : 20} /> {main ? "Вазни имрӯзро навиштан" : "Вазн"}
      </button>
      <dialog ref={box} aria-labelledby={`${id}-h`} className="sheet" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <form noValidate className="sheet-body" onSubmit={(e) => { e.preventDefault(); save(); }}>
          <div className="flex items-center justify-between gap-3">
            <h2 id={`${id}-h`} className="sec-title">Вазни имрӯз</h2>
            <button type="button" onClick={() => box.current?.close()} aria-label="Пӯшидан" className="grid h-11 w-11 place-items-center rounded-full bg-muted"><IconClose size={20} /></button>
          </div>
          <div className="flex items-center justify-between gap-3">
            <HoldButton label="0,1 кг кам кардан" onStep={() => step(-0.1)}><IconMinus size={26} /></HoldButton>
            <label className="flex min-w-0 items-baseline justify-center gap-1">
              <span className="sr-only">Вазни имрӯза (кг)</span>
              <input id={id} inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} className="sheet-num" />
              <span aria-hidden="true" className="font-semibold text-fg-subtle">кг</span>
            </label>
            <HoldButton label="0,1 кг зиёд кардан" onStep={() => step(0.1)}><IconPlus size={26} /></HoldButton>
          </div>
          {!plain && <WeightScale bare keep={keep} start={start} now={ok ? kg : now} goal={goal} settle={false} />}
          <p className="text-sm text-fg-muted">Охирин вазн: {dec(now)} кг. Саҳар, пеш аз хӯрок баркашед.</p>
          {!ok && <p role="alert" className="text-sm font-medium text-danger-ink">Вазн: рақам нависед, аз 30 то 300 кг</p>}
          {a.msg && !a.msg.ok && <Msg m={a.errors.kg ? { ok: false, text: a.errors.kg } : a.msg} />}
          <Button type="submit" loading={a.pending} disabled={!ok} className="min-h-14 text-lg">Нигоҳ доштан</Button>
        </form>
      </dialog>
    </>
  );
}

/** «Аз меню хӯрдам» бо як пахш */
export function LogMealButton({ date, meal, children }: { date: string; meal: Meal; children: ReactNode }) {
  const a = useAction();
  return (
    <div className="space-y-2">
      {a.msg && !a.msg.ok && <Msg m={a.msg} />}
      <Button loading={a.pending} className="min-h-14 text-lg" onClick={() => a.run(() => logMenuMeal({ date, meal }))}>
        {!a.pending && <IconCheck size={24} />} {children}
      </Button>
    </div>
  );
}
