"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Field, Input } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compress-image";
import { attachFoodPhoto, deleteFoodLog, logCustomFood, logFood, logMenuMeal } from "@/app/actions/food";
import { PORTION_LABEL, PORTION_MULT, type Meal, type MenuItem } from "@/lib/nutrition";

export type PickFood = { id: number; name: string; alt: string | null; label: string | null; portion_g: number; kcal_100: number | null; verify: boolean };

// ---------------------------------------------------------------- меню бо иваз
export function MenuMeal({ date, meal, items, alts, canLog, logged }: {
  date: string; meal: Meal; items: MenuItem[]; alts: MenuItem[][]; canLog: boolean; logged: boolean;
}) {
  const a = useAction();
  const key = `vaznoff-swap:${date}:${meal}`;
  const [swap, setSwap] = useState<Record<number, number>>({});
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? "{}");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- ивазҳо танҳо дар браузер нигоҳ дошта мешаванд
      if (v && typeof v === "object") setSwap(v);
    } catch { /* холӣ */ }
  }, [key]);
  const choose = (i: number, j: number | null) => {
    const next = { ...swap };
    if (j == null) delete next[i]; else next[i] = j;
    setSwap(next);
    setOpen(null);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* холӣ */ }
  };
  const shown = items.map((it, i) => (swap[i] != null && alts[i]?.[swap[i]] ? alts[i][swap[i]] : it));
  const total = shown.reduce((s, i) => s + i.kcal, 0);

  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {shown.map((it, i) => (
          <li key={i} className="rounded-2xl bg-muted/70 p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold leading-snug">{it.name}{swap[i] != null && <span className="ml-1 text-xs font-semibold text-brand-ink">· иваз шуд</span>}</p>
                <p className="text-sm text-fg-muted">{it.label}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-extrabold">{it.kcal}<span className="text-xs font-semibold text-fg-subtle"> ккал</span></p>
                {alts[i]?.length > 0 && (
                  <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}
                    className="tap text-xs font-semibold text-brand-ink underline">иваз кардан</button>
                )}
              </div>
            </div>
            {open === i && (
              <div className="mt-2 space-y-1 border-t border-line pt-2">
                <p className="text-xs text-fg-subtle">Ҳамон қадар калория:</p>
                {swap[i] != null && (
                  <button type="button" onClick={() => choose(i, null)} className="flex min-h-11 w-full items-center justify-between rounded-xl px-2 text-left text-sm hover:bg-surface">
                    <span>↩︎ {items[i].name}</span><span className="font-bold">{items[i].kcal}</span>
                  </button>
                )}
                {alts[i].map((alt, j) => j !== swap[i] && (
                  <button key={alt.food_id} type="button" onClick={() => choose(i, j)}
                    className="flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2 text-left text-sm hover:bg-surface">
                    <span className="min-w-0"><span className="font-semibold">{alt.name}</span> <span className="text-fg-subtle">· {alt.label}</span></span>
                    <span className="shrink-0 font-bold">{alt.kcal}</span>
                  </button>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-fg-muted">Ҳамагӣ: <b className="text-fg">{total} ккал</b></p>
        {canLog && (
          <Button className="btn-sm w-auto" variant={logged ? "secondary" : "primary"} loading={a.pending}
            onClick={() => a.run(() => logMenuMeal({ meal, items: shown.map((s) => ({ food_id: s.food_id, mult: s.mult })) }))}>
            {logged ? "Боз аз меню" : "✅ Аз меню хӯрдам"}
          </Button>
        )}
      </div>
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
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return foods.filter((f) => f.name.toLowerCase().includes(q) || (f.alt ?? "").toLowerCase().includes(q)).slice(0, 8);
  }, [query, foods]);
  const g = sel ? (portion === "custom" ? Number(grams.replace(",", ".")) : sel.portion_g * PORTION_MULT[portion]) : 0;
  const preview = sel?.kcal_100 != null && g > 0 ? Math.round((sel.kcal_100 * g) / 100) : null;
  const reset = () => { setSel(null); setQuery(""); setGrams(""); setPortion("medium"); setName(""); setKcal(""); };

  return (
    <div className="space-y-3">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1 text-sm font-semibold">
        {([["list", "Аз рӯйхат"], ["custom", "Бо дасти худ"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
            className={`min-h-11 rounded-xl transition ${mode === k ? "bg-surface shadow-1" : "text-fg-muted"}`}>{l}</button>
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
              {sel.verify && <p className="text-xs text-fg-subtle">ℹ️ Рақамҳо тахминӣ ҳастанд (аз рецепт), админ онҳоро месанҷад.</p>}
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
      <label className={`grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-xl text-base transition hover:bg-muted ${busy ? "animate-pulse" : ""}`}
        aria-label={hasPhoto ? "Акси табақро иваз кардан" : "Акси табақро илова кардан"} title="Акси табақ">
        📷
        <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setBusy(true);
          try {
            const blob = await compressImage(file, 1080, 0.8);
            const path = `${userId}/food-${id}-${Date.now()}.${blob.type === "image/jpeg" ? "jpg" : "webp"}`;
            const { error } = await createClient().storage.from("food-photos").upload(path, blob, { contentType: blob.type });
            if (error) throw error;
            a.run(() => attachFoodPhoto(id, path));
          } catch {
            a.run(async () => ({ ok: false, error: "Акс бор нашуд. Интернетро санҷед ва боз кӯшиш кунед." }));
          } finally { setBusy(false); }
        }} />
      </label>
      <button type="button" disabled={a.pending} aria-label="Нест кардан"
        onClick={() => { if (confirm("Инро аз рӯйхат нест кунем?")) a.run(() => deleteFoodLog(id)); }}
        className="grid min-h-11 min-w-11 place-items-center rounded-xl text-fg-subtle transition hover:bg-danger-soft hover:text-danger-ink active:scale-90">✕</button>
      {a.msg && !a.msg.ok && <span role="alert" className="text-xs text-danger-ink">{a.msg.text}</span>}
    </div>
  );
}
