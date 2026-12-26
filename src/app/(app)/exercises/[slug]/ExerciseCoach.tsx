"use client";

import { Button, buttonClass } from "@/components/ui";
import { IconArrowRight, IconCheck, IconMinus, IconPause, IconPlay, IconPlus, IconRepeat } from "@/components/icons";
import { BigNumber, SetBars } from "@/components/SetProgress";
import { TimeScale } from "@/components/TimeScale";
import { useCountdown, useSets } from "@/components/timers";
import { mmss } from "@/lib/clock";

/**
 * Ёрдамчии машқ дар китобхона: давр → истироҳат → давр. «Ист» ҳамаро нигоҳ медорад,
 * «Аз нав» аз давраи 1 сар мекунад, «Давраи иловагӣ» пас аз тамом. Вақт аз соати телефон ҳисоб мешавад.
 */
export function ExerciseCoach({ sets, reps, unit, restSec, storeKey }: { sets: number; reps: string | null; unit: string; restSec: number; storeKey: string }) {
  const t = useSets(sets, restSec, storeKey);
  const { phase, running, set, total } = t;
  return (
    <section className="card space-y-4 p-4" aria-label="Ёрдамчии машқ">
      <SetBars set={phase === "idle" ? 0 : set} total={total} resting={phase === "rest"} done={phase === "done"} />
      {phase === "rest" ? (
        <div className="space-y-1">
          <p className="flex items-baseline justify-between gap-2 text-sm font-semibold"><span>Истироҳат</span><span className="text-fg-muted">Баъд: давраи {set + 1} аз {total}</span></p>
          <TimeScale total={restSec} leftMs={t.restLeftMs} running={running} tone="rest" />
        </div>
      ) : (
        <div>
          <p className="text-sm font-semibold">{phase === "idle" ? "Ҳозир месанҷед?" : phase === "done" ? `Офарин! ${total} давр иҷро шуд` : `Давраи ${set} аз ${total}`}</p>
          {phase === "work" ? <BigNumber text={mmss(t.sec)} unit={reps ? `${reps} ${unit}` : undefined} />
            : <BigNumber text={reps ?? `${total}`} unit={reps ? unit : "давр"} />}
        </div>
      )}

      {phase === "idle" && (
        <div className="grid grid-cols-[minmax(9.25rem,1fr)_1fr] gap-2">
          <div className="wk-stepper is-small">
            <button type="button" aria-label="Як давр кам" disabled={total <= 1} onClick={() => t.setTotal(Math.max(1, total - 1))}><IconMinus size={20} /></button>
            <span className="whitespace-nowrap text-center text-[15px] font-semibold tabular-nums">{total} давр</span>
            <button type="button" aria-label="Як давр зиёд" disabled={total >= 8} onClick={() => t.setTotal(Math.min(8, total + 1))}><IconPlus size={20} /></button>
          </div>
          <Button onClick={t.start}><IconPlay size={18} fill="currentColor" /> Оғоз</Button>
        </div>
      )}
      {phase === "work" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          {running ? <Button onClick={t.finishSet}><IconCheck size={22} /> {set >= total ? "Тамом" : "Давр тамом шуд"}</Button>
            : <Button onClick={t.resume}><IconPlay size={18} fill="currentColor" /> Давом</Button>}
          {running ? <Side onClick={t.pause} pause /> : <Side onClick={t.reset} />}
        </div>
      )}
      {phase === "rest" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          {running ? <button type="button" onClick={t.skipRest} className={buttonClass("secondary")}>Гузаштан <IconArrowRight size={20} /></button>
            : <Button onClick={t.resume}><IconPlay size={18} fill="currentColor" /> Давом</Button>}
          {running ? <Side onClick={t.pause} pause /> : <Side onClick={t.reset} />}
        </div>
      )}
      {phase === "done" && (
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <Button variant="secondary" onClick={t.extra}><IconPlus size={20} /> Давраи иловагӣ</Button>
          <Side onClick={t.reset} />
        </div>
      )}
      <p className="text-sm text-fg-subtle">Ин ҷо танҳо барои машқ кардан аст. Натиҷа дар «Тренировка» сабт мешавад.</p>
    </section>
  );
}

/** Кардио: як таймери баръакс дар ҳамон шкала */
export function CardioCoach({ minutes, storeKey }: { minutes: number; storeKey: string }) {
  const t = useCountdown(minutes * 60, storeKey);
  return (
    <section className="card space-y-4 p-4" aria-label="Ёрдамчии машқ">
      <TimeScale total={minutes * 60} leftMs={t.leftMs} running={t.running} />
      <div className="grid grid-cols-[1fr_auto] gap-2">
        {t.running ? <Button variant="secondary" onClick={t.pause}><IconPause size={20} /> Ист</Button>
          : <Button onClick={t.start}><IconPlay size={18} fill="currentColor" /> {t.started && !t.over ? "Давом" : "Оғоз"}</Button>}
        {t.started && <Side onClick={t.reset} />}
      </div>
      <p className="text-sm text-fg-subtle">Ин ҷо танҳо барои машқ кардан аст. Натиҷа дар «Тренировка» сабт мешавад.</p>
    </section>
  );
}

function Side({ onClick, pause = false }: { onClick: () => void; pause?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-secondary px-4">
      {pause ? <><IconPause size={20} /> Ист</> : <><IconRepeat size={20} /> Аз нав</>}
    </button>
  );
}
