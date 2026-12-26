"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import { joinGroup, leaveGroup, setRatingVisibility } from "@/app/actions/groups";
import { ask } from "@/lib/net";

export function JoinForm({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form className="space-y-4" noValidate onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await ask(() => joinGroup(code, show));
        setError(r.ok ? null : r.error);
      });
    }}>
      <Field label="Рамзи гурӯҳ" htmlFor="code" error={error ?? undefined} hint="6 аломат, тренер ба шумо медиҳад. Масалан: 3FA9C1">
        <Input id="code" value={code} maxLength={6} autoComplete="off" autoCapitalize="characters" inputMode="text"
          invalid={!!error} placeholder="______"
          className="text-center font-mono text-2xl font-extrabold uppercase tracking-[0.4em]"
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, ""))} />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-muted p-3">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[var(--brand)]" />
        <span className="text-sm">
          <span className="block font-semibold">Номи маро дар рейтинги гурӯҳ нишон деҳ</span>
          <span className="text-fg-muted">Аъзои дигар танҳо ном ва шумораи тренировкаҳоро мебинанд. Вазн ва телефон пинҳон мемонанд. Баъд иваз кардан мумкин аст.</span>
        </span>
      </label>
      <Button type="submit" loading={pending}>Ҳамроҳ шудан</Button>
    </form>
  );
}

export function RatingToggle({ initial }: { initial: boolean }) {
  const [show, setShow] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-2">
      <label className="card flex cursor-pointer items-start gap-3 p-4">
        <input type="checkbox" checked={show} disabled={pending} className="mt-1 h-5 w-5 shrink-0 accent-[var(--brand)]"
          onChange={(e) => {
            const v = e.target.checked;
            setShow(v);
            start(async () => {
              const r = await ask(() => setRatingVisibility(v));
              setMsg(r.ok ? r.message ?? null : r.error);
              if (!r.ok) setShow(!v);
            });
          }} />
        <span className="text-sm">
          <span className="block font-semibold">Номи маро дар рейтинг нишон деҳ</span>
          <span className="text-fg-muted">Агар хомӯш бошад, дигарон шуморо дар рейтинг намебинанд. Тренер ҳамеша мебинад.</span>
        </span>
      </label>
      {msg && <p role="status" className="text-sm font-semibold text-fg-muted">{msg}</p>}
    </div>
  );
}

export function LeaveButton() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      {error && <Alert tone="error">{error}</Alert>}
      <Button variant="secondary" loading={pending} onClick={() => {
        if (!confirm("Аз гурӯҳ бароем? Тренери шумо мемонад.")) return;
        start(async () => { const r = await ask(leaveGroup); setError(r.ok ? null : r.error); });
      }}>Аз гурӯҳ баромадан</Button>
    </div>
  );
}
