"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { claimTimer, releaseTimer } from "@/components/timer-bus";
import { loadClock, saveClock, useNow } from "@/components/useClock";
import { coachAdvance, coachIdle, coachPause, coachResume, coachSeconds, isCoachState, type CoachState } from "@/lib/clock";

function mmss(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Ёрдамчии машқ: давр → истироҳат → давр. «Ист» ҳамаро нигоҳ медорад,
 * «Аз нав» аз давраи 1 сар мекунад, «+ Давраи иловагӣ» пас аз тамом.
 * Расми машқ танҳо ҳангоми давр ҳаракат мекунад.
 */
export function ExerciseCoach({ children, sets: planSets, reps, restSec, storeKey }: {
  children: ReactNode; sets: number; reps: string | null; restSec: number; storeKey: string;
}) {
  // Вақт аз соати телефон ҳисоб мешавад (на «ҳар сония +1»): экран хомӯш шавад
  // ё мизоҷ аз барнома барояд — вақт меравад, истироҳат ҳам тамом мешавад.
  const [st, setSt] = useState<CoachState>(() => coachIdle(planSets));
  const [id] = useState(() => Symbol("coach"));
  const media = useRef<HTMLDivElement>(null);
  const now = useNow(st.at != null);
  const view = coachAdvance(st, now);
  const { phase, set, total } = view;
  const sec = coachSeconds(view, now);
  const running = view.at != null;

  const commit = (next: CoachState) => {
    setSt(next);
    saveClock(storeKey, next.phase === "idle" ? null : next);
  };

  // Пас аз аз нав кушодани саҳифа — аз хотираи телефон идома медиҳад
  useEffect(() => {
    const t = setTimeout(() => {
      const saved = loadClock(storeKey);
      if (isCoachState(saved)) setSt(saved);
    }, 0);
    return () => clearTimeout(t);
  }, [storeKey]);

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
    claimTimer(id, () => setSt((cur) => {
      const paused = coachPause(cur, Date.now());
      saveClock(storeKey, paused);
      return paused;
    }));
    return () => releaseTimer(id);
  }, [running, id, storeKey]);

  // Истироҳат худ тамом шуд → ларзиш (танҳо агар ҳоло тамом шуда бошад, на вақте мизоҷ баргашт)
  const prevPhase = useRef(phase);
  useEffect(() => {
    const restEnd = st.phase === "rest" && st.at != null ? st.at + st.base : null;
    if (prevPhase.current === "rest" && phase === "work" && restEnd != null && now - restEnd < 3000) {
      try { navigator.vibrate?.([180, 80, 180]); } catch { /* */ }
    }
    prevPhase.current = phase;
  }, [phase, st, now]);

  const start = () => commit({ phase: "work", total, set: 1, base: 0, at: Date.now() });
  const reset = () => commit(coachIdle(planSets));
  const pause = () => commit(coachPause(st, Date.now()));
  const resume = () => commit(coachResume(st, Date.now()));
  const setTotal = (n: number) => setSt((cur) => ({ ...cur, total: n }));
  const finishSet = () => {
    const t = Date.now(), cur = coachAdvance(st, t);
    if (cur.set >= cur.total) commit({ ...cur, phase: "done", base: 0, at: null });
    else commit({ ...cur, phase: "rest", base: restSec * 1000, at: t });
  };
  const extra = () => {
    const cur = coachAdvance(st, Date.now());
    commit({ ...cur, total: cur.total + 1, set: cur.set + 1, phase: "work", base: 0, at: Date.now() });
  };
  const skipRest = () => {
    const cur = coachAdvance(st, Date.now());
    if (cur.phase === "rest") commit({ ...cur, phase: "work", set: cur.set + 1, base: 0, at: Date.now() });
  };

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
              <button type="button" aria-label="Як давр кам" disabled={total <= 1} onClick={() => setTotal(Math.max(1, total - 1))}>−</button>
              <span className="min-w-14 text-center text-sm font-bold tabular-nums">{`${total} давр`}</span>
              <button type="button" aria-label="Як давр зиёд" disabled={total >= 8} onClick={() => setTotal(Math.min(8, total + 1))}>+</button>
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
              <button type="button" onClick={resume} className="coach-main btn btn-primary">
                <span aria-hidden="true">▶</span> Давом
              </button>
            )}
            {running ? <PauseBtn onClick={pause} /> : <ResetBtn onClick={reset} />}
          </div>
        )}

        {phase === "rest" && (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            {running ? (
              <button type="button" onClick={skipRest} className="coach-main btn btn-secondary">
                <span aria-hidden="true">⏭</span> Гузаштан
              </button>
            ) : (
              <button type="button" onClick={resume} className="coach-main btn btn-primary">
                <span aria-hidden="true">▶</span> Давом
              </button>
            )}
            {running ? <PauseBtn onClick={pause} /> : <ResetBtn onClick={reset} />}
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
