"use client";

import { useRef, useState } from "react";
import { formatISODateTj } from "@/lib/labels";

const short = (iso: string) => formatISODateTj(iso).replace(/ \d{4}$/, "");

/**
 * Як рақам дар як рӯз: сутунҳои борик аз як хати поён. Бо ламс рӯз ва рақамаш дар боло мебарояд.
 * Ҷадвали рақамҳо дар саҳифа алоҳида аст, бинобар ин худи график барои хонандаи экран як расм аст.
 */
export function DayBars({ title, days }: { title: string; days: { day: string; n: number }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.n), 1);
  const total = days.reduce((s, d) => s + d.n, 0);
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r) setAt(Math.min(days.length - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * days.length))));
  };
  return (
    <figure>
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="shrink-0 text-sm text-fg-muted">
          {at == null ? <>дар {days.length} рӯз: <b className="num text-lg text-fg">{total}</b></> : <>{short(days[at].day)}: <b className="num text-lg text-fg">{days[at].n}</b></>}
        </span>
      </figcaption>
      <div className="mt-2 flex gap-2">
        <span className="w-5 shrink-0 -translate-y-2 text-right text-xs text-fg-subtle" aria-hidden="true">{max}</span>
        <div ref={box} role="img" aria-label={`${title}: дар ${days.length} рӯз ${total}, аз ҳама зиёд дар як рӯз ${max}`}
          className="flex h-20 flex-1 touch-pan-y select-none items-end border-b border-t border-b-fg-subtle border-t-line"
          onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setAt(null)}>
          {days.map((d, i) => (
            <span key={d.day} className="flex h-full flex-1 items-end px-px">
              <span className={`bar-grow w-full rounded-t-[4px] ${at === i ? "bg-brand-strong" : "bg-brand"}`} style={{ height: `${(d.n / max) * 100}%`, animationDelay: `${i * 14}ms` }} />
            </span>
          ))}
        </div>
      </div>
      <p className="mt-1 flex justify-between pl-7 text-xs text-fg-subtle" aria-hidden="true"><span>{short(days[0].day)}</span><span>имрӯз</span></p>
    </figure>
  );
}
