"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Select } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { IconChat, IconSend } from "@/components/icons";
import { dec } from "@/lib/format";
import { ODD_JUMP_KG } from "@/lib/progress";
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

export function TrainerWeightForm({ clientId, now }: { clientId: string; now: number }) {
  const a = useAction();
  const [kg, setKg] = useState("");
  const save = () => {
    const n = Number(kg.trim().replace(",", "."));
    if (n >= 30 && n <= 300 && Math.abs(n - now) >= ODD_JUMP_KG && !confirm(`Вазни охирин ${dec(now)} кг буд. ${dec(n)} кг дуруст аст?`)) return;
    a.run(() => trainerLogWeight(clientId, { kg }), () => setKg(""));
  };
  return (
    <form noValidate className="space-y-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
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

export type PaceChoice = { value: string; weeklyKg: number; kcal: number };

export function PlanForm({ clientId, pace, choices, level, floor, keeping }: { clientId: string; pace: string; choices: PaceChoice[]; level: string; floor: number; keeping: boolean }) {
  const a = useAction();
  const [p, setP] = useState(pace);
  const [lv, setLv] = useState(level);
  return (
    <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); a.run(() => trainerSetPlan(clientId, { pct: p, level: lv as "beginner" })); }}>
      {keeping ? <p className="text-sm text-fg-muted">Мизоҷ вазнро нигоҳ медорад, бинобар ин суръати камшавӣ ҳоло лозим нест.</p> : (
        <Field label="Суръати камшавӣ" htmlFor="pct" error={a.errors.pct} hint={`Муқаррарӣ: камбуд 500 ккал. Дигар суръатҳо дар доираи 300–750 ккал. Норм ҳеҷ гоҳ аз ${floor} ккал кам намешавад.`}>
          <Select id="pct" value={p} onChange={(e) => setP(e.target.value)}>
            {choices.map((c) => <option key={c.value} value={c.value}>{c.value === "auto" ? `Муқаррарӣ, ${c.kcal} ккал` : `≈ ${dec(c.weeklyKg, 2)} кг/ҳафта, ${c.kcal} ккал`}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Сатҳи тренировка" htmlFor="lvl" error={a.errors.level}>
        <Select id="lvl" value={lv} onChange={(e) => setLv(e.target.value)}>
          <option value="beginner">Навомӯз</option>
          <option value="intermediate">Миёна</option>
          <option value="advanced">Пешрафта</option>
        </Select>
      </Field>
      <Button type="submit" variant="secondary" loading={a.pending}>Нигоҳ доштан</Button>
      <Msg m={a.msg} />
    </form>
  );
}

/** Ҷавобҳои тайёр: рӯҳбаландӣ ё як қадами оянда, на танбеҳ */
const QUICK = ["Офарин!", "Сабзавот илова кунед", "Сафеда илова кунед", "Хӯроки навбатӣ аз рӯи меню"];

export function CommentForm({ logId, initial }: { logId: number; initial: string | null }) {
  const a = useAction();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(initial ?? "");
  if (!open) {
    return (
      <>
        <button type="button" onClick={() => { a.setMsg(null); setOpen(true); }} className="tap inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">
          <IconChat size={16} /> {initial ? "Шарҳро иваз кардан" : "Шарҳ навиштан"}
        </button>
        {/* шарҳ баъди навшавии саҳифа мебарояд: дар интернети суст бе ин паём намефаҳмед, ки рафт ё не */}
        <Msg m={a.msg} />
      </>
    );
  }
  return (
    <form noValidate className="mt-2 space-y-2" onSubmit={(e) => { e.preventDefault(); a.run(() => commentFood(logId, { text }), () => setOpen(false)); }}>
      <div className="flex flex-wrap gap-1.5">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => setText(q)} className="min-h-11 rounded-xl bg-muted px-3 text-sm font-semibold hover:bg-brand-soft">{q}</button>
        ))}
      </div>
      <div className="flex gap-2">
        <Input aria-label="Шарҳ" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Шарҳ барои мизоҷ" />
        <Button type="submit" loading={a.pending} className="w-auto shrink-0 px-4" aria-label="Шарҳро фиристодан">{!a.pending && <IconSend size={20} />}</Button>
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
      <Button variant="secondary" className="btn-sm w-auto !text-danger-ink" loading={a.pending}
        onClick={() => { if (confirm(`${name}-ро аз рӯйхат хориҷ кунем? Маълумоти ӯ нест намешавад, аммо шумо дигар онро намебинед.`)) a.run(() => removeClient(clientId), () => router.push("/trainer")); }}>
        Аз рӯйхат хориҷ кардан
      </Button>
      <Msg m={a.msg} />
    </div>
  );
}
