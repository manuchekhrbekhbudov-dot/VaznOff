"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { MealIcon } from "@/components/MealIcon";
import { IconChevron, IconSearch, IconSend } from "@/components/icons";
import { suggestFood } from "@/app/actions/trainer";
import { heavyReasons, heavyText, MAX_DAY_SHARE, type HeavyReason } from "@/lib/heavy";
import { MEAL_LABEL, searchFoods, type Meal } from "@/lib/nutrition";

export type MenuSlot = { meal: Meal; name: string | null; kcal: number; grams: number; mine: boolean; art: ReactNode };
export type MenuDay = { date: string; label: string; slots: MenuSlot[] };
export type FoodOption = {
  id: number; name: string; alt: string | null; meals: Meal[]; onMenu: boolean; kcal100: number; portion: number;
  /** сабабҳое, ки ба андозаи порция вобаста нестанд: рӯйхати манъ, бирён, зич */
  reasons: HeavyReason[];
};

const num = (t: string) => { const v = Number(t.trim().replace(",", ".")); return t.trim() && Number.isFinite(v) ? v : null; };

/** Менюи мизоҷ ва пешниҳоди хӯрок. Хӯроки вазнин ҳангоми навиштан сурх мешавад ва фиристода намешавад. */
export function SuggestFood({ clientId, days, foods, dayKcal }: { clientId: string; days: MenuDay[]; foods: FoodOption[]; dayKcal: number }) {
  const [date, setDate] = useState(days[0].date);
  const [meal, setMeal] = useState<Meal | null>(null);
  const day = days.find((d) => d.date === date) ?? days[0];
  const slot = day.slots.find((s) => s.meal === meal);
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Рӯз" className="scroll-row -mx-4 flex gap-1.5 overflow-x-auto px-4 py-0.5 min-[400px]:-mx-5 min-[400px]:px-5">
        {days.map((d) => (
          <button key={d.date} type="button" aria-pressed={d.date === date} onClick={() => { setDate(d.date); setMeal(null); }} className="tab-chip">{d.label}</button>
        ))}
      </div>
      <ul className="divide-y divide-line">
        {day.slots.map((s) => (
          <li key={s.meal}>
            <button type="button" aria-expanded={meal === s.meal} onClick={() => setMeal(meal === s.meal ? null : s.meal)}
              className="flex min-h-16 w-full items-center gap-3 py-2 text-left">
              <span className="w-12 shrink-0" aria-hidden="true">{s.art}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-xs text-fg-muted"><MealIcon meal={s.meal} size={14} /> {MEAL_LABEL[s.meal]}</span>
                <span className="block font-semibold leading-snug">{s.name ?? "хӯрок нест"}</span>
                <span className="block text-xs text-fg-muted">{s.grams} г · {s.kcal} ккал</span>
                {s.mine && <span className="block text-xs font-semibold text-brand-ink">пешниҳоди тренер</span>}
              </span>
              <IconChevron size={18} className={`shrink-0 text-fg-subtle transition-transform ${meal === s.meal ? "rotate-90" : ""}`} />
            </button>
            {meal === s.meal && slot && (
              <SuggestForm key={`${date}-${s.meal}`} clientId={clientId} date={date} meal={s.meal} now={slot.name} foods={foods} dayKcal={dayKcal} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SuggestForm({ clientId, date, meal, now, foods, dayKcal }: {
  clientId: string; date: string; meal: Meal; now: string | null; foods: FoodOption[]; dayKcal: number;
}) {
  const a = useAction();
  const [custom, setCustom] = useState(false);
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<FoodOption | null>(null);
  const [name, setName] = useState("");
  const [grams, setGrams] = useState("");
  const [kcal, setKcal] = useState("");
  const [note, setNote] = useState("");

  const found = useMemo(() => (query.trim()
    ? searchFoods(foods, query, 6)
    : foods.filter((f) => f.onMenu && f.meals.includes(meal) && f.name !== now).slice(0, 5)), [query, foods, meal, now]);
  const g = num(grams), k = num(kcal);
  const title = custom ? name.trim() : sel?.name ?? "";
  const reasons: HeavyReason[] = custom
    ? (title.length > 1 ? heavyReasons({ name: title, kcal: k, grams: g }, dayKcal) : [])
    : sel ? [...sel.reasons, ...(g != null && (sel.kcal100 * g) / 100 > dayKcal * MAX_DAY_SHARE ? ["big" as const] : [])] : [];
  const ready = custom ? title.length > 1 && g != null && k != null : !!sel;
  const send = () => a.run(() => suggestFood(clientId, custom
    ? { date, meal, food_id: null, name: title, grams, kcal, note: note || undefined }
    : { date, meal, food_id: sel!.id, grams: grams || undefined, note: note || undefined }),
  () => { setSel(null); setQuery(""); setName(""); setGrams(""); setKcal(""); setNote(""); });

  return (
    <form noValidate className="mb-3 space-y-3 rounded-2xl bg-muted p-3" onSubmit={(e) => { e.preventDefault(); if (ready && !reasons.length) send(); }}>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 text-sm font-semibold">
        {([[false, "Аз рӯйхат"], [true, "Хӯроки дигар"]] as const).map(([v, l]) => (
          <button key={l} type="button" role="tab" aria-selected={custom === v} onClick={() => { setCustom(v); a.setMsg(null); }}
            className={`min-h-11 rounded-lg ${custom === v ? "bg-fg text-canvas" : "text-fg-muted"}`}>{l}</button>
        ))}
      </div>

      {!custom && !sel && (
        <>
          <Field label="Хӯрокро ёбед" htmlFor="sg-q">
            <span className="relative block">
              <IconSearch size={20} className="pointer-events-none absolute left-3.5 top-3.5 text-fg-subtle" />
              <Input id="sg-q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Номи хӯрок" autoComplete="off" className="pl-11" />
            </span>
          </Field>
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-surface">
            {found.map((f) => (
              <li key={f.id}>
                <button type="button" onClick={() => { setSel(f); a.setMsg(null); }} className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm">
                  <span className="min-w-0 font-semibold">{f.name}</span>
                  {f.reasons.length > 0
                    ? <span className="shrink-0 font-semibold text-danger-ink">вазнин</span>
                    : <span className="shrink-0 text-fg-muted">{Math.round((f.kcal100 * f.portion) / 100)} ккал</span>}
                </button>
              </li>
            ))}
          </ul>
          {query.trim() && !found.length && <p className="text-sm text-fg-muted">Ёфт нашуд. «Хӯроки дигар»-ро интихоб кунед ва грамму калорияро нависед.</p>}
        </>
      )}

      {!custom && sel && (
        <>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-surface p-3">
            <p className="min-w-0 font-semibold">{sel.name}</p>
            <button type="button" onClick={() => setSel(null)} className="tap shrink-0 text-sm font-semibold text-brand-ink underline">дигар</button>
          </div>
          <Field label="Грамм (ихтиёрӣ)" htmlFor="sg-g" error={a.errors.grams} hint="Холӣ монад, порция аз рӯи норми мизоҷ ҳисоб мешавад">
            <Input id="sg-g" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} placeholder={String(Math.round(sel.portion))} invalid={!!a.errors.grams} />
          </Field>
        </>
      )}

      {custom && (
        <>
          <Field label="Номи хӯрок" htmlFor="sg-n" error={a.errors.name}>
            <Input id="sg-n" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="масалан: моҳӣ бо сабзавот" invalid={!!a.errors.name} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Грамм" htmlFor="sg-cg" error={a.errors.grams}><Input id="sg-cg" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} invalid={!!a.errors.grams} /></Field>
            <Field label="Калория (ккал)" htmlFor="sg-k" error={a.errors.kcal}><Input id="sg-k" inputMode="decimal" value={kcal} onChange={(e) => setKcal(e.target.value)} invalid={!!a.errors.kcal} /></Field>
          </div>
        </>
      )}

      {reasons.length > 0 && (
        <Alert tone="error" title="Хӯроки вазнин">«{title}»: {heavyText(reasons)}. Ба мизоҷ фиристода намешавад, чизи сабуктарро интихоб кунед.</Alert>
      )}
      {(custom || sel) && !reasons.length && (
        <Field label="Эзоҳ ба мизоҷ (ихтиёрӣ)" htmlFor="sg-t" error={a.errors.note}>
          <Input id="sg-t" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="масалан: пеш аз тренировка хӯред" />
        </Field>
      )}
      {(custom || sel) && <Button type="submit" loading={a.pending} disabled={!ready || reasons.length > 0}><IconSend size={20} /> Ба мизоҷ фиристодан</Button>}
      <Msg m={a.msg} />
    </form>
  );
}
