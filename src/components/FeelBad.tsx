"use client";

import { useRef, useState, useTransition } from "react";
import { Alert, Button, buttonClass } from "./ui";
import { claimTimer, releaseTimer } from "./timer-bus";
import { IconAlert, IconPhone } from "./icons";
import { EMERGENCY_NUMBER } from "@/lib/safety";

const ID = Symbol("feel-bad");

/**
 * «Ҳолам бад шуд»: ҳангоми машқ ҳамеша дар экран аст. Таймер меистад, дастур ва тугмаи 103 мебарояд.
 * onStop — тренировкаро барои имрӯз қатъ мекунад; матни хато ё null.
 */
export function FeelBad({ onStop }: { onStop: () => Promise<string | null> }) {
  const box = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const open = () => {
    claimTimer(ID, () => { /* */ }); // таймери равонро мебандад
    releaseTimer(ID);
    box.current?.showModal();
  };
  return (
    <>
      <button type="button" onClick={open} className="btn btn-sm shrink-0 bg-danger-soft px-3 text-danger-ink ring-1 ring-danger-line">
        <IconAlert size={18} /> Ҳолам бад шуд
      </button>
      <dialog ref={box} aria-labelledby="bad-h" className="sheet" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="sheet-body">
          <h2 id="bad-h" className="page-title text-danger-ink">Машқро қатъ кунед</h2>
          <p>Нишинед ё хобед ва нафасро ором кунед. Аз касе хоҳиш кунед, ки назди шумо истад.</p>
          <p>Агар <b>сина дард кунад, сар чарх занад ё нафас нарасад</b>, ҳозир ба ёрии таъҷилӣ занг занед.</p>
          <a href={`tel:${EMERGENCY_NUMBER}`} className={buttonClass("danger", "min-h-16 text-xl")}><IconPhone size={24} /> Занг ба {EMERGENCY_NUMBER}</a>
          <p className="text-sm text-fg-muted">Агар тренировкаро қатъ кунед, ҳафтаи оянда вазнҳо 20% камтар мешаванд ва тренери шумо (агар бошад) хабар мегирад. Пеш аз тренировкаи навбатӣ ба духтур нишон диҳед.</p>
          {error && <Alert tone="error">{error}</Alert>}
          <div className="grid gap-2">
            <Button variant="secondary" loading={pending} onClick={() => start(async () => setError(await onStop()))}>Тренировкаро қатъ кардан</Button>
            <button type="button" className={buttonClass("ghost")} onClick={() => box.current?.close()}>Ҳолам хуб аст, баргаштан</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
