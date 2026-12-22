"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { figureSvgs } from "@/components/ExerciseFigure";

/**
 * Одамчаи хурд → ангушт занед → дар тамоми экран калон: ҳаракат, Ист/Аз нав/Оҳиста,
 * ҳолати аввал ва охир, қадамҳои «Чӣ тавр машқ кунем». Одамчаҳо худашон тағйир намеёбанд.
 */
export function FigureZoom({ slug, title, steps, href, children, className = "", hint = true }: {
  slug: string; title: string; steps: string[]; href?: string; children: ReactNode; className?: string;
  /** Нишони ⤢ дар кунҷ (агар корт аломати худро дошта бошад — false) */
  hint?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Тугма дар болои расм (на дар даруни он), то расм барои экранхон ҳамчун «img» монад */}
      <div className={`relative ${className}`}>
        {children}
        <button type="button" onClick={() => setOpen(true)} aria-label={`Калон кардан: ${title}`} className="fig-zoom-btn">
          {hint && <span className="fig-zoom-hint" aria-hidden="true">⤢</span>}
        </button>
      </div>
      {open && <ZoomDialog slug={slug} title={title} steps={steps} href={href} onClose={() => setOpen(false)} />}
    </>
  );
}

function ZoomDialog({ slug, title, steps, href, onClose }: {
  slug: string; title: string; steps: string[]; href?: string; onClose: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const svgs = figureSvgs(slug, slow ? 2.2 : 1);

  // Ист / давом (ҳамчунин пас аз «Оҳиста», ки SVG-и нав мегузорад)
  useEffect(() => {
    const svg = stage.current?.querySelector("svg") as SVGSVGElement | null;
    try { if (paused) svg?.pauseAnimations(); else svg?.unpauseAnimations(); } catch { /* */ }
  }, [paused, slow]);

  // Escape, қулфи саҳифа, фокус
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; prev?.focus?.(); };
  }, [onClose]);

  const restart = () => {
    const svg = stage.current?.querySelector("svg") as SVGSVGElement | null;
    try { svg?.setCurrentTime(0); } catch { /* */ }
    setPaused(false);
  };

  if (!svgs) return null;
  return createPortal(
    <div className="fig-zoom" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="fig-zoom-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-3">
          <h2 className="min-w-0 flex-1 text-xl font-extrabold leading-tight">{title}</h2>
          <button ref={closeBtn} type="button" onClick={onClose} aria-label="Пӯшидан" className="fig-zoom-close">✕</button>
        </div>

        <div ref={stage} className="fig-comic relative aspect-[4/3] w-full overflow-hidden rounded-3xl ring-1 ring-line">
          <div key={slow ? "slow" : "norm"} className="h-full w-full p-2 motion-reduce:hidden [&>svg]:h-full [&>svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svgs.moving }} />
          <div className="hidden h-full w-full p-2 motion-reduce:block [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svgs.still }} />
          {slow && <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-2.5 py-1 text-xs font-bold text-brand-ink ring-1 ring-brand-line">🐢 Оҳиста</span>}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button type="button" onClick={() => setPaused(!paused)} className="coach-side">
            <span aria-hidden="true">{paused ? "▶" : "❚❚"}</span> {paused ? "Давом" : "Ист"}
          </button>
          <button type="button" onClick={restart} className="coach-side"><span aria-hidden="true">↻</span> Аз нав</button>
          <button type="button" onClick={() => setSlow(!slow)} aria-pressed={slow} className={`coach-side ${slow ? "is-on" : ""}`}>
            <span aria-hidden="true">🐢</span> Оҳиста
          </button>
        </div>

        {svgs.end && (
          <div className="grid grid-cols-2 gap-2" aria-hidden="true">
            {[["1. Ҳолати аввал", svgs.start], ["2. Ҳолати охир", svgs.end]].map(([label, svg]) => (
              <figure key={label} className="space-y-1">
                <div className="fig-comic aspect-[4/3] overflow-hidden rounded-2xl p-1 ring-1 ring-line [&>svg]:h-full [&>svg]:w-full"
                  dangerouslySetInnerHTML={{ __html: svg! }} />
                <figcaption className="text-center text-xs font-bold text-fg-muted">{label}</figcaption>
              </figure>
            ))}
          </div>
        )}

        {steps.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-2 font-bold"><span aria-hidden="true">📋</span> Чӣ тавр машқ кунем</p>
            <ol className="wk-steps">{steps.map((t, i) => <li key={i} className="!text-base !text-fg">{t}</li>)}</ol>
          </div>
        )}
        {href && <Link href={href} className="block text-center text-sm font-semibold text-brand-ink underline">Батафсил дар бораи машқ</Link>}
      </div>
    </div>,
    document.body,
  );
}
