"use client";

import { useMemo, type CSSProperties } from "react";
import { ScaleBar } from "./ScaleBar";
import { useSound } from "./beep";
import { IconMute, IconSound } from "./icons";
import { mmss } from "@/lib/clock";
import { timeTicks } from "@/lib/scale";

/** Таймери калон дар ҳамон шкалаи тарозу: рақам хурд мешавад, ақрабак то 0 меравад. leftMs — мс-и боқимонда. */
export function TimeScale({ total, leftMs, running, tone = "work" }: { total: number; leftMs: number; running: boolean; tone?: "work" | "rest" }) {
  const ticks = useMemo(() => timeTicks(total), [total]);
  const left = Math.ceil(leftMs / 1000);
  const p = total > 0 ? Math.min(100, Math.max(0, 100 - leftMs / (total * 10))) : 0;
  return (
    <div className="relative">
      <div role="timer" aria-label={`Вақти боқимонда ${mmss(left)}`} className={`scale time-scale is-${tone} ${running ? "is-live" : ""}`} style={{ "--p": p } as CSSProperties}>
        <div aria-hidden="true">
          <p className="time-now">{mmss(left)}</p>
          <ScaleBar ticks={ticks} text={(s) => (total > 600 ? String(s / 60) : mmss(s))} />
        </div>
      </div>
      <SoundButton className="absolute -right-2 -top-1 rounded-full" />
    </div>
  );
}

/** Садои таймер: фаъол ё хомӯш, интихоб дар телефон мемонад */
export function SoundButton({ className = "" }: { className?: string }) {
  const [sound, toggle] = useSound();
  return (
    <button type="button" onClick={toggle} aria-pressed={sound} aria-label="Садои таймер" className={`grid h-11 w-11 place-items-center text-fg-muted ${className}`}>
      {sound ? <IconSound size={22} /> : <IconMute size={22} />}
    </button>
  );
}
