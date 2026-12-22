"use client";

import { useEffect, useMemo, useRef } from "react";
import { dec, decFixed } from "@/lib/format";
import { scaleMarks, scalePercent, scaleTicks } from "@/lib/scale";

/**
 * «Хати тарозу» — шкалаи тарозу аз вазни аввал то мақсад. Рақами калон ва ақрабак рӯи он меистанд.
 * Ҳангоми кушодан ва ҳангоми иваз шудани вазн ақрабак мисли тарозуи ҳақиқӣ каме меларзад ва меистад.
 * Бо prefers-reduced-motion ҳаракат нест.
 */
export function WeightScale({ start, now, goal, size = "md", settle = true, bare = false, className = "" }: {
  start: number; now: number; goal: number; size?: "sm" | "md" | "lg"; settle?: boolean;
  /** танҳо шкала ва ақрабак, бе рақами калон (вақте рақам дар майдони навиштан аст) */
  bare?: boolean; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const shown = useRef(now);
  const ticks = useMemo(() => scaleTicks(start, goal), [start, goal]);
  const marks = useMemo(() => scaleMarks(ticks), [ticks]);
  const pct = scalePercent(start, now, goal);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const from = shown.current;
    const put = (kg: number) => {
      shown.current = kg;
      if (num.current) num.current.textContent = decFixed(kg);
      el.style.setProperty("--p", String(scalePercent(start, kg, goal)));
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || (!settle && from === now)) return put(now);
    const t0 = performance.now();
    const moving = Math.abs(from - now) > 0.05;
    const run = moving ? Math.min(900, 260 + Math.abs(from - now) * 900) : 0;
    const wobble = Math.min(0.8, Math.max(0.2, Math.abs(start - goal) * 0.025));
    let raf = requestAnimationFrame(function frame(t) {
      const ms = t - t0;
      const k = run ? Math.min(1, ms / run) : 1;
      const base = from + (now - from) * (1 - (1 - k) ** 3);
      const s = Math.max(0, ms - run * 0.75) / 1000;
      const shake = wobble * Math.sin(s * 15) * Math.exp(-s * 4.2);
      if (ms > run + 1300) return put(now);
      put(base + shake);
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [now, start, goal, settle]);

  const lines = ticks.map((t) => (
    <line key={t.at} x1={t.at * 10} x2={t.at * 10} y1={0} y2={t.major ? 100 : 58} className={t.major ? "is-major" : undefined} />
  ));
  return (
    <div ref={box} role="img" className={`scale scale-${size} ${className}`} style={{ "--p": pct } as React.CSSProperties}
      aria-label={`Вазни ҳозира ${dec(now)} кг. Аз ${dec(start)} кг то мақсад ${dec(goal)} кг.`}>
      <div aria-hidden="true">
        {!bare && <div className="scale-now"><span ref={num}>{decFixed(now)}</span><small>кг</small></div>}
        <div className="scale-bar">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks">{lines}</svg>
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks past is-past">{lines}</svg>
          <span className="scale-base" />
          <svg viewBox="0 0 22 14" className="scale-needle">
            <path d="M3 2.5 11 10.5 19 2.5" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="scale-marks">
          {marks.map((m, i) => <span key={m.at} style={i > 0 && i < marks.length - 1 ? { left: `${m.at}%` } : undefined}>{dec(m.kg)}</span>)}
        </div>
      </div>
    </div>
  );
}
