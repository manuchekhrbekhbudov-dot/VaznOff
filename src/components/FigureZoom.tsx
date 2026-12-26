"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ExerciseInfo, type ExerciseText } from "@/components/ExerciseInfo";
import { loadFigures, type Figures } from "./figures-lazy";
import { IconClose, IconExpand, IconPause, IconPlay, IconRepeat, IconSlow } from "./icons";

/**
 * Одамчаи хурд → ангушт занед → дар тамоми экран калон: ҳаракат, Ист/Аз нав/Оҳиста,
 * ҳолати аввал ва охир, қадамҳои «Чӣ тавр машқ кунем». Одамчаҳо худашон тағйир намеёбанд.
 */
export function FigureZoom({ slug, title, steps, info, href, children, className = "", hint = true }: {
  slug: string; title: string; steps: string[]; href?: string; children: ReactNode; className?: string;
  /** Шарҳи пурра (қадамҳо, хатои маъмул, осонтар, дар хона) ба ҷои steps */
  info?: ExerciseText;
  /** Нишони калон кардан дар кунҷ: true — тирчаҳо, матн — «Чӣ тавр?», false — корт аломати худро дорад */
  hint?: boolean | ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Тугма дар болои расм (на дар даруни он), то расм барои экранхон ҳамчун «img» монад */}
      <div className={`relative ${className}`}>
        {children}
        {/* ангушт расид: одамчаҳо бор мешаванд, то равзана фавран пур шавад */}
        <button type="button" onPointerDown={() => void loadFigures().catch(() => {})} onClick={() => setOpen(true)} aria-label={typeof hint === "boolean" ? `Калон кардан: ${title}` : `Чӣ тавр иҷро кардан: ${title}`} className="fig-zoom-btn">
          {hint === true ? <span className="fig-zoom-hint"><IconExpand size={20} /></span> : hint}
        </button>
      </div>
      {open && <ZoomDialog slug={slug} title={title} info={info ?? { steps, muscles: null, mistake: null, easy: null, home: null }} href={href} onClose={() => setOpen(false)} />}
    </>
  );
}

function ZoomDialog({ slug, title, info, href, onClose }: {
  slug: string; title: string; info: ExerciseText; href?: string; onClose: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [figs, setFigs] = useState<Figures | null>(null);
  const svgs = useMemo(() => figs?.figureSvgs(slug, slow ? 2.2 : 1) ?? null, [figs, slug, slow]);
  useEffect(() => {
    let on = true;
    loadFigures().then((m) => { if (on) setFigs(m); }).catch(() => {});
    return () => { on = false; };
  }, []);

  // dialog-и худи браузер: Escape, фокус ва заминаи пӯшида худкор
  useEffect(() => {
    const el = box.current;
    if (el && !el.open) el.showModal();
  }, []);

  // Ист / давом (ҳамчунин пас аз «Оҳиста», ки SVG-и нав мегузорад)
  useEffect(() => {
    const svg = stage.current?.querySelector("svg") as SVGSVGElement | null;
    try { if (paused) svg?.pauseAnimations(); else svg?.unpauseAnimations(); } catch { /* */ }
  }, [paused, slow, svgs]);

  const restart = () => {
    const svg = stage.current?.querySelector("svg") as SVGSVGElement | null;
    try { svg?.setCurrentTime(0); } catch { /* */ }
    setPaused(false);
  };

  return createPortal(
    <dialog ref={box} aria-label={title} className="sheet" onClose={() => setTimeout(onClose, 230)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="sheet-body">
        <div className="flex items-start gap-3">
          <h2 className="ex-name min-w-0 flex-1 pt-1.5 font-display text-xl font-bold leading-tight">{title}</h2>
          <button type="button" onClick={() => box.current?.close()} aria-label="Пӯшидан" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><IconClose size={22} /></button>
        </div>

        <div ref={stage} className="fig-comic aspect-[4/3] w-full overflow-hidden rounded-[20px]">
          {svgs && (
            <>
              <div key={slow ? "slow" : "norm"} className="h-full w-full p-2 motion-reduce:hidden [&>svg]:h-full [&>svg]:w-full"
                dangerouslySetInnerHTML={{ __html: svgs.moving }} />
              <div className="hidden h-full w-full p-2 motion-reduce:block [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svgs.still }} />
            </>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 motion-reduce:hidden">
          <button type="button" onClick={() => setPaused(!paused)} className="btn btn-secondary px-2">
            {paused ? <IconPlay size={18} fill="currentColor" /> : <IconPause size={20} />} {paused ? "Давом" : "Ист"}
          </button>
          <button type="button" onClick={restart} className="btn btn-secondary px-2"><IconRepeat size={20} /> Аз нав</button>
          <button type="button" onClick={() => setSlow(!slow)} aria-pressed={slow} className={`btn btn-secondary px-2 ${slow ? "is-on" : ""}`}>
            <IconSlow size={20} /> Оҳиста
          </button>
        </div>

        {svgs?.end && (
          <div className="grid grid-cols-2 gap-2" aria-hidden="true">
            {[["Ҳолати аввал", svgs.start], ["Ҳолати охир", svgs.end]].map(([label, svg]) => (
              <figure key={label} className="space-y-1">
                <div className="fig-comic aspect-[4/3] overflow-hidden rounded-2xl p-1 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg! }} />
                <figcaption className="text-center text-sm font-semibold text-fg-muted">{label}</figcaption>
              </figure>
            ))}
          </div>
        )}

        {info.steps.length > 0 && (
          <div className="space-y-3">
            <h3 className="sec-title">Чӣ тавр иҷро кардан</h3>
            <ExerciseInfo info={info} />
          </div>
        )}
        {href && <Link href={href} className="link tap justify-self-center">Батафсил дар бораи машқ</Link>}
      </div>
    </dialog>,
    document.body,
  );
}
