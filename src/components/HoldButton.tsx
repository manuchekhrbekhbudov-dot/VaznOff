"use client";

import { useEffect, useRef, useState } from "react";

const HOLD_MS = 3000;

/**
 * Имзо: тугмаро 3 сония пахш карда истодан лозим, то одам беандеша қабул накунад.
 * Бо клавиатура ҳамин хел (Enter ё фосила). Хонандаи экран пахши дарозро намедонад: барои он як пахш кифоя аст.
 */
export function HoldButton({ ready, onBlocked, onDone, pending }: {
  /** Ҳамаи бандҳо қабул шудаанд */
  ready: boolean; onBlocked: () => void; onDone: () => void; pending: boolean;
}) {
  const [part, setPart] = useState(0);
  const [early, setEarly] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const clear = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  useEffect(() => clear, []);

  function start() {
    if (pending || timer.current) return;
    if (!ready) return onBlocked();
    setEarly(false);
    const from = performance.now();
    timer.current = setInterval(() => {
      const x = Math.min(1, (performance.now() - from) / HOLD_MS);
      if (x < 1) return setPart(x);
      clear();
      setPart(0);
      navigator.vibrate?.(150);
      onDone();
    }, 50);
  }
  function stop() {
    if (!timer.current) return;
    clear();
    setPart(0);
    setEarly(true);
  }

  const holding = part > 0;
  return (
    <div className="space-y-2">
      <button type="button" disabled={pending} aria-describedby="hold-hint"
        className="btn btn-primary relative w-full touch-none select-none overflow-hidden [-webkit-touch-callout:none]"
        onPointerDown={(e) => { if (e.button === 0) start(); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) start(); } }}
        onKeyUp={stop} onBlur={stop}
        onClick={(e) => { if (e.detail === 0 && !pending) { if (ready) onDone(); else onBlocked(); } }}>
        <span aria-hidden="true" className="absolute inset-0 origin-left bg-black/35" style={{ transform: `scaleX(${part})` }} />
        <span className="relative">{pending ? "Сабт шуда истодааст…" : holding ? `Пахш карда истед: ${Math.ceil((1 - part) * (HOLD_MS / 1000))}` : "Имзо мекунам"}</span>
      </button>
      <p id="hold-hint" role={early ? "status" : undefined} className={`text-center text-sm ${early ? "font-semibold text-warn-ink" : "text-fg-muted"}`}>
        {early ? "Барвақт раҳо кардед. Тугмаро 3 сония пахш карда истед" : "Барои имзо тугмаро 3 сония пахш карда истед"}
      </p>
    </div>
  );
}
