"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Choice, Field, Input, Select, Textarea } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compress-image";
import { EQUIPMENT_LABEL, LEVEL_LABEL, PAIN_LABEL } from "@/lib/labels";
import { CATEGORY_LABEL, MUSCLE_LABEL, PATTERN_LABEL } from "@/lib/training/labels";
import type { Database } from "@/lib/database.types";
import {
  addSubstitute, deleteExercise, removeSubstitute, saveExercise, setExerciseImage, setExerciseVideo, type ExerciseInput,
} from "@/app/actions/exercises";

export type ExerciseRow = Database["public"]["Tables"]["exercises"]["Row"];
type Pain = "knee" | "back" | "shoulder";
type Msg = { ok: boolean; text: string } | null;

const opts = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((k) => ({ value: k, label: labels[k] }));

const EMPTY: ExerciseInput = {
  slug: "", name_tj: "", name_alt: "", muscle_group: "legs", category: "strength", equipment: "none", level: "beginner",
  size: "big", pattern: "other", is_core_lift: false, uses_weight: false, high_impact: false, stresses: [],
  technique: "", video_url: "", active: true, met: "", met_code: "", muscles: "", mistake: "", easy_variant: "", home_variant: "",
  plan_use: "all", each_side: false, dose_sets: "", dose_reps: "", source_name: "", source_url: "",
};
const PLAN_USE = { all: "Бале, дар ҳама ҷо", extra: "Танҳо машқи ёрирасон", none: "Не, танҳо дар китобхона" } as const;

/** Интихоби файл мисли тугма */
const FILE = "block w-full text-sm text-fg-muted file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-xl file:border-0 file:bg-muted file:px-4 file:font-semibold file:text-fg";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input type="checkbox" className="h-5 w-5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function ExerciseForm({ row, all, subs }: {
  row: ExerciseRow | null; all: { id: number; name_tj: string }[];
  subs: { id: number; substitute_id: number; pain: Pain | null }[];
}) {
  const router = useRouter();
  const [v, setV] = useState<ExerciseInput>(row ? {
    slug: row.slug, name_tj: row.name_tj, name_alt: row.name_alt ?? "", muscle_group: row.muscle_group, category: row.category,
    equipment: row.equipment, level: row.level, size: row.size, pattern: row.pattern, is_core_lift: row.is_core_lift,
    uses_weight: row.uses_weight, high_impact: row.high_impact, stresses: row.stresses, technique: row.technique,
    video_url: row.video_url ?? "", active: row.active, met: row.met == null ? "" : String(row.met).replace(".", ","), met_code: row.met_code ?? "",
    muscles: row.muscles ?? "", mistake: row.mistake ?? "", easy_variant: row.easy_variant ?? "", home_variant: row.home_variant ?? "",
    plan_use: row.plan_use as ExerciseInput["plan_use"], each_side: row.each_side, dose_sets: row.dose_sets == null ? "" : String(row.dose_sets), dose_reps: row.dose_reps ?? "",
    source_name: row.source_name ?? "", source_url: row.source_url ?? "",
  } : EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Msg>(null);
  const [mediaMsg, setMediaMsg] = useState<Msg>(null);
  const [subId, setSubId] = useState<number | "">("");
  const [subPain, setSubPain] = useState<Pain | "">("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof ExerciseInput>(k: K, val: ExerciseInput[K]) => setV({ ...v, [k]: val });
  const names = new Map(all.map((e) => [e.id, e.name_tj]));

  const save = () => start(async () => {
    const r = await saveExercise(row?.id ?? null, v);
    if (!r.ok) { setErrors(r.fields ?? {}); setMsg({ ok: false, text: r.error }); return; }
    setErrors({});
    setMsg({ ok: true, text: r.message ?? "" });
    if (!row && r.data?.id) router.replace(`/admin/exercises/${r.data.id}`);
    router.refresh();
  });

  /** Майдон дарҳол холӣ мешавад, вагарна ҳамон файлро дубора интихоб кардан мумкин нест */
  const pick = (input: HTMLInputElement, kind: "image" | "video") => {
    const file = input.files?.[0];
    input.value = "";
    if (file) start(() => upload(file, kind));
  };

  async function upload(file: File, kind: "image" | "video") {
    if (!row) return;
    setMediaMsg(null);
    if (kind === "video" && file.size > 50 * 1024 * 1024) { setMediaMsg({ ok: false, text: "Видео бояд то 50 МБ бошад" }); return; }
    if (kind === "image" && !file.type.startsWith("image/")) { setMediaMsg({ ok: false, text: "Файли акс интихоб кунед" }); return; }
    if (kind === "video" && !["video/mp4", "video/webm"].includes(file.type)) { setMediaMsg({ ok: false, text: "Видео бояд MP4 ё WebM бошад" }); return; }
    const sb = await createClient().catch(() => null);
    const body = kind === "image" ? await compressImage(file).catch(() => null) : file;
    if (!sb || !body) { setMediaMsg({ ok: false, text: "Бор кардан нашуд" }); return; }
    const ext = kind === "image" ? (body.type === "image/jpeg" ? "jpg" : "webp") : file.type === "video/webm" ? "webm" : "mp4";
    const path = `${row.slug}/${kind}-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from("exercise-media").upload(path, body, { contentType: kind === "image" ? body.type : file.type });
    if (error) { setMediaMsg({ ok: false, text: "Бор кардан нашуд" }); return; }
    const url = sb.storage.from("exercise-media").getPublicUrl(path).data.publicUrl;
    const r = kind === "image" ? await setExerciseImage(row.id, url) : await setExerciseVideo(row.id, url);
    setMediaMsg(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
    if (kind === "video") set("video_url", url);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {row && (
        <Card className="space-y-3">
          <h2 className="sec-title">Акс ва видео</h2>
          {!row.image_url && !row.video_url && <p className="text-sm text-fg-muted">Видео ва акс ҳоло нест: мизоҷ одамчаи ҷунбандаро мебинад.</p>}
          {row.image_url && (
            <div className="space-y-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={row.image_url} alt="" className="max-h-56 rounded-xl" />
              <Button variant="secondary" className="w-auto px-4" onClick={() => start(async () => { await setExerciseImage(row.id, null); router.refresh(); })}>Нест кардани акс</Button>
            </div>
          )}
          {row.video_url && (
            <div className="space-y-2">
              <video src={row.video_url} controls preload="metadata" className="max-h-56 w-full rounded-xl bg-black" />
              <Button variant="secondary" className="w-auto px-4" onClick={() => start(async () => { await setExerciseVideo(row.id, null); set("video_url", ""); router.refresh(); })}>Нест кардани видео</Button>
            </div>
          )}
          <Field label="Бор кардани акс (худкор фишурда мешавад)" htmlFor="ex-img-file">
            <input id="ex-img-file" type="file" accept="image/*" className={FILE}
              onChange={(e) => pick(e.target, "image")} />
          </Field>
          <Field label="Бор кардани видео (MP4 ё WebM, то 50 МБ)" htmlFor="ex-vid-file">
            <input id="ex-vid-file" type="file" accept="video/mp4,video/webm" className={FILE}
              onChange={(e) => pick(e.target, "video")} />
          </Field>
          {pending && <p className="text-sm text-fg-muted">Бор шуда истодааст…</p>}
          {mediaMsg && <Alert tone={mediaMsg.ok ? "success" : "error"}>{mediaMsg.text}</Alert>}
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="sec-title">Маълумот</h2>
        <Field label="Номи тоҷикӣ" htmlFor="ex-name" error={errors.name_tj}>
          <Input id="ex-name" value={v.name_tj} onChange={(e) => set("name_tj", e.target.value)} invalid={!!errors.name_tj} />
        </Field>
        <Field label="Номи русӣ ё англисӣ" htmlFor="ex-alt">
          <Input id="ex-alt" value={v.name_alt ?? ""} onChange={(e) => set("name_alt", e.target.value)} />
        </Field>
        <Field label="Slug (номи дохилӣ, лотинӣ)" htmlFor="ex-slug" error={errors.slug} hint="масалан: goblet_squat">
          <Input id="ex-slug" value={v.slug} onChange={(e) => set("slug", e.target.value)} invalid={!!errors.slug} disabled={!!row} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Гурӯҳи мушакҳо" htmlFor="ex-group">
            <Select id="ex-group" value={v.muscle_group} onChange={(e) => set("muscle_group", e.target.value as ExerciseInput["muscle_group"])}>
              {opts(MUSCLE_LABEL).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Асбоб" htmlFor="ex-eq">
            <Select id="ex-eq" value={v.equipment} onChange={(e) => set("equipment", e.target.value as ExerciseInput["equipment"])}>
              {opts(EQUIPMENT_LABEL).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Сатҳ" htmlFor="ex-level">
            <Select id="ex-level" value={v.level} onChange={(e) => set("level", e.target.value as ExerciseInput["level"])}>
              {opts(LEVEL_LABEL).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Навъ" htmlFor="ex-cat">
            <Select id="ex-cat" value={v.category} onChange={(e) => set("category", e.target.value as ExerciseInput["category"])}>
              {opts(CATEGORY_LABEL).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Ҳаракат" htmlFor="ex-pat">
            <Select id="ex-pat" value={v.pattern} onChange={(e) => set("pattern", e.target.value as ExerciseInput["pattern"])}>
              {opts(PATTERN_LABEL).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Калон / хурд" htmlFor="ex-size">
            <Select id="ex-size" value={v.size} onChange={(e) => set("size", e.target.value as "big" | "small")}>
              <option value="big">Калон (+2 кг)</option>
              <option value="small">Хурд (+1 кг)</option>
            </Select>
          </Field>
        </div>
        <Field label="Дар барномаи худкор" htmlFor="ex-plan">
          <Select id="ex-plan" value={v.plan_use} onChange={(e) => set("plan_use", e.target.value as ExerciseInput["plan_use"])}>
            {opts(PLAN_USE).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Чанд давр" htmlFor="ex-sets" error={errors.dose_sets}>
            <Input id="ex-sets" inputMode="numeric" value={String(v.dose_sets ?? "")} onChange={(e) => set("dose_sets", e.target.value)} invalid={!!errors.dose_sets} placeholder="3" />
          </Field>
          <Field label="Такрор ё вақт" htmlFor="ex-reps" error={errors.dose_reps}>
            <Input id="ex-reps" value={v.dose_reps ?? ""} onChange={(e) => set("dose_reps", e.target.value.replace(/-/g, "–"))} invalid={!!errors.dose_reps} placeholder="10–12" />
          </Field>
        </div>
        <p className="text-xs text-fg-subtle">Такрор: 10–12. Вақт: 30 с ё 20 дақиқа. Холӣ монад, қоидаи умумӣ кор мекунад.</p>
        <div className="grid gap-1">
          <Toggle label="Ҳар пой ё ҳар даст алоҳида" checked={v.each_side} onChange={(x) => set("each_side", x)} />
          <Toggle label="Машқи асосӣ (ҳар ҳафта мемонад)" checked={v.is_core_lift} onChange={(x) => set("is_core_lift", x)} />
          <Toggle label="Бо вазн (вазн пайгирӣ мешавад)" checked={v.uses_weight} onChange={(x) => set("uses_weight", x)} />
          <Toggle label="Ҷаҳишдор / HIIT (барномаи сабук манъ)" checked={v.high_impact} onChange={(x) => set("high_impact", x)} />
          <Toggle label="Фаъол (дар барнома истифода мешавад)" checked={v.active} onChange={(x) => set("active", x)} />
        </div>
        <Field label="Ба кадом ҷой бор меорад (ҳангоми дард иваз мешавад)">
          <Choice<Pain> name="Дард" multiple columns={3} value={v.stresses as Pain[]}
            onChange={(p) => set("stresses", v.stresses.includes(p) ? v.stresses.filter((x) => x !== p) : [...v.stresses, p])}
            options={(["knee", "back", "shoulder"] as const).map((p) => ({ value: p, label: PAIN_LABEL[p] }))} />
        </Field>
        <Field label="Техникаи дуруст (2–3 ҷумла)" htmlFor="ex-tech" error={errors.technique}>
          <Textarea id="ex-tech" rows={4} value={v.technique} onChange={(e) => set("technique", e.target.value)} />
        </Field>
        <Field label="Мушакҳо" htmlFor="ex-muscles" error={errors.muscles} hint="Масалан: рон ва сурин; ёрирасон: шикам">
          <Input id="ex-muscles" value={v.muscles ?? ""} onChange={(e) => set("muscles", e.target.value)} />
        </Field>
        <Field label="Хатои маъмул" htmlFor="ex-mistake" error={errors.mistake}>
          <Input id="ex-mistake" value={v.mistake ?? ""} onChange={(e) => set("mistake", e.target.value)} />
        </Field>
        <Field label="Варианти осон" htmlFor="ex-easy" error={errors.easy_variant}>
          <Input id="ex-easy" value={v.easy_variant ?? ""} onChange={(e) => set("easy_variant", e.target.value)} />
        </Field>
        <Field label="Варианти хона" htmlFor="ex-home" error={errors.home_variant}>
          <Input id="ex-home" value={v.home_variant ?? ""} onChange={(e) => set("home_variant", e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="MET" htmlFor="ex-met" error={errors.met}>
            <Input id="ex-met" inputMode="decimal" value={String(v.met ?? "")} onChange={(e) => set("met", e.target.value)} invalid={!!errors.met} placeholder="3,5" />
          </Field>
          <Field label="Рамзи Compendium" htmlFor="ex-metcode" error={errors.met_code}>
            <Input id="ex-metcode" value={v.met_code ?? ""} onChange={(e) => set("met_code", e.target.value)} invalid={!!errors.met_code} placeholder="02054" />
          </Field>
        </div>
        <p className="text-xs text-fg-subtle">MET-ро аз <a href="https://pacompendium.com/adult-compendium/" target="_blank" rel="noreferrer" className="font-semibold text-brand-ink underline">2024 Compendium</a> гиред. Бе MET ва рамз машқ ба мизоҷон нишон дода намешавад.</p>
        <Field label="Манбаи техника (ихтиёрӣ)" htmlFor="ex-src" error={errors.source_name} hint="Масалан: NHS, машқҳои қувва">
          <Input id="ex-src" value={v.source_name ?? ""} onChange={(e) => set("source_name", e.target.value)} />
        </Field>
        <Field label="Пайванди манбаъ" htmlFor="ex-srcurl" error={errors.source_url}>
          <Input id="ex-srcurl" value={v.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} invalid={!!errors.source_url} placeholder="https://" />
        </Field>
        <Field label="Пайванди видео (ихтиёрӣ)" htmlFor="ex-video" error={errors.video_url} hint="Агар видео дар ҷои дигар бошад">
          <Input id="ex-video" value={v.video_url ?? ""} onChange={(e) => set("video_url", e.target.value)} placeholder="https://" />
        </Field>
        {msg && <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
        <Button disabled={pending} onClick={save}>{row ? "Нигоҳ доштан" : "Илова кардан"}</Button>
      </Card>

      {row && (
        <Card className="space-y-3">
          <h2 className="sec-title">Машқҳои ивазкунанда</h2>
          <ul className="space-y-2">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-canvas p-2">
                <span className="text-sm">{names.get(s.substitute_id)} <span className="block text-fg-subtle">{s.pain ? `дарди ${PAIN_LABEL[s.pain].toLowerCase()}` : "умумӣ"}</span></span>
                <button type="button" className="min-h-11 px-3 text-sm font-semibold text-danger-ink"
                  onClick={() => start(async () => { await removeSubstitute(s.id); router.refresh(); })}>Нест</button>
              </li>
            ))}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <Select aria-label="Машқи ивазкунанда" value={subId} onChange={(e) => setSubId(e.target.value ? Number(e.target.value) : "")}>
              <option value="">Машқро интихоб кунед</option>
              {all.filter((e) => e.id !== row.id).map((e) => <option key={e.id} value={e.id}>{e.name_tj}</option>)}
            </Select>
            <Select aria-label="Ҳангоми дарди" value={subPain} onChange={(e) => setSubPain(e.target.value as Pain | "")}>
              <option value="">Умумӣ</option>
              {(["knee", "back", "shoulder"] as const).map((p) => <option key={p} value={p}>Дарди {PAIN_LABEL[p].toLowerCase()}</option>)}
            </Select>
          </div>
          <Button variant="secondary" disabled={!subId || pending} onClick={() => start(async () => {
            const r = await addSubstitute(row.id, Number(subId), subPain || null);
            setMsg(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
            setSubId("");
            router.refresh();
          })}>Илова кардани ивазкунанда</Button>
        </Card>
      )}

      {row && (
        <Card className="space-y-2">
          {!confirmDelete ? (
            <Button variant="ghost" className="!text-danger-ink" onClick={() => setConfirmDelete(true)}>Нест кардани машқ</Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="danger" className="w-auto flex-1" disabled={pending} onClick={() => start(async () => {
                const r = await deleteExercise(row.id);
                if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
                router.push("/admin/exercises");
                router.refresh();
              })}>Ҳа, нест кунед</Button>
              <Button variant="secondary" className="w-auto flex-1" onClick={() => setConfirmDelete(false)}>Бекор</Button>
            </div>
          )}
          <p className="text-xs text-fg-subtle">Агар мизоҷон ин машқро иҷро карда бошанд, машқ танҳо пинҳон мешавад.</p>
        </Card>
      )}
    </div>
  );
}
