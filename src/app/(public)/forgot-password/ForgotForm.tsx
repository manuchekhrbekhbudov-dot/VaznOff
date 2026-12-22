"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, buttonClass, Card, Field, Input, PhoneInput } from "@/components/ui";
import { requestPasswordReset, resetPasswordWithCode } from "@/app/actions/account";
import { PasswordInput } from "@/components/PasswordInput";

export function ForgotForm({ adminUrl }: { adminUrl: string }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const request = () => startTransition(async () => {
    setError(null);
    const r = await requestPasswordReset(phone);
    if (r.ok) setSent(r.message ?? ""); else setError(r.error);
  });
  const reset = () => startTransition(async () => {
    setError(null);
    const r = await resetPasswordWithCode(phone, code.trim(), pw);
    if (r.ok) router.replace("/login?reset=1"); else setError(r.error);
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Барқарор кардани парол</h1>
      <Alert tone="info">
        Агар аккаунти шумо ба Telegram пайваст бошад, бот ба шумо рамзи 6-рақама мефиристад.
        Агар пайваст набошад, ба админ муроҷиат кунед — ӯ пароли навро муқаррар мекунад.
      </Alert>
      <Card className="space-y-4">
        <Field label="Рақами телефон" htmlFor="phone">
          <PhoneInput id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={!!sent} />
        </Field>
        {!sent && <Button onClick={request} disabled={pending}>Рамз гирифтан</Button>}
        {sent && (
          <>
            <Alert tone="success">{sent}</Alert>
            <Field label="Рамз аз Telegram" htmlFor="code">
              <Input id="code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" />
            </Field>
            <Field label="Пароли нав" htmlFor="pw" hint="Ақаллан 8 аломат">
              <PasswordInput id="pw" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            </Field>
            <Button onClick={reset} disabled={pending}>Паролро нав кардан</Button>
          </>
        )}
        {error && <Alert tone="error">{error}</Alert>}
      </Card>
      <Card className="space-y-3">
        <p className="text-sm text-fg-muted">Telegram пайваст нест ё рамз намеояд? Ба админ нависед — ӯ ёрӣ медиҳад.</p>
        <a href={adminUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", undefined, { full: true })}>
          ✈️ Навиштан ба админ дар Telegram
        </a>
      </Card>
    </div>
  );
}
