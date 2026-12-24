"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Choice, Field, Input, Textarea } from "@/components/ui";
import { IconCheck, IconPlus } from "@/components/icons";
import { createGroup, removeMember, setGroupArchived, updateGroup } from "@/app/actions/groups";

/** Формаи «Гурӯҳи нав» ва таҳрири гурӯҳ */
export function GroupForm({ group }: { group?: { id: number; name: string; description: string | null; women_only?: boolean } }) {
  const router = useRouter();
  const [open, setOpen] = useState(!!group);
  const [name, setName] = useState(group?.name ?? "");
  const [description, setDescription] = useState(group?.description ?? "");
  const [women, setWomen] = useState(group?.women_only ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  if (!open) {
    return <Button variant="secondary" onClick={() => setOpen(true)}><IconPlus size={20} /> Гурӯҳи нав кушодан</Button>;
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const input = { name, description, women_only: women };
      const r = group ? await updateGroup(group.id, input) : await createGroup(input);
      setErrors(r.ok ? {} : r.fields ?? {});
      setMsg(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
      if (r.ok && !group && r.data?.id) {
        router.push(`/trainer/groups/${r.data.id}`);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3" noValidate>
      <Field label="Номи гурӯҳ" htmlFor="g-name" error={errors.name} hint="Масалан: «Гурӯҳи субҳ, 3 рӯз»">
        <Input id="g-name" value={name} maxLength={60} invalid={!!errors.name}
          onChange={(e) => setName(e.target.value)} placeholder="Номи гурӯҳ" />
      </Field>
      <Field label="Барои кӣ?" hint={women ? "Ба ин гурӯҳ танҳо занон ҳамроҳ шуда метавонанд" : undefined}>
        <Choice name="Барои кӣ?" value={women ? "women" : "all"} onChange={(v) => setWomen(v === "women")}
          options={[{ value: "all", label: "Барои ҳама" }, { value: "women", label: "Танҳо занон" }]} />
      </Field>
      <Field label="Тавсиф (ихтиёрӣ)" htmlFor="g-desc" error={errors.description}>
        <Textarea id="g-desc" value={description} maxLength={300}
          onChange={(e) => setDescription(e.target.value)} placeholder="Барои кӣ, кай машқ мекунед…" />
      </Field>
      {msg && <Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" loading={pending} className="w-auto flex-1">{group ? "Нигоҳ доштан" : "Кушодан"}</Button>
        {!group && <Button type="button" variant="secondary" className="w-auto" onClick={() => setOpen(false)}>Бекор</Button>}
      </div>
    </form>
  );
}

/** Нусхабардории рамз ё пайванд */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" variant="secondary" className="btn-sm w-auto" aria-live="polite" onClick={async () => {
      try {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 2000);
      } catch { /* браузер иҷозат надод */ }
    }}>{done ? <><IconCheck size={18} /> Нусха шуд</> : label}</Button>
  );
}

export function ArchiveButton({ id, archived }: { id: number; archived: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button variant="secondary" loading={pending} onClick={() => {
        if (!archived && !confirm("Гурӯҳро ба бойгонӣ гузорем? Мизоҷони нав ҳамроҳ шуда наметавонанд, аъзо мемонанд.")) return;
        start(async () => {
          const r = await setGroupArchived(id, !archived);
          setErr(r.ok ? null : r.error);
          router.refresh();
        });
      }}>{archived ? "Гурӯҳро боз фаъол кардан" : "Ба бойгонӣ гузоштан"}</Button>
      {err && <Alert tone="error">{err}</Alert>}
    </div>
  );
}

export function RemoveMemberButton({ groupId, clientId, name }: { groupId: number; clientId: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} aria-label={`${name}-ро аз гурӯҳ хориҷ кардан`}
      onClick={() => {
        if (!confirm(`${name}-ро аз гурӯҳ хориҷ кунем? Ӯ мизоҷи шумо мемонад.`)) return;
        start(async () => { await removeMember(groupId, clientId); router.refresh(); });
      }}
      className="-mr-2 min-h-11 shrink-0 rounded-xl px-2 text-sm font-semibold text-danger-ink hover:bg-danger-soft disabled:opacity-50">
      {pending ? "…" : "Хориҷ"}
    </button>
  );
}
