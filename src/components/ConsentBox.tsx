"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { IconCheck } from "./icons";

export function Tick({ checked, onChange, error, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-elevated p-3 ring-1 ${error ? "ring-danger" : "ring-line-strong"}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error ? true : undefined}
          className="h-6 w-6 shrink-0 accent-brand" />
        <span className="font-medium">{children}</span>
      </label>
      {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
    </div>
  );
}

const PLEDGE = [
  "Машқро аз рӯи ҷадвал мекунам",
  "Аз рӯи меню мехӯрам, хӯроки серравғанро кам мекунам",
  "Ҳафтае як бор худро вазн мекунам ва рақами ростро менависам",
  "Агар дард ё сарчархзанӣ шавад, машқро қатъ мекунам",
];

/** Аҳди мизоҷ ҳангоми сабти ном: рост ва бе ваъдаи мӯъҷиза */
export function PledgeBox({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div className="space-y-4">
      <p>Агар аз рӯи нақша кор кунед, вазн ором кам мешавад. Агар накунед, вазн кам намешавад ё зиёд мешавад.</p>
      <ul className="space-y-2.5">
        {PLEDGE.map((x) => <li key={x} className="flex gap-3"><IconCheck size={20} strokeWidth={2.4} className="mt-0.5 shrink-0 text-brand-ink" /><span>{x}</span></li>)}
      </ul>
      <Tick checked={checked} onChange={onChange} error={error}>Аҳд мекунам</Tick>
    </div>
  );
}

/** Розигӣ бо шартҳо ва нигоҳ доштани маълумот. Матни пурра дар /terms ва /privacy аст. */
export function ConsentBox({ role, checked, onChange, error }: { role: "client" | "trainer"; checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-fg-muted">
        {role === "client"
          ? "Вазн, хӯрок ва ҷавобҳои саломатиро шумо, тренери шумо ва админ мебинанд. Аксҳои «пеш ва баъд»-ро танҳо худи шумо. VaznOff ҷойи духтурро намегирад."
          : "Рақам, вазн ва саломатии мизоҷ сирри ӯст: онро танҳо барои тренировка истифода баред ва ба касе надиҳед."}
      </p>
      <Tick checked={checked} onChange={onChange} error={error}>
        Бо <Link href="/terms" target="_blank" className="link">шартҳо</Link> ва <Link href="/privacy" target="_blank" className="link">махфият</Link> розӣ ҳастам
      </Tick>
    </div>
  );
}
