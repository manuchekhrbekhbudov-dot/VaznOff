"use client";

import { useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compress-image";
import {
  deleteProgressPhoto, deleteWeight, logWeight, saveDailyMetrics, saveMeasurements, saveProgressPhoto,
} from "@/app/actions/progress";
import { MEASURE_HINT, MEASURE_KEYS, MEASURE_LABEL, type MeasureKey } from "@/lib/progress";

// ---------------------------------------------------------------- вазн
export function WeightForm({ isWeighDay, lastKg }: { isWeighDay: boolean; lastKg: number }) {
  const a = useAction();
  const [kg, setKg] = useState("");
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => logWeight({ kg }), () => setKg("")); }}>
      <Field label="Вазни имрӯза (кг)" htmlFor="kg" error={a.errors.kg}
        hint={isWeighDay ? "Имрӯз рӯзи вазнкашӣ аст: саҳар, пеш аз хӯрок баркашед" : `Охирин вазн: ${lastKg} кг`}>
        <div className="flex gap-2">
          <Input id="kg" inputMode="decimal" placeholder="84,5" value={kg} invalid={!!a.errors.kg}
            onChange={(e) => setKg(e.target.value)} className="text-lg font-bold" />
          <Button type="submit" loading={a.pending} className="w-auto shrink-0 px-6">Нигоҳ доштан</Button>
        </div>
      </Field>
      <Msg m={a.msg} />
    </form>
  );
}

export function DeleteWeightButton({ id }: { id: number }) {
  const a = useAction();
  return (
    <button type="button" disabled={a.pending} aria-label="Ин вазнро нест кардан"
      onClick={() => { if (confirm("Ин вазнро нест кунем?")) a.run(() => deleteWeight(id)); }}
      className="grid min-h-11 min-w-11 place-items-center rounded-xl text-fg-subtle transition hover:bg-danger-soft hover:text-danger-ink active:scale-90">✕</button>
  );
}

// ---------------------------------------------------------------- андозаҳо
/** Расми оддии бадан: аз куҷо чен кардан */
export function MeasureGuide({ active }: { active: MeasureKey | null }) {
  const lines: Record<MeasureKey, [number, number, number]> = {
    neck: [50, 70, 37], chest: [32, 88, 62], arm: [18, 34, 74], waist: [36, 84, 92], thigh: [36, 58, 128],
  };
  return (
    <svg viewBox="0 0 120 180" className="h-44 w-auto" aria-hidden="true">
      <circle cx="60" cy="20" r="13" fill="var(--fig-skin)" />
      <path d="M 54 31 L 66 31 L 66 40 L 54 40 Z" fill="var(--fig-skin)" />
      <path d="M 34 44 Q 60 36 86 44 L 90 80 Q 88 96 84 104 L 36 104 Q 32 96 30 80 Z" fill="var(--fig-shirt)" />
      <path d="M 34 46 L 20 92 L 27 95 L 40 60 Z M 86 46 L 100 92 L 93 95 L 80 60 Z" fill="var(--fig-skin)" />
      <path d="M 36 104 L 84 104 L 82 120 L 62 120 L 60 112 L 58 120 L 38 120 Z" fill="var(--fig-pants)" />
      <path d="M 38 120 L 58 120 L 56 172 L 44 172 Z M 62 120 L 82 120 L 76 172 L 64 172 Z" fill="var(--fig-skin)" />
      {MEASURE_KEYS.map((k) => {
        const [x1, x2, y] = lines[k];
        const on = active === k;
        return (
          <g key={k}>
            <line x1={x1} x2={x2} y1={y} y2={y} stroke={on ? "var(--brand)" : "var(--fg-subtle)"} strokeWidth={on ? 3.5 : 2} strokeDasharray={on ? "0" : "3 3"} strokeLinecap="round" />
            {on && <circle cx={x2 + 4} cy={y} r="3" fill="var(--brand)" />}
          </g>
        );
      })}
    </svg>
  );
}

export function MeasureForm({ due, inDays, last }: { due: boolean; inDays: number; last: Partial<Record<MeasureKey, number>> }) {
  const a = useAction();
  const [vals, setVals] = useState<Record<MeasureKey, string>>({ waist: "", chest: "", arm: "", thigh: "", neck: "" });
  const [focus, setFocus] = useState<MeasureKey | null>("waist");
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => saveMeasurements(vals), () => setVals({ waist: "", chest: "", arm: "", thigh: "", neck: "" })); }}>
      {due
        ? <Alert tone="info" title="Вақти андозагирӣ">Ҳар 2 ҳафта бо сантиметр чен кунед — ин нишон медиҳад, ки чарб меравад, ҳатто агар вазн истода бошад.</Alert>
        : <p className="text-sm text-fg-muted">Андозагирии навбатӣ пас аз {inDays} рӯз. Агар хоҳед, ҳоло ҳам навишта метавонед.</p>}
      <div className="flex items-center gap-4">
        <div className="fig-stage shrink-0 rounded-2xl p-2 ring-1 ring-line"><MeasureGuide active={focus} /></div>
        <div className="min-w-0 flex-1 space-y-2">
          {MEASURE_KEYS.map((k) => (
            <div key={k}>
              <label htmlFor={`m-${k}`} className="flex items-baseline justify-between gap-2 text-sm font-semibold">
                <span>{MEASURE_LABEL[k]}</span>
                {last[k] != null && <span className="text-xs font-normal text-fg-subtle">охирин {last[k]}</span>}
              </label>
              <Input id={`m-${k}`} inputMode="decimal" placeholder="см" value={vals[k]} invalid={!!a.errors[k]}
                onFocus={() => setFocus(k)} onChange={(e) => setVals({ ...vals, [k]: e.target.value })} className="min-h-11" />
              {a.errors[k] && <p role="alert" className="text-xs font-medium text-danger-ink">{a.errors[k]}</p>}
            </div>
          ))}
        </div>
      </div>
      {focus && <p className="text-xs text-fg-muted">📏 {MEASURE_LABEL[focus]}: {MEASURE_HINT[focus]}</p>}
      <Msg m={a.msg} />
      <Button type="submit" loading={a.pending}>Андозаҳоро нигоҳ доштан</Button>
    </form>
  );
}

// ---------------------------------------------------------------- хоб ва қадамҳо
export function DailyForm({ sleep, steps }: { sleep: number | null; steps: number | null }) {
  const a = useAction();
  const [s, setS] = useState(sleep != null ? String(sleep) : "");
  const [st, setSt] = useState(steps != null ? String(steps) : "");
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => saveDailyMetrics({ sleep: s, steps: st })); }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="😴 Хоб (соат)" htmlFor="sleep" error={a.errors.sleep} hint="Мақсад: 7–9">
          <Input id="sleep" inputMode="decimal" placeholder="7,5" value={s} invalid={!!a.errors.sleep} onChange={(e) => setS(e.target.value)} />
        </Field>
        <Field label="👣 Қадамҳо" htmlFor="steps" error={a.errors.steps} hint="Мақсад: 8–10 ҳазор">
          <Input id="steps" inputMode="numeric" placeholder="8000" value={st} invalid={!!a.errors.steps} onChange={(e) => setSt(e.target.value.replace(/\D/g, ""))} />
        </Field>
      </div>
      <Msg m={a.msg} />
      <Button type="submit" variant="secondary" loading={a.pending}>Нигоҳ доштан</Button>
    </form>
  );
}

// ---------------------------------------------------------------- аксҳо
export function PhotoUpload({ userId }: { userId: string }) {
  const a = useAction();
  const [front, setFront] = useState<File | null>(null);
  const [side, setSide] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File, kind: string) => {
    const blob = await compressImage(file, 1080, 0.8);
    const ext = blob.type === "image/jpeg" ? "jpg" : "webp";
    const path = `${userId}/${kind}-${Date.now()}.${ext}`;
    const { error } = await createClient().storage.from("progress-photos").upload(path, blob, { contentType: blob.type });
    if (error) throw error;
    return path;
  };
  return (
    <form noValidate className="space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      if (!front && !side) return;
      setBusy(true);
      try {
        const fp = front ? await upload(front, "front") : null;
        const sp = side ? await upload(side, "side") : null;
        a.run(() => saveProgressPhoto({ front_path: fp, side_path: sp }), () => { setFront(null); setSide(null); });
      } catch {
        a.run(async () => ({ ok: false, error: "Акс бор нашуд. Интернетро санҷед ва боз кӯшиш кунед." }));
      } finally {
        setBusy(false);
      }
    }}>
      <div className="grid grid-cols-2 gap-3">
        {([["front", "Рӯ ба рӯ", front, setFront], ["side", "Аз паҳлӯ", side, setSide]] as const).map(([k, label, f, set]) => (
          <label key={k} className="fig-stage flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl p-3 text-center ring-1 ring-line transition hover:ring-brand-line">
            <span className="text-2xl" aria-hidden="true">{f ? "✅" : "📷"}</span>
            <span className="text-sm font-bold">{label}</span>
            <span className="max-w-full truncate text-xs text-fg-subtle">{f ? f.name : "Интихоб кунед"}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => set(e.target.files?.[0] ?? null)} />
          </label>
        ))}
      </div>
      <p className="text-xs text-fg-muted">🔒 Аксҳоро танҳо шумо мебинед — на тренер, на админ. Пеш аз бор шудан фишурда мешаванд.</p>
      <Msg m={a.msg} />
      <Button type="submit" loading={busy || a.pending} disabled={!front && !side}>Аксҳоро бор кардан</Button>
    </form>
  );
}

export function DeletePhotoButton({ id }: { id: number }) {
  const a = useAction();
  return (
    <Button variant="secondary" className="w-auto" loading={a.pending}
      onClick={() => { if (confirm("Ин аксҳоро тамоман нест кунем?")) a.run(() => deleteProgressPhoto(id)); }}>Нест кардан</Button>
  );
}
