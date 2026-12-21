"use client";

import { useState, useTransition } from "react";
import { Alert, Button, Field, PhoneInput } from "@/components/ui";
import { adminResetPassword, adminSetTrainerApproval } from "@/app/actions/admin";

export function ResetPasswordForm() {
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string; pw?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-3">
      <Field label="Рақами телефони корбар" htmlFor="rp-phone">
        <PhoneInput id="rp-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <Button disabled={pending} onClick={() => startTransition(async () => {
        const r = await adminResetPassword(phone);
        setResult(r.ok ? { ok: true, text: r.message ?? "", pw: r.data?.password } : { ok: false, text: r.error });
      })}>Пароли нав додан</Button>
      {result && (result.ok ? (
        <Alert tone="success" title={result.text}>
          <p className="text-2xl font-extrabold tracking-wider">{result.pw}</p>
          <p>Ин паролро ба корбар гӯед. Ӯ метавонад онро дар профил иваз кунад.</p>
        </Alert>
      ) : <Alert tone="error">{result.text}</Alert>)}
    </div>
  );
}

export function TrainerApproval({ id }: { id: string }) {
  const [done, setDone] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (done) return <p className="text-sm font-semibold text-green-700">{done}</p>;
  const act = (approve: boolean) => startTransition(async () => {
    const r = await adminSetTrainerApproval(id, approve);
    setDone(r.ok ? r.message ?? "" : r.error);
  });
  return (
    <div className="flex gap-2">
      <Button disabled={pending} onClick={() => act(true)}>Тасдиқ</Button>
      <Button disabled={pending} variant="secondary" onClick={() => act(false)}>Рад</Button>
    </div>
  );
}
