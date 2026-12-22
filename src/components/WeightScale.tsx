"use client";

import { useEffect, useMemo, useRef } from "react";
import { dec, decFixed } from "@/lib/format";
import { keepPercent, keepRange, keepTicks } from "@/lib/keep";
import { scalePercent, scaleTicks } from "@/lib/scale";
import { ScaleBar } from "./ScaleBar";

/** Ҷои вазн: дар роҳ аз аввал то мақсад ё (keep) дар доираи нигоҳ доштан */
const place = (keep: boolean, start: number, kg: number, goal: number) => (keep ? keepPercent(kg, goal) : scalePercent(start, kg, goal));

/**
 * «Хати тарозу» — шкалаи тарозу аз вазни аввал то мақсад. Рақами калон ва ақрабак рӯи он меистанд.
 * Ҳангоми кушодан ва ҳангоми иваз шудани вазн ақрабак мисли тарозуи ҳақиқӣ каме меларзад ва меистад.
 * Бо prefers-reduced-motion ҳаракат нест.
 */
export function WeightScale({ start, now, goal, keep = false, size = "md", settle = true, bare = false, side = false, ms, label, className = "" }: {
  start: number; now: number; goal: number; size?: "sm" | "md" | "lg"; settle?: boolean;
  /** баъди мақсад: мақсад дар миёна, доираи сабз ±3% */
  keep?: boolean;
  /** танҳо шкала ва ақрабак, бе рақами калон (вақте рақам дар майдони навиштан аст) */
  bare?: boolean;
  /** дар тарафи рости рақам ҷой барои тугма мемонад: рақам ба он намерасад */
  side?: boolean;
  /** давомнокии роҳи ақрабак (саҳифаи аввал: оҳиста аз аввал то мақсад) */
  ms?: number; label?: string; className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const shown = useRef(now);
  const ticks = useMemo(() => (keep ? keepTicks(goal) : scaleTicks(start, goal)), [keep, start, goal]);
  const pct = place(keep, start, now, goal);
  const range = keepRange(goal);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const from = shown.current;
    const put = (kg: number) => {
      shown.current = kg;
      if (num.current) num.current.textContent = decFixed(kg);
      el.style.setProperty("--p", String(place(keep, start, kg, goal)));
    };
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || (!settle && from === now)) return put(now);
    const t0 = performance.now();
    const moving = Math.abs(from - now) > 0.05;
    const run = moving ? ms ?? Math.min(900, 260 + Math.abs(from - now) * 900) : 0;
    const ease = (k: number) => (ms ? (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2) : 1 - (1 - k) ** 3);
    const wobble = Math.min(0.8, Math.max(0.2, (keep ? goal / 10 : Math.abs(start - goal)) * 0.025));
    let raf = requestAnimationFrame(function frame(t) {
      const past = t - t0;
      const k = run ? Math.min(1, past / run) : 1;
      const base = from + (now - from) * ease(k);
      const s = Math.max(0, past - run + Math.min(225, run / 4)) / 1000;
      const shake = wobble * Math.sin(s * 15) * Math.exp(-s * 4.2);
      if (past > run + 1300) return put(now);
      put(base + shake);
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [now, start, goal, keep, settle, ms]);

  return (
    <div ref={box} role="img" className={`scale scale-${size} ${side ? "scale-side" : ""} ${keep ? "scale-keep" : ""} ${className}`} style={{ "--p": pct } as React.CSSProperties}
      aria-label={label ?? (keep
        ? `Вазни ҳозира ${dec(now)} кг. Доираи шумо аз ${dec(range.lo)} то ${dec(range.hi)} кг.`
        : `Вазни ҳозира ${dec(now)} кг. Аз ${dec(start)} кг то мақсад ${dec(goal)} кг.`)}>
      <div aria-hidden="true">
        {!bare && <div className="scale-room"><div className="scale-now"><span ref={num}>{decFixed(now)}</span><small>кг</small></div></div>}
        <ScaleBar ticks={ticks} text={dec} marks={keep ? ticks.filter((t) => t.major) : undefined} />
      </div>
    </div>
  );
}
