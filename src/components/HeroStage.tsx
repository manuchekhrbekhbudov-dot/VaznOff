"use client";

import { useEffect, useRef, useState } from "react";
import { LANDING_STAGE } from "@/lib/landing-sample";
import { holdFigure, runFigures } from "./figure-clock";
import { IconPause, IconPlay } from "./icons";
import { Pine } from "./Pine";
import { WeightScale } from "./WeightScale";

/** Ду такрори пурра (2 × 3,4 с): машқ вақте иваз мешавад, ки одамча рост истодааст */
const STAY_MS = 6800;

/**
 * Саҳнаи саҳифаи аввал: одамча рӯи «Хати тарозу» машқ мекунад, рақами вазн як бор оҳиста аз паси ӯ аз аввал то мақсад мегузарад.
 * Машқҳо бо навбат иваз мешаванд (як бор мард, як бор зан), тугма онҳоро нигоҳ медорад. Бо «ҳаракати кам» ҳама чиз ором аст.
 */
export function HeroStage({ first, still, start, goal, note }: { first: string; still: string; start: number; goal: number; note: string }) {
  const fig = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(start);
  const [move, setMove] = useState({ i: 0, svg: first });
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState(true);
  const name = LANDING_STAGE[move.i].name;

  useEffect(() => {
    const t = setTimeout(() => setNow(goal), 900);
    return () => clearTimeout(t);
  }, [goal]);

  useEffect(() => {
    const el = fig.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const sweep = runFigures(fig.current);
    holdFigure(fig.current?.querySelector("svg"), paused);
    if (paused || !seen) return sweep;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    const t = setTimeout(async () => {
      const i = (move.i + 1) % LANDING_STAGE.length;
      const { stageSvg } = await import("@/lib/exercise-figure/stage");
      if (alive) setMove({ i, svg: stageSvg(LANDING_STAGE[i].slug) });
    }, STAY_MS);
    return () => { alive = false; clearTimeout(t); sweep(); };
  }, [paused, seen, move.i]);

  return (
    <div className="land-stage">
      <button type="button" onClick={() => setPaused((p) => !p)} className="land-move motion-reduce:hidden">
        {paused ? <IconPlay size={16} fill="currentColor" /> : <IconPause size={16} strokeWidth={3} />}
        <span>{name}</span><span className="sr-only">{paused ? "Давом" : "Ист"}</span>
      </button>
      <span className="land-pines" aria-hidden="true"><Pine mist /><Pine mist lights /></span>
      <div ref={fig} role="img" aria-label="Одамча машқ мекунад" className={`land-figure ${move.i % 2 ? "fig-woman" : ""}`}>
        <div key={move.i} className="motion-reduce:hidden" dangerouslySetInnerHTML={{ __html: move.svg }} />
        <div className="hidden motion-reduce:block" dangerouslySetInnerHTML={{ __html: still }} />
      </div>
      <WeightScale start={start} now={now} goal={goal} ms={5600} label={`Намуна: вазн аз ${start} то ${goal} кг кам мешавад`} />
      <p className="land-note">{note}</p>
    </div>
  );
}
