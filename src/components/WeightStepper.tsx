"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "./ui";
import { IconAlert, IconMinus, IconPlus } from "./icons";
import { nudge } from "./fx";
import { dec } from "@/lib/format";
import { MAX_KG, MIN_KG, WARNING_TEXT, weightWarning, type Range } from "@/lib/training/dumbbell";

const bump = (e: MouseEvent, up: boolean) => nudge(e.currentTarget.parentElement?.querySelector("input") ?? null, up);
const parse = (t: string) => Number(t.trim().replace(",", "."));

/** Вазни машқ: [−] 12 кг [+]. Агар аз доираи тавсия хеле зиёд бошад, аввал мепурсад. compact — як сатр, барои картаи машқ. */
export function WeightStepper({ name, value, range, perHand, compact = false, onChange }: {
  name: string; value: number | null; range: Range | null; perHand: boolean; compact?: boolean; onChange: (kg: number) => void;
}) {
  const [text, setText] = useState(value == null ? "" : dec(value));
  const [ask, setAsk] = useState<number | null>(null);
  const askBox = useRef<HTMLDivElement>(null);
  // савол набояд дар зери тугмаи асосӣ монад
  useEffect(() => { if (ask != null) askBox.current?.scrollIntoView({ block: "center" }); }, [ask]);
  const kg = text === "" ? null : parse(text);
  const warn = kg != null && Number.isFinite(kg) && range ? weightWarning(kg, range) : null;

  const put = (w: number) => {
    if (!Number.isFinite(w)) { setText(value == null ? "" : dec(value)); return; }
    const next = Math.max(MIN_KG, Math.min(MAX_KG, Math.round(w * 2) / 2));
    setText(dec(next));
    if (next === value) { setAsk(null); return; }
    if (range && weightWarning(next, range) === "too_heavy") { setAsk(next); return; }
    setAsk(null);
    onChange(next);
  };
  const from = kg != null && Number.isFinite(kg) ? kg : range?.min ?? 10;
  return (
    <div className={compact ? "wk-weight" : "space-y-2"}>
      <p className={compact ? "min-w-0 text-sm leading-snug" : "flex flex-wrap items-baseline justify-between gap-x-3 text-sm"}>
        <span className="font-semibold">{perHand ? "Гантел, ҳар даст" : "Вазн"}</span>
        {range && <span className={`text-fg-muted ${compact ? "block text-balance text-[13px]" : ""}`}>{compact ? "Тавсия: " : "Тавсия барои шумо: "}{range.min}–{range.max} кг</span>}
      </p>
      <div className={`wk-stepper ${compact ? "is-small" : ""}`}>
        <button type="button" aria-label="Вазнро кам кардан" onClick={(e) => { put(from - 1); bump(e, false); }}><IconMinus size={24} /></button>
        <label>
          <input inputMode="decimal" autoComplete="off" aria-label={`Вазн барои ${name}`} value={text} placeholder="—" size={Math.max(1, text.length)}
            onChange={(e) => setText(e.target.value)} onFocus={(e) => e.target.select()} onBlur={(e) => e.target.value.trim() !== "" && put(parse(e.target.value))}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          <span aria-hidden="true">кг</span>
        </label>
        <button type="button" aria-label="Вазнро зиёд кардан" onClick={(e) => { put(from + 1); bump(e, true); }}><IconPlus size={24} /></button>
      </div>
      {ask != null ? (
        <div ref={askBox} role="alert" className="space-y-3 rounded-2xl bg-warn-soft p-3.5 text-sm text-warn-ink ring-1 ring-warn-line">
          <p className="flex gap-2 font-semibold"><IconAlert size={20} className="shrink-0" /> {WARNING_TEXT.too_heavy}</p>
          <div className="flex gap-2">
            <Button variant="secondary" className="btn-sm w-auto" onClick={() => { setAsk(null); setText(value == null ? "" : dec(value)); }}>Не</Button>
            <Button variant="secondary" className="btn-sm w-auto" onClick={() => { const w = ask; setAsk(null); onChange(w); }}>Ҳа, боварӣ дорам</Button>
          </div>
        </div>
      ) : warn === "above_norm" && <p className="text-sm font-semibold text-warn-ink">{WARNING_TEXT.above_norm}</p>}
    </div>
  );
}
