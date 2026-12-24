"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { WEEKDAYS } from "@/lib/labels";

export function Tick({ checked, onChange, error, missing = false, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; missing?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-elevated p-3 ring-1 ${error || missing ? "ring-danger" : "ring-line-strong"}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error || missing ? true : undefined}
          className="h-6 w-6 shrink-0 accent-brand" />
        <span className="font-medium">{children}</span>
      </label>
      {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
    </div>
  );
}

type Line = { key: string; text: ReactNode };

/** Бандҳои аҳд. key тағйироти интихобро низ дар бар мегирад: рӯз ё соат иваз шавад, бандро аз нав имзо кардан лозим. */
function pledgeLines({ days, time, doctor }: { days: readonly number[]; time: string; doctor: boolean }): Line[] {
  const plain = (t: string): Line => ({ key: t, text: t });
  const stop = plain("Агар дард ё сарчархзанӣ шавад, машқро қатъ мекунам");
  if (doctor) {
    return [
      plain("Аввал ба духтур меравам. То иҷозати ӯ машқ ва парҳезро сар намекунам"),
      plain("Вазн ва хӯрокро рост менависам, то онҳоро ба духтур нишон диҳам"),
      stop,
    ];
  }
  const names = WEEKDAYS.filter((d) => days.includes(d.n)).map((d) => d.long);
  return [
    { key: `days ${days.join()} ${time}`, text: <><span>Рӯзҳои машқи ман:</span> <b>{names.map((n, i) => <span key={n}>{i > 0 && ", "}<span>{n}</span></span>)}</b>, <b>{time}</b>. <span>Ин рӯзҳоро худам интихоб кардам ва баҳона намеҷӯям</span></> },
    plain("Аз рӯи меню мехӯрам ва ҳар хӯрокро рост менависам"),
    plain("Ҳафтае як бор худро вазн мекунам ва рақами ростро менависам"),
    plain("Агар як рӯзро гузаронам, рӯзи навбатӣ бармегардам ва корро намепартоям"),
    stop,
  ];
}

export type PledgeInfo = { name: string; days: readonly number[]; time: string; doctor: boolean };
export const pledgeSigned = (info: PledgeInfo, signed: readonly string[]) => pledgeLines(info).every((l) => signed.includes(l.key));

/** Аҳдномаи мизоҷ ҳангоми сабти ном: ҳар бандро алоҳида қабул мекунад. Рост, бе ваъдаи мӯъҷиза ва бе тарсонидан. */
export function PledgeBox({ info, signed, onChange, error }: { info: PledgeInfo; signed: string[]; onChange: (v: string[]) => void; error?: string }) {
  const lines = pledgeLines(info);
  const left = lines.filter((l) => !signed.includes(l.key)).length;
  return (
    <div className="space-y-4">
      <div className="space-y-1 rounded-2xl bg-warn-soft p-4 text-warn-ink">
        <p className="font-bold">Ин бозӣ нест</p>
        <p className="text-sm">{info.doctor
          ? "Саломатии шумо аз вазн муҳимтар аст. Аввал духтур, баъд машқ."
          : "VaznOff ба ҷойи шумо машқ намекунад. Агар аз рӯи нақша кор кунед, вазн ором кам мешавад. Агар накунед, вазн кам намешавад. Рӯзи гузаронидашуда дар тақвим мемонад ва тренер онро мебинад."}</p>
      </div>
      <p><b className="break-words">{info.name}</b><span>, ҳар бандро хонед ва қабул кунед:</span></p>
      <div className="space-y-2.5">
        {lines.map((l) => (
          <Tick key={l.key} checked={signed.includes(l.key)} missing={!!error && !signed.includes(l.key)}
            onChange={(v) => onChange(v ? [...signed, l.key] : signed.filter((k) => k !== l.key))}>{l.text}</Tick>
        ))}
      </div>
      {error && left > 0
        ? <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>
        : <p className="text-sm text-fg-muted">{left > 0 ? `Қабул шуд: ${lines.length - left} аз ${lines.length}` : "Аҳд қабул шуд"}</p>}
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
