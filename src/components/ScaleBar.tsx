import type { Tick } from "@/lib/scale";
import { scaleMarks } from "@/lib/scale";

/**
 * Хати «Хати тарозу»: хатчаҳо, асос, ақрабак ва рақамҳои зери он. Ҷои ақрабакро --p (0..100) дар
 * элементи .scale муайян мекунад. Ҳам барои вазн, ҳам барои вақти таймерҳо.
 */
export function ScaleBar({ ticks, text, marks = scaleMarks(ticks) }: { ticks: readonly Tick[]; text: (value: number) => string; marks?: readonly Tick[] }) {
  const lines = ticks.map((t) => (
    <line key={t.at} x1={t.at * 10} x2={t.at * 10} y1={0} y2={t.major ? 100 : 58} className={t.major ? "is-major" : undefined} />
  ));
  return (
    <>
      <div className="scale-bar">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks">{lines}</svg>
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="scale-ticks past is-past">{lines}</svg>
        <span className="scale-base" />
        <svg viewBox="0 0 22 14" className="scale-needle">
          <path d="M3 2.5 11 10.5 19 2.5" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="scale-marks">
        {marks.map((m) => <span key={m.at} style={m.at > 0 && m.at < 100 ? { left: `${m.at}%` } : undefined}>{text(m.kg)}</span>)}
      </div>
    </>
  );
}
