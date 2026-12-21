"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { commentFood, removeClient, respondRequest, trainerLogWeight, trainerSetPlan } from "@/app/actions/trainer";

export function RespondButtons({ linkId }: { linkId: number }) {
  const a = useAction();
  return (
    <div className="flex shrink-0 gap-2">
      <Button className="btn-sm w-auto" loading={a.pending} onClick={() => a.run(() => respondRequest(linkId, true))}>Қабул</Button>
      <Button className="btn-sm w-auto" variant="secondary" disabled={a.pending} onClick={() => a.run(() => respondRequest(linkId, false))}>Рад</Button>
      {a.msg && !a.msg.ok && <span role="alert" className="text-xs text-danger-ink">{a.msg.text}</span>}
    </div>
  );
}

export function TrainerWeightForm({ clientId }: { clientId: string }) {
  const a = useAction();
  const [kg, setKg] = useState("");
  return (
    <form noValidate className="space-y-2" onSubmit={(e) => { e.preventDefault(); a.run(() => trainerLogWeight(clientId, { kg }), () => setKg("")); }}>
      <Field label="Вазни имрӯза (кг)" htmlFor="tkg" error={a.errors.kg} hint="Агар шумо низ нависед, вазни шумо асосӣ ҳисоб мешавад">
        <div className="flex gap-2">
          <Input id="tkg" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="84,5" invalid={!!a.errors.kg} />
          <Button type="submit" loading={a.pending} className="w-auto shrink-0 px-5">Нигоҳ доштан</Button>
        </div>
      </Field>
      <Msg m={a.msg} />
    </form>
  );
}

export function PlanForm({ clientId, pct, level, autoPct }: { clientId: string; pct: number | null; level: string; autoPct: number }) {
  const a = useAction();
  const [p, setP] = useState(pct == null ? "auto" : String(pct));
  const [lv, setLv] = useState(level);
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => trainerSetPlan(clientId, { pct: p, level: lv as "beginner" })); }}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Мақсади ҳафтаина" htmlFor="pct" error={a.errors.pct} hint={`Худкор аз рӯи BMI: ${autoPct}%`}>
          <Select id="pct" value={p} onChange={(e) => setP(e.target.value)}>
            <option value="auto">Худкор</option>
            {[0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5].map((v) => <option key={v} value={String(v)}>{String(v).replace(".", ",")}%</option>)}
          </Select>
        </Field>
        <Field label="Сатҳи тренировка" htmlFor="lvl" error={a.errors.level}>
          <Select id="lvl" value={lv} onChange={(e) => setLv(e.target.value)}>
            <option value="beginner">Навомӯз</option>
            <option value="intermediate">Миёна</option>
            <option value="advanced">Пешрафта</option>
          </Select>
        </Field>
      </div>
      <p className="text-xs text-fg-subtle">Норми калория ҳамеша дар доираи бехатар мемонад: камбуд 300–1000 ккал, на камтар аз 1500 ккал дар рӯз.</p>
      <Button type="submit" loading={a.pending}>Нигоҳ доштан</Button>
      <Msg m={a.msg} />
    </form>
  );
}

export function CommentForm({ logId, initial }: { logId: number; initial: string | null }) {
  const a = useAction();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(initial ?? "");
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="tap text-xs font-semibold text-brand-ink underline">
        {initial ? "шарҳро иваз кардан" : "💬 шарҳ навиштан"}
      </button>
    );
  }
  return (
    <form noValidate className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); a.run(() => commentFood(logId, { text }), () => setOpen(false)); }}>
      <div className="flex flex-wrap gap-1.5">
        {["Офарин! 👍", "Нон зиёд аст", "Сабзавот илова кунед", "Порсия калон аст"].map((q) => (
          <button key={q} type="button" onClick={() => setText(q)} className="min-h-9 rounded-full bg-muted px-3 text-xs font-semibold hover:bg-brand-soft">{q}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <Input aria-label="Шарҳ" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Шарҳ барои мизоҷ" />
        <Button type="submit" loading={a.pending} className="w-auto shrink-0 px-4">OK</Button>
      </div>
      <Msg m={a.msg} />
    </form>
  );
}

export function RemoveClientButton({ clientId, name }: { clientId: string; name: string }) {
  const a = useAction();
  const router = useRouter();
  return (
    <div className="space-y-2">
      <Button variant="danger" loading={a.pending}
        onClick={() => { if (confirm(`${name}-ро аз рӯйхат хориҷ кунем? Маълумоти ӯ нест намешавад, аммо шумо дигар онро намебинед.`)) a.run(() => removeClient(clientId), () => router.push("/trainer")); }}>
        Аз рӯйхат хориҷ кардан
      </Button>
      <Msg m={a.msg} />
    </div>
  );
}
