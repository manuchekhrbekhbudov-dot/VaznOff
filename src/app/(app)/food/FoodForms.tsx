"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Button, Field, Input } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { IconCamera, IconCheck, IconClock, IconSwap, IconTrash, IconUndo } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compress-image";
import { attachFoodPhoto, deleteFoodLog, logCustomFood, logFood, logMenuMeal, resetMenuDish, swapMenuDish } from "@/app/actions/food";
import { PORTION_LABEL, PORTION_MULT, SWAP_COUNT, searchFoods, type Meal } from "@/lib/nutrition";

export type PickFood = { id: number; name: string; alt: string | null; label: string | null; portion_g: number; kcal_100: number | null; verify: boolean };
export type SwapChoice = { food_id: number; name: string; total: number; grams: number; diff: number; minutes: number | null; fresh: boolean; art: ReactNode };

// ---------------------------------------------------------------- «Аз меню хӯрдам» ва «Иваз кардан»
export function DishActions({ date, meal, canLog, logged, canReset, options }: {
  date: string; meal: Meal; canLog: boolean; logged: boolean; canReset: boolean; options: SwapChoice[];
}) {
  const a = useAction();
  const [open, setOpen] = useState(false);
  /** Аз кадом таом сар карда нишон медиҳем: якбора се таом */
  const [from, setFrom] = useState(0);
  const listId = `swap-${meal}`;
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {canLog && (
          <Button className="btn-sm btn-pair" variant={logged ? "secondary" : "primary"} loading={a.pending && !open}
            onClick={() => a.run(() => logMenuMeal({ date, meal }))}>
            {logged ? "Боз аз меню" : <><IconCheck size={18} /> Аз меню хӯрдам</>}
          </Button>
        )}
        {options.length > 0 && (
          <Button className="btn-sm btn-pair" variant="secondary" aria-expanded={open} aria-controls={listId} onClick={() => { setOpen(!open); setFrom(0); }}>
            <IconSwap size={18} /> Иваз кардан
          </Button>
        )}
      </div>
      {open && (
        <div id={listId} className="space-y-2 rounded-2xl bg-muted p-3">
          <p className="text-sm text-fg-muted">Қариб ҳамон калория (фарқ то 10%). Як хӯрок дар ҳафта на зиёда аз 2 бор.</p>
          <ul key={from} className="cascade space-y-2">
            {options.slice(from, from + SWAP_COUNT).map((o) => (
              <li key={o.food_id}>
                <button type="button" disabled={a.pending} onClick={() => a.run(() => swapMenuDish({ date, meal, food_id: o.food_id }), () => setOpen(false))}
                  className="flex w-full items-center gap-3 rounded-xl bg-surface p-2 text-left ring-1 ring-line transition-shadow hover:ring-brand focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60">
                  <span className="shrink-0" aria-hidden="true">{o.art}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug"><span>{o.name}</span>{o.fresh && <> <span className="chip chip-brand !min-h-5 !px-2 !py-0 align-[1px] !text-xs">Нав</span></>}</span>
                    <span className="flex flex-wrap items-center gap-x-3 text-sm text-fg-muted">
                      <span>{o.grams} г</span>
                      <span>{o.total} ккал{o.diff !== 0 && ` (${o.diff > 0 ? "+" : "−"}${Math.abs(o.diff)})`}</span>
                      {o.minutes != null && <span className="inline-flex items-center gap-1"><IconClock size={14} />{o.minutes} дақиқа</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {options.length > SWAP_COUNT && (
            <button type="button" onClick={() => setFrom(from + SWAP_COUNT < options.length ? from + SWAP_COUNT : 0)} className="tap inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
              <IconSwap size={16} /> Таомҳои дигар
            </button>
          )}
        </div>
      )}
      {canReset && (
        <button type="button" disabled={a.pending} onClick={() => a.run(() => resetMenuDish({ date, meal }))} className="tap inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
          <IconUndo size={16} /> Хӯроки аввалаи меню
        </button>
      )}
      <Msg m={a.msg} />
    </div>
  );
}

// ---------------------------------------------------------------- илова кардани хӯрок
export function AddFood({ meal, foods }: { meal: Meal; foods: PickFood[] }) {
  const a = useAction();
  const [mode, setMode] = useState<"list" | "custom">("list");
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<PickFood | null>(null);
  const [portion, setPortion] = useState<"small" | "medium" | "large" | "custom">("medium");
  const [grams, setGrams] = useState("");
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const results = useMemo(() => searchFoods(foods, query), [query, foods]);
  const g = sel ? (portion === "custom" ? Number(grams.replace(",", ".")) : sel.portion_g * PORTION_MULT[portion]) : 0;
  const preview = sel?.kcal_100 != null && g > 0 ? Math.round((sel.kcal_100 * g) / 100) : null;
  const reset = () => { setSel(null); setQuery(""); setGrams(""); setPortion("medium"); setName(""); setKcal(""); };

  return (
    <div className="space-y-3">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 text-sm font-semibold">
        {([["list", "Аз рӯйхат"], ["custom", "Бо дасти худ"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className={`min-h-11 rounded-xl transition ${mode === k ? "bg-surface text-fg shadow-1" : "text-fg-muted"}`}>{l}</button>
        ))}
      </div>

      {mode === "list" ? (
        <form noValidate className="space-y-3" onSubmit={(e) => {
          e.preventDefault();
          if (!sel) return;
          a.run(() => logFood({ meal, food_id: sel.id, portion, grams: portion === "custom" ? grams : undefined }), reset);
        }}>
          {!sel ? (
            <Field label="Хӯрокро ёбед" htmlFor={`q-${meal}`} hint="Масалан: ош, тухм, себ, нон">
              <Input id={`q-${meal}`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Номи хӯрок…" autoComplete="off" />
            </Field>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-brand-soft p-3 ring-1 ring-brand-line">
              <div className="min-w-0">
                <p className="font-bold">{sel.name}</p>
                <p className="text-xs text-fg-muted">1 порсия: {sel.label ?? `${sel.portion_g} г`}{sel.label ? ` (${sel.portion_g} г)` : ""}</p>
              </div>
              <button type="button" onClick={() => setSel(null)} className="tap shrink-0 text-sm font-semibold text-brand-ink underline">дигар</button>
            </div>
          )}
          {!sel && results.length > 0 && (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
              {results.map((f) => (
                <li key={f.id}>
                  <button type="button" disabled={f.kcal_100 == null} onClick={() => setSel(f)}
                    className="flex min-h-12 w-full items-center justify-between gap-2 px-3 text-left text-sm transition hover:bg-muted disabled:opacity-60">
                    <span className="min-w-0 font-semibold">{f.name}</span>
                    <span className="shrink-0 text-xs text-fg-subtle">
                      {f.kcal_100 == null ? "калория нест — админ пур мекунад" : `${Math.round((f.kcal_100 * f.portion_g) / 100)} ккал / порсия`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!sel && query.trim() && !results.length && (
            <p className="text-sm text-fg-muted">Ёфт нашуд. «Бо дасти худ»-ро интихоб кунед.</p>
          )}
          {sel && (
            <>
              <fieldset>
                <legend className="mb-1.5 text-sm font-semibold">Чӣ қадар хӯрдед?</legend>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["small", "medium", "large", "custom"] as const).map((p) => (
                    <label key={p} className={`grid min-h-12 cursor-pointer place-items-center rounded-xl px-1 text-center text-xs font-semibold ring-1 transition ${portion === p ? "bg-brand-soft text-brand-ink ring-brand" : "ring-line hover:bg-muted"}`}>
                      <input type="radio" name={`portion-${meal}`} value={p} checked={portion === p} onChange={() => setPortion(p)} className="sr-only" />
                      {p === "custom" ? "Грамм" : PORTION_LABEL[p]}
                    </label>
                  ))}
                </div>
              </fieldset>
              {portion === "custom" && (
                <Field label="Вазни хӯрок (г)" htmlFor={`g-${meal}`} error={a.errors.grams}>
                  <Input id={`g-${meal}`} inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} placeholder="масалан 250" invalid={!!a.errors.grams} />
                </Field>
              )}
              {sel.verify && <p className="text-xs text-fg-subtle">Рақамҳо тахминӣ ҳастанд: аз рӯи таркиби хӯрок ҳисоб шудаанд.</p>}
              <Button type="submit" loading={a.pending} disabled={portion === "custom" && !grams}>
                Илова кардан{preview != null ? ` · ${preview} ккал` : ""}
              </Button>
            </>
          )}
        </form>
      ) : (
        <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => logCustomFood({ meal, name, kcal, grams: grams || undefined }), reset); }}>
          <Field label="Чӣ хӯрдед?" htmlFor={`n-${meal}`} error={a.errors.name}>
            <Input id={`n-${meal}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="масалан: кабоби гӯшт" invalid={!!a.errors.name} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Калория (ккал)" htmlFor={`k-${meal}`} error={a.errors.kcal}>
              <Input id={`k-${meal}`} inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} invalid={!!a.errors.kcal} />
            </Field>
            <Field label="Вазн (г), агар донед" htmlFor={`cg-${meal}`} error={a.errors.grams}>
              <Input id={`cg-${meal}`} inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} invalid={!!a.errors.grams} />
            </Field>
          </div>
          <p className="text-xs text-fg-subtle">Агар калорияро намедонед, беҳтар аст хӯроки шабеҳро «Аз рӯйхат» интихоб кунед.</p>
          <Button type="submit" loading={a.pending}>Илова кардан</Button>
        </form>
      )}
      <Msg m={a.msg} />
    </div>
  );
}

// ---------------------------------------------------------------- як сатри хӯрдашуда
export function LogActions({ id, userId, hasPhoto }: { id: number; userId: string; hasPhoto: boolean }) {
  const a = useAction();
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <label className={`grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl text-fg-subtle transition hover:bg-muted hover:text-fg ${busy ? "animate-pulse" : ""}`}
        aria-label={hasPhoto ? "Акси табақро иваз кардан" : "Акси табақро илова кардан"} title="Акси табақ">
        <IconCamera size={20} />
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // вагарна ҳамон аксро дубора интихоб кардан мумкин нест
          if (!file) return;
          setBusy(true);
          try {
            const blob = await compressImage(file, 1080, 0.8);
            const path = `${userId}/food-${id}-${Date.now()}.${blob.type === "image/jpeg" ? "jpg" : "webp"}`;
            const { error } = await (await createClient()).storage.from("food-photos").upload(path, blob, { contentType: blob.type });
            if (error) throw error;
            a.run(() => attachFoodPhoto(id, path));
          } catch {
            a.run(async () => ({ ok: false, error: "Акс бор нашуд. Интернетро санҷед ва боз кӯшиш кунед." }));
          } finally { setBusy(false); }
        }} />
      </label>
      <button type="button" disabled={a.pending} aria-label="Нест кардан"
        onClick={() => { if (confirm("Инро аз рӯйхат нест кунем?")) a.run(() => deleteFoodLog(id)); }}
        className="grid min-h-11 min-w-11 place-items-center rounded-xl text-fg-subtle transition hover:bg-danger-soft hover:text-danger-ink active:scale-90"><IconTrash size={20} /></button>
      {a.msg && !a.msg.ok && <span role="alert" className="text-xs text-danger-ink">{a.msg.text}</span>}
    </div>
  );
}
