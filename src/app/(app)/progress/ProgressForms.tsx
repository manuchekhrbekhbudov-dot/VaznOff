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
          <Input id="kg" inputMode="decimal" placeholder={String(lastKg).replace(".", ",")} value={kg} invalid={!!a.errors.kg}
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
/**
 * Расми бадан бо лентаи сантиметр дар ҳар ҷойи чен: гардан (зери себаки гулӯ),
 * сина (зери бағал), бозу (ҷойи ғафстарин), камар (сатҳи ноф), рон (зери кос).
 * Ҳар лента бадро давр мезанад: пеш — хати пурра, пушт — нуқтачин.
 * Пахш кардани лента ё номаш майдони худашро мекушояд.
 */
type Band = { cx: number; cy: number; rx: number; rot: number; side: "l" | "r"; ly: number };
const BANDS: Record<MeasureKey, Band> = {
  neck: { cx: 160, cy: 61, rx: 10, rot: 0, side: "l", ly: 40 },
  chest: { cx: 160, cy: 98, rx: 39, rot: 0, side: "r", ly: 82 },
  arm: { cx: 109, cy: 120, rx: 9.5, rot: 8, side: "l", ly: 122 },
  waist: { cx: 160, cy: 140, rx: 36, rot: 0, side: "r", ly: 150 },
  thigh: { cx: 141.5, cy: 214, rx: 16.5, rot: 0, side: "l", ly: 214 },
};
const TAPE = "#f59e0b";

export function MeasureGuide({ active, values, last, onPick }: {
  active: MeasureKey | null;
  values: Partial<Record<MeasureKey, string>>;
  last: Partial<Record<MeasureKey, number>>;
  onPick: (k: MeasureKey) => void;
}) {
  const shown = (k: MeasureKey) => {
    const v = values[k]?.trim().replace(",", ".");
    if (v && Number.isFinite(Number(v))) return { text: `${Number(v)} см`, fresh: true };
    if (last[k] != null) return { text: `${last[k]} см`, fresh: false };
    return { text: "— см", fresh: false };
  };
  return (
    <svg viewBox="0 0 320 306" className="mx-auto block h-auto w-full max-w-sm select-none" role="img"
      aria-label="Ҷойҳои андозагирӣ дар бадан: гардан, сина, бозу, камар, рон">
      {/* соя */}
      <ellipse cx="160" cy="298" rx="46" ry="5" fill="var(--fig-shadow)" />
      {/* пойҳо */}
      <path d="M124 196 L158 196 L154 252 L150 290 L134 290 L130 252 Z" fill="var(--fig-skin)" />
      <path d="M162 196 L196 196 L190 252 L186 290 L170 290 L166 252 Z" fill="var(--fig-skin-2)" />
      <path d="M128 288 L156 288 Q158 298 150 299 L126 299 Q122 293 128 288 Z M164 288 L192 288 Q198 293 194 299 L170 299 Q162 298 164 288 Z" fill="var(--fig-shoe)" />
      {/* шорт */}
      <path d="M125 156 L195 156 L198 202 L163 202 L160 186 L157 202 L122 202 Z" fill="var(--fig-pants)" />
      {/* дастҳо */}
      <path d="M113 90 L104 148 L100 190" fill="none" stroke="var(--fig-skin)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M207 90 L216 148 L220 190" fill="none" stroke="var(--fig-skin-2)" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      {/* гардан ва сар */}
      <rect x="150" y="46" width="20" height="24" rx="6" fill="var(--fig-skin-2)" />
      <circle cx="160" cy="32" r="19" fill="var(--fig-skin)" />
      <path d="M141 30 Q142 12 160 12 Q178 12 179 30 Q172 21 160 21 Q148 21 141 30 Z" fill="var(--fig-hair)" />
      {/* футболка */}
      <path d="M120 74 Q160 62 200 74 L218 104 L203 110 L198 100 Q196 128 196 160 L124 160 Q124 128 122 100 L117 110 L102 104 Z" fill="var(--fig-shirt)" />
      <path d="M150 67 Q160 76 170 67" fill="none" stroke="var(--fig-shirt-2)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="160" cy="140" r="1.6" fill="var(--fig-shirt-2)" />

      {MEASURE_KEYS.map((k) => {
        const b = BANDS[k];
        const on = active === k;
        const ry = Math.max(2.2, b.rx * 0.16);
        const color = on ? TAPE : "rgb(255 255 255 / 0.85)";
        const edgeX = b.side === "l" ? b.cx - b.rx : b.cx + b.rx;
        const labelX = b.side === "l" ? 6 : 314;
        const lineEnd = b.side === "l" ? 76 : 244;
        const s = shown(k);
        return (
          <g key={k} onClick={() => onPick(k)} className="cursor-pointer" data-measure={k}>
            {/* майдони пахш барои ангушт: лента + хати ишора, ноаён */}
            <path d={`M ${b.cx - b.rx - 4} ${b.cy} L ${b.cx + b.rx + 4} ${b.cy}`} transform={`rotate(${b.rot} ${b.cx} ${b.cy})`}
              stroke="transparent" strokeWidth="16" strokeLinecap="round" />
            <path d={`M ${edgeX} ${b.cy} L ${lineEnd} ${b.ly}`} stroke="transparent" strokeWidth="14" strokeLinecap="round" />
            <g transform={`rotate(${b.rot} ${b.cx} ${b.cy})`}>
              {/* пушт (нуқтачин) */}
              <path d={`M ${b.cx - b.rx} ${b.cy} A ${b.rx} ${ry} 0 0 1 ${b.cx + b.rx} ${b.cy}`} fill="none"
                stroke={color} strokeWidth={on ? 2 : 1.4} strokeDasharray="2.5 2.5" opacity={on ? 0.9 : 0.6} />
              {/* пеш */}
              <path d={`M ${b.cx - b.rx} ${b.cy} A ${b.rx} ${ry} 0 0 0 ${b.cx + b.rx} ${b.cy}`} fill="none"
                stroke={on ? TAPE : "rgb(15 23 42 / 0.55)"} strokeWidth={on ? 4.5 : 3} strokeLinecap="round" />
              {!on && <path d={`M ${b.cx - b.rx} ${b.cy} A ${b.rx} ${ry} 0 0 0 ${b.cx + b.rx} ${b.cy}`} fill="none"
                stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 2" />}
              {on && Array.from({ length: Math.max(2, Math.round(b.rx / 5)) }, (_, i) => {
                const n = Math.max(2, Math.round(b.rx / 5));
                const t = Math.PI * (i + 1) / (n + 1);
                const x = b.cx - b.rx * Math.cos(t), y = b.cy + ry * Math.sin(t);
                return <line key={i} x1={x} x2={x} y1={y - 2.2} y2={y + 2.2} stroke="#78350f" strokeWidth="0.9" />;
              })}
            </g>
            {/* хати ишора ва ном */}
            <path d={`M ${edgeX} ${b.cy} L ${lineEnd} ${b.ly}`} fill="none" stroke={on ? TAPE : "var(--fg-subtle)"}
              strokeWidth={on ? 1.6 : 1} strokeDasharray={on ? undefined : "2 2"} />
            <circle cx={edgeX} cy={b.cy} r={on ? 2.6 : 1.8} fill={on ? TAPE : "var(--fg-subtle)"} />
            <rect x={b.side === "l" ? 2 : 242} y={b.ly - 18} width="76" height="34" rx="9"
              fill={on ? "rgb(245 158 11 / 0.16)" : "transparent"} stroke={on ? TAPE : "transparent"} strokeWidth="1.2" />
            <text x={labelX} y={b.ly - 4} textAnchor={b.side === "l" ? "start" : "end"} fontSize="11.5" fontWeight="700"
              fill={on ? "var(--warn-ink)" : "var(--fg-muted)"}>{MEASURE_LABEL[k]}</text>
            <text x={labelX} y={b.ly + 11} textAnchor={b.side === "l" ? "start" : "end"} fontSize="14" fontWeight="800"
              fill={s.fresh ? "var(--fg)" : "var(--fg-subtle)"}>{s.text}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function MeasureForm({ due, inDays, last }: { due: boolean; inDays: number; last: Partial<Record<MeasureKey, number>> }) {
  const a = useAction();
  const empty = { waist: "", chest: "", arm: "", thigh: "", neck: "" };
  const [vals, setVals] = useState<Record<MeasureKey, string>>(empty);
  const [focus, setFocus] = useState<MeasureKey | null>("waist");
  const pick = (k: MeasureKey) => {
    setFocus(k);
    document.getElementById(`m-${k}`)?.focus();
  };
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => saveMeasurements(vals), () => setVals(empty)); }}>
      {due
        ? <Alert tone="info" title="Вақти андозагирӣ">Ҳар 2 ҳафта бо сантиметр чен кунед — ин нишон медиҳад, ки чарб меравад, ҳатто агар вазн истода бошад.</Alert>
        : <p className="text-sm text-fg-muted">Андозагирии навбатӣ пас аз {inDays} рӯз. Агар хоҳед, ҳоло ҳам навишта метавонед.</p>}
      <div className="fig-stage rounded-2xl px-1 py-2 ring-1 ring-line">
        <MeasureGuide active={focus} values={vals} last={last} onPick={pick} />
        {focus && (
          <p className="mx-3 mt-1 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn-ink ring-1 ring-warn-line" aria-live="polite">
            📏 <b>{MEASURE_LABEL[focus]}:</b> {MEASURE_HINT[focus]}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2">
        {MEASURE_KEYS.map((k) => (
          <div key={k} className={k === "neck" ? "col-span-2" : undefined}>
            <label htmlFor={`m-${k}`} className={`flex items-baseline justify-between gap-2 text-sm font-semibold ${focus === k ? "text-warn-ink" : ""}`}>
              <span>{MEASURE_LABEL[k]}</span>
              {last[k] != null && <span className="text-xs font-normal text-fg-subtle">охирин {last[k]}</span>}
            </label>
            <Input id={`m-${k}`} inputMode="decimal" placeholder="см" value={vals[k]} invalid={!!a.errors[k]}
              onFocus={() => setFocus(k)} onChange={(e) => setVals({ ...vals, [k]: e.target.value })}
              className={`min-h-11 ${focus === k ? "ring-2 ring-warn-line" : ""}`} />
            {a.errors[k] && <p role="alert" className="text-xs font-medium text-danger-ink">{a.errors[k]}</p>}
          </div>
        ))}
      </div>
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
