"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Field, PhoneInput } from "@/components/ui";
import { adminResetPassword, adminSetTrainerApproval } from "@/app/actions/admin";

export function ResetPasswordForm() {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string; pw?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      startTransition(async () => {
        const r = await adminResetPassword(phone);
        setResult(r.ok ? { ok: true, text: r.message ?? "", pw: r.data?.password } : { ok: false, text: r.error });
      });
    }}>
      <Field label="Рақами телефони корбар" htmlFor="rp-phone">
        <PhoneInput id="rp-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Button type="submit" loading={pending}>Пароли нав додан</Button>
      {result && (result.ok ? (
        <Alert tone="success" title={result.text}>
          <p className="py-1 text-2xl font-bold tracking-wider" translate="no">{result.pw}</p>
          <p>Ин паролро ба корбар гӯед. Ӯ метавонад онро дар профил иваз кунад.</p>
        </Alert>
      ) : <Alert tone="error">{result.text}</Alert>)}
    </form>
  );
}

export function TrainerApproval({ id }: { id: string }) {
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (done) return <p className="text-sm font-semibold text-brand-ink">{done}</p>;
  const act = (approve: boolean) => startTransition(async () => {
    const r = await adminSetTrainerApproval(id, approve);
    setDone(r.ok ? r.message ?? "" : r.error);
  });
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button loading={pending} onClick={() => act(true)}>Тасдиқ</Button>
      <Button disabled={pending} variant="secondary" onClick={() => act(false)}>Рад</Button>
    </div>
  );
}
