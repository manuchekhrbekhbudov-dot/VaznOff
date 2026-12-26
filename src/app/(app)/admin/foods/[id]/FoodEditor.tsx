"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { saveDish, saveProduct, setFoodImage } from "@/app/actions/foods-admin";
import { Alert, Button, Field, Input, Select, Textarea, buttonClass } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { polaroid } from "@/components/fx";
import { IconCamera } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { compressImage } from "@/lib/compress-image";
import { FOOD_CATEGORY, kcalMismatch, type DishInput, type FoodCategory, type ProductInput } from "@/lib/food-form";

function Check({ label, hint, checked, onChange }: { label: string; hint?: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-start gap-3 py-1.5">
      <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span><span className="font-semibold">{label}</span>{hint && <span className="block text-sm text-fg-muted">{hint}</span>}</span>
    </label>
  );
}

/** Акси воқеӣ: дар телефон фишурда шуда, ба захира меравад */
function useFoodPhoto(id: number, slug: string, onSaved?: (photo: Blob) => void) {
  const a = useAction();
  const upload = (file: File) => a.run(async () => {
    if (!file.type.startsWith("image/")) return { ok: false, error: "Файли акс интихоб кунед" };
    const media = await createClient().then((sb) => sb.storage.from("exercise-media"), () => null);
    if (!media) return { ok: false, error: "Бор кардан нашуд. Интернетро санҷед." };
    try {
      const body = await compressImage(file, 900);
      const path = `foods/${slug}-${Date.now()}.${body.type === "image/jpeg" ? "jpg" : "webp"}`;
      const { error } = await media.upload(path, body, { contentType: body.type });
      if (error) return { ok: false, error: "Бор кардан нашуд. Интернетро санҷед." };
      const r = await setFoodImage(id, media.getPublicUrl(path).data.publicUrl);
      if (r.ok) onSaved?.(body);
      return r;
    } catch {
      return { ok: false, error: "Ин аксро хондан нашуд. Акси дигарро интихоб кунед." };
    }
  });
  return { a, upload };
}

/** Акс аз худи рӯйхат, бе кушодани саҳифаи хӯрок */
export function QuickPhoto({ id, slug, name }: { id: number; slug: string; name: string }) {
  const button = useRef<HTMLLabelElement>(null);
  const { a, upload } = useFoodPhoto(id, slug, (photo) => { if (button.current) polaroid(button.current, URL.createObjectURL(photo), name, "np-h"); });
  return (
    <>
      <label ref={button} className={`grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full bg-brand-strong text-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${a.pending ? "pointer-events-none" : ""}`}>
        {a.pending ? <span className="spinner" aria-hidden="true" /> : <IconCamera size={24} />}
        <input type="file" accept="image/*" className="sr-only" disabled={a.pending} aria-label={`Акс барои ${name}`}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
      </label>
      {a.msg && !a.msg.ok && <p role="alert" className="w-full pb-2 text-sm font-medium text-danger-ink">{a.msg.text}</p>}
    </>
  );
}

/** Қоидаи аксҳо, то ҳама як хел бошанд */
export function PhotoRules() {
  return (
    <div>
      <p className="font-semibold">Ҳамаи аксҳо як хел бошанд:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-fg-muted">
        <li>аз боло, табақ дар миёна;</li>
        <li>нури рӯз аз тарафи чап, бе флеш;</li>
        <li>табақи сафед, мизи равшан;</li>
        <li>бе даст, бе навиштаҷот.</li>
      </ul>
    </div>
  );
}

export function PhotoForm({ id, slug, has }: { id: number; slug: string; has: boolean }) {
  const { a, upload } = useFoodPhoto(id, slug);
  return (
    <div className="space-y-3">
      <PhotoRules />
      <label className={buttonClass(has ? "secondary" : "primary", `cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${a.pending ? "pointer-events-none opacity-60" : ""}`)}>
        <IconCamera size={20} /> <span>{a.pending ? "Бор шуда истодааст…" : has ? "Акси дигар" : "Акс бор кардан"}</span>
        <input type="file" accept="image/*" className="sr-only" disabled={a.pending}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) upload(f); }} />
      </label>
      {has && <Button variant="ghost" disabled={a.pending} onClick={() => a.run(() => setFoodImage(id, null))}>Аксро нест кардан</Button>}
      <Msg m={a.msg} />
    </div>
  );
}

export function DishForm({ id, initial }: { id: number; initial: { [K in keyof DishInput]: K extends "on_menu" | "active" ? boolean : string } }) {
  const a = useAction();
  const [v, setV] = useState(initial);
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV({ ...v, [k]: x });
  return (
    <form className="card space-y-4 p-4" noValidate onSubmit={(e) => { e.preventDefault(); a.run(() => saveDish(id, v)); }}>
      <h2 className="sec-title">Маълумот</h2>
      <Field label="Номи тоҷикӣ" htmlFor="fd-name" error={a.errors.name_tj}><Input id="fd-name" value={v.name_tj} onChange={(e) => set("name_tj", e.target.value)} invalid={!!a.errors.name_tj} /></Field>
      <Field label="Номи англисӣ / русӣ" htmlFor="fd-alt" error={a.errors.name_alt} hint="Масалан: Lentil soup / Суп из чечевицы"><Input id="fd-alt" value={v.name_alt} onChange={(e) => set("name_alt", e.target.value)} /></Field>
      <Field label="Вақти пухтан, дақиқа" htmlFor="fd-min" error={a.errors.cook_minutes}><Input id="fd-min" inputMode="numeric" className="max-w-32" value={v.cook_minutes} onChange={(e) => set("cook_minutes", e.target.value)} invalid={!!a.errors.cook_minutes} /></Field>
      <Field label="Қадамҳои пухтан: ҳар қадам дар сатри нав" htmlFor="fd-steps" error={a.errors.steps}><Textarea id="fd-steps" rows={6} value={v.steps} onChange={(e) => set("steps", e.target.value)} translate="no" /></Field>
      <div>
        <Check label="Дар меню" hint="Ба менюи худкори мизоҷон дохил мешавад" checked={v.on_menu} onChange={(x) => set("on_menu", x)} />
        <Check label="Намоён" hint="Агар хомӯш кунед, хӯрок аз ҳама ҷо пинҳон мешавад" checked={v.active} onChange={(x) => set("active", x)} />
      </div>
      <Msg m={a.msg} />
      <Button type="submit" loading={a.pending}>Нигоҳ доштан</Button>
    </form>
  );
}

type ProductState = { [K in keyof ProductInput]: K extends "active" | "fried" ? boolean : K extends "category" ? FoodCategory : string };
const toNum = (s: string) => (s.trim() === "" || Number.isNaN(Number(s.replace(",", "."))) ? null : Number(s.replace(",", ".")));

export function ProductForm({ id, initial, used = 0 }: { id: number | null; initial: ProductState; used?: number }) {
  const router = useRouter();
  const a = useAction();
  const [v, setV] = useState(initial);
  const set = <K extends keyof ProductState>(k: K, x: ProductState[K]) => setV({ ...v, [k]: x });
  const sum = kcalMismatch(toNum(v.kcal_100), toNum(v.protein_100), toNum(v.fat_100), toNum(v.carb_100));
  const field = (k: "kcal_100" | "protein_100" | "fat_100" | "carb_100", label: string) => (
    <Field label={label} htmlFor={`fd-${k}`} error={a.errors[k]}><Input id={`fd-${k}`} inputMode="decimal" value={v[k]} onChange={(e) => set(k, e.target.value)} invalid={!!a.errors[k]} /></Field>
  );
  return (
    <form className="card space-y-4 p-4" noValidate onSubmit={(e) => {
      e.preventDefault();
      a.run(async () => {
        const r = await saveProduct(id, v);
        if (r.ok && !id && r.data?.id) router.replace(`/admin/foods/${r.data.id}`);
        return r;
      });
    }}>
      <Field label="Номи тоҷикӣ" htmlFor="fd-name" error={a.errors.name_tj}><Input id="fd-name" value={v.name_tj} onChange={(e) => set("name_tj", e.target.value)} invalid={!!a.errors.name_tj} /></Field>
      <Field label="Номи англисӣ / русӣ" htmlFor="fd-alt" error={a.errors.name_alt} hint="Масалан: Apple / Яблоко"><Input id="fd-alt" value={v.name_alt} onChange={(e) => set("name_alt", e.target.value)} /></Field>
      <Field label="Гурӯҳ" htmlFor="fd-cat">
        <Select id="fd-cat" value={v.category} onChange={(e) => set("category", e.target.value as FoodCategory)}>
          {Object.entries(FOOD_CATEGORY).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </Select>
      </Field>
      <fieldset className="space-y-3">
        <legend className="sec-title pb-1">Дар 100 грамм</legend>
        <div className="grid grid-cols-2 gap-3">
          {field("kcal_100", "Калория, ккал")}{field("protein_100", "Сафеда, г")}{field("fat_100", "Чарб, г")}{field("carb_100", "Карбогидрат, г")}
        </div>
        {sum != null && <Alert tone="warn">Аз рӯи сафеда, чарб ва карбогидрат ≈ {sum} ккал мебарояд. Рақамҳоро санҷед.</Alert>}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Порсия, г" htmlFor="fd-g" error={a.errors.portion_g}><Input id="fd-g" inputMode="decimal" value={v.portion_g} onChange={(e) => set("portion_g", e.target.value)} invalid={!!a.errors.portion_g} /></Field>
        <Field label="Ченак" htmlFor="fd-label" error={a.errors.portion_label} hint="Масалан: 1 дона"><Input id="fd-label" value={v.portion_label} onChange={(e) => set("portion_label", e.target.value)} /></Field>
      </div>
      <fieldset className="space-y-3">
        <legend className="sec-title pb-1">Манбаъ</legend>
        <p className="text-sm text-fg-muted">Рақамҳоро аз <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener noreferrer" className="link">USDA FoodData Central</a> гиред. Бе манбаъ хӯрок ба мизоҷон нишон дода намешавад.</p>
        <Field label="Номи манбаъ" htmlFor="fd-src" error={a.errors.source}><Input id="fd-src" value={v.source} onChange={(e) => set("source", e.target.value)} placeholder="USDA FDC (SR Legacy)" /></Field>
        <Field label="Пайванд" htmlFor="fd-url" error={a.errors.source_url}><Input id="fd-url" inputMode="url" value={v.source_url} onChange={(e) => set("source_url", e.target.value)} invalid={!!a.errors.source_url} placeholder="https://fdc.nal.usda.gov/…" /></Field>
      </fieldset>
      <div>
        <Check label="Дар равғани зиёд бирён" checked={v.fried} onChange={(x) => set("fried", x)} />
        <Check label="Намоён" hint={used ? `Дар ${used} таом истифода мешавад` : undefined} checked={v.active} onChange={(x) => set("active", x)} />
      </div>
      <Msg m={a.msg} />
      <Button type="submit" loading={a.pending}>{id ? "Нигоҳ доштан" : "Илова кардан"}</Button>
    </form>
  );
}
