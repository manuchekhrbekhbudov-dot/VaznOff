"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { claimTimer, releaseTimer } from "@/components/timer-bus";

type Phase = "idle" | "work" | "rest" | "done";

function mmss(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Ёрдамчии машқ: давр → истироҳат → давр. «Ист» ҳамаро нигоҳ медорад,
 * «Аз нав» аз давраи 1 сар мекунад, «+ Давраи иловагӣ» пас аз тамом.
 * Расми машқ танҳо ҳангоми давр ҳаракат мекунад.
 */
export function ExerciseCoach({ children, sets: planSets, reps, restSec }: {
  children: ReactNode; sets: number; reps: string | null; restSec: number;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [total, setTotal] = useState(planSets);
  const [set, setSet] = useState(1);
  const [sec, setSec] = useState(0);          // давр: сония мегузарад; истироҳат: сония мемонад
  const [running, setRunning] = useState(false);
  const [id] = useState(() => Symbol("coach"));
  const media = useRef<HTMLDivElement>(null);

  // Расм: танҳо ҳангоми давр ҳаракат мекунад
  useEffect(() => {
    const moving = phase === "work" && running;
    for (const s of Array.from(media.current?.querySelectorAll("svg") ?? []) as SVGSVGElement[]) {
      try { if (moving) s.unpauseAnimations(); else s.pauseAnimations(); } catch { /* браузери кӯҳна */ }
    }
  }, [phase, running]);

  // Ягона соат: дар як вақт танҳо як таймер (дар ин саҳифа ё дигар ҷо)
  useEffect(() => {
    if (!running) return;
    claimTimer(id, () => setRunning(false));
    const t = setInterval(() => {
      if (phase === "work") setSec((x) => x + 1);
      else if (phase === "rest") setSec((x) => Math.max(0, x - 1));
    }, 1000);
    return () => { clearInterval(t); releaseTimer(id); };
  }, [running, phase, id]);

  // Истироҳат тамом шуд → давраи навбатӣ
  useEffect(() => {
    if (phase !== "rest" || sec > 0 || !running) return;
    try { navigator.vibrate?.([180, 80, 180]); } catch { /* */ }
    const t = setTimeout(() => { setSet((n) => n + 1); setSec(0); setPhase("work"); }, 0);
    return () => clearTimeout(t);
  }, [phase, sec, running]);

  const start = () => { setSet(1); setSec(0); setPhase("work"); setRunning(true); };
  const reset = () => { setRunning(false); setPhase("idle"); setSet(1); setSec(0); setTotal(planSets); };
  const finishSet = () => {
    if (set >= total) { setRunning(false); setPhase("done"); return; }
    setSec(restSec); setPhase("rest"); setRunning(true);
  };
  const extra = () => { setTotal((n) => n + 1); setSet((n) => n + 1); setSec(0); setPhase("work"); setRunning(true); };
  const skipRest = () => setSec(0);

  const C = 2 * Math.PI * 52;
  const frac = phase === "rest" ? sec / Math.max(1, restSec)
    : phase === "work" ? (sec % 60) / 60
    : phase === "done" ? 1 : 0;
  const title = phase === "idle" ? "Тайёред?" : phase === "work" ? `Давраи ${set} аз ${total}`
    : phase === "rest" ? "Истироҳат" : "Офарин! 🎉";
  const sub = phase === "rest" ? `Баъд: давраи ${set + 1} аз ${total}`
    : phase === "done" ? `${total} давр иҷро шуд`
    : reps ? `${total} давр × ${reps}` : `${total} давр`;

  return (
    <div className="space-y-3">
      <div ref={media}>{children}</div>
      <section className={`card coach rise-in space-y-4 p-5 ${running ? "is-running" : ""} coach-${phase}`} aria-label="Ёрдамчии машқ">
        <div className="flex items-center gap-4">
          <span className="coach-ring" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle className="bg" cx="60" cy="60" r="52" />
              <circle className="fg" cx="60" cy="60" r="52" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} />
            </svg>
            <span className="coach-time font-mono" aria-live="polite">
              {phase === "idle" ? "▶" : phase === "done" ? "✓" : mmss(sec)}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold leading-tight">{title}</p>
            <p className="mt-0.5 text-sm text-fg-muted">{sub}</p>
            <div className="mt-2 flex flex-wrap gap-1.5" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`coach-dot ${i + 1 < set || phase === "done" || (phase === "rest" && i + 1 === set) ? "is-done" : i + 1 === set && phase === "work" ? "is-now" : ""}`} />
              ))}
            </div>
          </div>
        </div>

        {phase === "idle" && (
          <div className="flex items-center gap-2">
            <div className="wk-stepper shrink-0">
              <button type="button" aria-label="Як давр кам" disabled={total <= 1} onClick={() => setTotal((n) => Math.max(1, n - 1))}>−</button>
              <span className="min-w-14 text-center text-sm font-bold tabular-nums">{`${total} давр`}</span>
              <button type="button" aria-label="Як давр зиёд" disabled={total >= 8} onClick={() => setTotal((n) => Math.min(8, n + 1))}>+</button>
            </div>
            <button type="button" onClick={start} className="coach-main btn btn-primary btn-shine flex-1">
              <span aria-hidden="true">▶</span> Оғоз
            </button>
          </div>
        )}

        {phase === "work" && (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            {running ? (
              <button type="button" onClick={finishSet} className="coach-main btn btn-primary">
                <span aria-hidden="true">✓</span> {set >= total ? "Тамом" : "Давр тамом шуд"}
              </button>
            ) : (
              <button type="button" onClick={() => setRunning(true)} className="coach-main btn btn-primary">
                <span aria-hidden="true">▶</span> Давом
              </button>
            )}
            {running ? <PauseBtn onClick={() => setRunning(false)} /> : <ResetBtn onClick={reset} />}
          </div>
        )}

        {phase === "rest" && (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            {running ? (
              <button type="button" onClick={skipRest} className="coach-main btn btn-secondary">
                <span aria-hidden="true">⏭</span> Гузаштан
              </button>
            ) : (
              <button type="button" onClick={() => setRunning(true)} className="coach-main btn btn-primary">
                <span aria-hidden="true">▶</span> Давом
              </button>
            )}
            {running ? <PauseBtn onClick={() => setRunning(false)} /> : <ResetBtn onClick={reset} />}
          </div>
        )}

        {phase === "done" && (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button type="button" onClick={extra} className="coach-main btn btn-primary">
              <span aria-hidden="true">＋</span> Давраи иловагӣ
            </button>
            <ResetBtn onClick={reset} />
          </div>
        )}

        <p className="text-xs text-fg-subtle">Ин ҷо танҳо барои машқ кардан аст. Натиҷа дар «Тренировка» сабт мешавад.</p>
      </section>
    </div>
  );
}

function PauseBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="coach-side">
      <span aria-hidden="true">❚❚</span> Ист
    </button>
  );
}
function ResetBtn({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="coach-side">
      <span aria-hidden="true">↻</span> Аз нав
    </button>
  );
}
