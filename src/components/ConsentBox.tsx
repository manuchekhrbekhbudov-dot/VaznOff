"use client";

import Link from "@/components/AppLink";
import type { ReactNode } from "react";
import { WEEKDAYS, formatDateTj } from "@/lib/labels";

export function Tick({ checked, onChange, error, missing = false, children }: { checked: boolean; onChange: (v: boolean) => void; error?: string; missing?: boolean; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-elevated p-3 ring-1 ${error || missing ? "ring-danger" : "ring-line-strong"}`}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error || missing ? true : undefined}
          className="tick" />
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
    { key: `days ${days.join()} ${time}`, text: <><span>Рӯзҳои машқи ман:</span> <b>{names.map((n, i) => <span key={n}>{i > 0 && ", "}<span>{n}</span></span>)}</b>, <b>{time}</b>. <span>Хоҳиш набошад ҳам, машқ мекунам</span></> },
    plain("Аз рӯи меню мехӯрам ва ҳар хӯрокро рост менависам. Агар дурӯғ нависам, танҳо худамро фиреб медиҳам"),
    plain("Ҳафтае як бор худро вазн мекунам ва рақами ростро менависам, ҳатто агар он ба ман маъқул нашавад"),
    plain("Агар як рӯзро гузаронам, рӯзи навбатӣ бармегардам. Баҳона намеҷӯям ва корро намепартоям"),
    stop,
  ];
}

export type PledgeInfo = { name: string; days: readonly number[]; time: string; doctor: boolean; road: { kg: string; weeks: number } | null };
export const pledgeSigned = (info: PledgeInfo, signed: readonly string[]) => pledgeLines(info).every((l) => signed.includes(l.key));

/** Аҳдномаи мизоҷ ҳангоми сабти ном: роҳи худаш бо рақам, баъд ҳар банд алоҳида. Рост, бе ваъдаи мӯъҷиза ва бе шарм додан. */
export function PledgeBox({ info, signed, onChange, error }: { info: PledgeInfo; signed: string[]; onChange: (v: string[]) => void; error?: string }) {
  const lines = pledgeLines(info);
  const left = lines.filter((l) => !signed.includes(l.key)).length;
  const { road } = info;
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl ring-1 ring-line-strong">
        <div className="flex items-baseline justify-between gap-3 bg-brand-strong px-4 py-2.5 text-white">
          <h2 className="font-display text-lg font-bold">Аҳднома</h2>
          <span className="text-sm">{formatDateTj(new Date())}</span>
        </div>
        <div className="space-y-3 bg-elevated p-4">
          <p className="break-words font-display text-xl font-bold">{info.name}</p>
          {!info.doctor && road && (
            <dl className="grid grid-cols-3 gap-2 text-center">
              {([["кг кам кардан", road.kg], ["ҳафта", `≈ ${road.weeks}`], ["рӯзи машқ", `≈ ${road.weeks * info.days.length}`]] as const).map(([label, n]) => (
                <div key={label} className="flex flex-col-reverse justify-end rounded-xl bg-surface px-1 py-2">
                  <dt className="text-xs text-fg-muted">{label}</dt><dd className="num text-xl font-bold text-brand-ink">{n}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="space-y-2">
            <p className="font-bold text-warn-ink">Ин бозӣ нест</p>
            {info.doctor
              ? <p>Саломатии шумо аз вазн муҳимтар аст. Аввал духтур, баъд машқ.</p>
              : <>
                <p>Рӯзҳое мешаванд, ки машқ кардан намехоҳед. Аҳд маҳз барои ҳамон рӯзҳост.</p>
                <p>VaznOff ба ҷойи шумо машқ намекунад. Агар накунед, вазн кам намешавад. Рӯзи гузаронидашуда дар тақвим мемонад ва тренер онро мебинад.</p>
              </>}
          </div>
        </div>
      </div>
      <h3 className="font-bold">Ман аҳд мекунам:</h3>
      <div className="space-y-2.5">
        {lines.map((l) => (
          <Tick key={l.key} checked={signed.includes(l.key)} missing={!!error && !signed.includes(l.key)}
            onChange={(v) => onChange(v ? [...signed, l.key] : signed.filter((k) => k !== l.key))}>{l.text}</Tick>
        ))}
      </div>
      {error && left > 0
        ? <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>
        : <p className="text-sm text-fg-muted">{left > 0 ? `Қабул шуд: ${lines.length - left} аз ${lines.length}` : "Ҳамаи бандҳо қабул шуданд. Имзо монд"}</p>}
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
