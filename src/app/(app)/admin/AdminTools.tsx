"use client";

import { useState } from "react";
import { Alert, Button, Field, PhoneInput } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { adminResetPassword, adminSetTrainerApproval, moveRemindersHere } from "@/app/actions/admin";

export function ResetPasswordForm() {
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const { pending, msg, run } = useAction();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      run(async () => {
        const r = await adminResetPassword(phone);
        if (r.ok) setPw(r.data?.password ?? "");
        return r;
      });
    }}>
      <Field label="Рақами телефони корбар" htmlFor="rp-phone">
        <PhoneInput id="rp-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Button type="submit" loading={pending}>Пароли нав додан</Button>
      {msg?.ok ? (
        <Alert tone="success" title={msg.text}>
          <p className="py-1 text-2xl font-bold tracking-wider" translate="no">{pw}</p>
          <p>Ин паролро ба корбар гӯед. Ӯ метавонад онро дар профил иваз кунад.</p>
        </Alert>
      ) : <Msg m={msg} />}
    </form>
  );
}

export function TrainerApproval({ id }: { id: string }) {
  const { pending, msg, run } = useAction();
  if (msg?.ok) return <p className="text-sm font-semibold text-brand-ink">{msg.text}</p>;
  const act = (approve: boolean) => run(() => adminSetTrainerApproval(id, approve));
  return (
    <div className="grid grid-cols-2 gap-2">
      {msg && <div className="col-span-2"><Msg m={msg} /></div>}
      <Button loading={pending} onClick={() => act(true)}>Тасдиқ</Button>
      <Button disabled={pending} variant="secondary" onClick={() => act(false)}>Рад</Button>
    </div>
  );
}

/** Домен ё сервер иваз шуд, вале база ҳанӯз ба суроғаи кӯҳна занг мезанад */
export function MoveReminders({ from, to }: { from: string | null; to: string }) {
  const { pending, msg, run } = useAction();
  if (msg?.ok) return <Msg m={msg} />;
  if (from === to) return null;
  return (
    <section aria-labelledby="move-h" className="card space-y-3 p-4">
      <h2 id="move-h" className="sec-title">Ёдраскуниҳо аз суроғаи дигар мераванд</h2>
      <dl className="space-y-1">
        <div className="flex flex-wrap gap-x-2"><dt className="text-fg-muted">Ҳоло:</dt><dd className="min-w-0 font-semibold break-all" translate="no">{from ?? "—"}</dd></div>
        <div className="flex flex-wrap gap-x-2"><dt className="text-fg-muted">Ин сайт:</dt><dd className="min-w-0 font-semibold break-all" translate="no">{to}</dd></div>
      </dl>
      <p className="text-sm text-fg-muted">Агар ин суроғаи асосии сайт бошад, ёдраскуниҳо ва ботро ба ин ҷо гузаронед.</p>
      <Msg m={msg} />
      <Button loading={pending} onClick={() => run(moveRemindersHere)}>Ба ин суроға гузаронидан</Button>
    </section>
  );
}
