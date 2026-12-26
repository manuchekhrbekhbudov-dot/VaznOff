import type { CSSProperties } from "react";
import type { Tick } from "@/lib/scale";
import { scaleMarks } from "@/lib/scale";

/** Роҳи гузашта (0..100) барои як қисми ҷунбони шкала */
export const scaleAt = (p: number) => ({ "data-p": "", style: { "--p": p } as CSSProperties });

/**
 * Хати «Хати тарозу»: хатчаҳо, асос, ақрабак ва рақамҳои зери он. p — ҷои ақрабак (0..100).
 * Ҳам барои вазн, ҳам барои вақти таймерҳо.
 */
export function ScaleBar({ ticks, text, p, marks = scaleMarks(ticks) }: { ticks: readonly Tick[]; text: (value: number) => string; p: number; marks?: readonly Tick[] }) {
  const lines = ticks.map((t) => (
    <line key={t.at} x1={t.at * 10} x2={t.at * 10} y1={0} y2={t.major ? 100 : 58} className={t.major ? "is-major" : undefined} />
  ));
  const at = scaleAt(p);
  return (
    <>
      <div className="scale-bar">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks">{lines}</svg>
        <span className="scale-base"><i {...at} /></span>
        <span className="scale-past" {...at}><svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks" {...at}>{lines}</svg></span>
        <span className="scale-run" {...at}>
          <svg viewBox="0 0 22 14" className="scale-needle">
            <path d="M3 2.5 11 10.5 19 2.5" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </div>
      <div className="scale-marks">
        {marks.map((m) => <span key={m.at} style={m.at > 0 && m.at < 100 ? { left: `${m.at}%` } : undefined}>{text(m.kg)}</span>)}
      </div>
    </>
  );
}
