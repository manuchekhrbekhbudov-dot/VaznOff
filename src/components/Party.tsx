"use client";

import { useEffect, useRef } from "react";
import { calm, fireworks } from "./fx";
import { IconTrophy } from "./icons";

/** Мушакбозӣ як бор, вақте ҷузъ пайдо мешавад */
export function Fireworks({ shots = 6 }: { shots?: number }) {
  useEffect(() => { fireworks(shots); }, [shots]);
  return null;
}

/** Тренировка тамом: карта бо нур ва мушак. Баъд «finished» аз суроға меравад, то ҷашн рӯзи дигар такрор нашавад. */
export function Finished({ text }: { text?: string }) {
  useEffect(() => {
    fireworks(8);
    const t = setTimeout(() => history.replaceState(history.state, "", location.pathname), 4500);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" className="party-card">
      <span className="coin h-14 w-14"><IconTrophy size={30} /></span>
      <p><b>Офарин! Тренировка тамом шуд.</b>{text && <span>{text}</span>}</p>
    </div>
  );
}

/** Рақам аз `from` то `value` медавад; баъд ҳар тағйир ҳам. Матни аввал аз сервер аст. */
export function CountUp({ value, from = 0 }: { value: number; from?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef<number>(from);
  useEffect(() => {
    const a = shown.current, put = (v: number) => { shown.current = v; if (el.current) el.current.textContent = String(v); };
    if (a === value || calm()) return put(value);
    const t0 = performance.now(), ms = Math.min(1100, 500 + Math.abs(value - a) / 2);
    let raf = requestAnimationFrame(function frame(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / ms));
      put(Math.round(a + (value - a) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span ref={el}>{value}</span>;
}
