"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, buttonClass, Card, Field, Input, PhoneInput } from "@/components/ui";
import { requestPasswordReset, resetPasswordWithCode } from "@/app/actions/account";
import { ask } from "@/lib/net";
import { PasswordInput } from "@/components/PasswordInput";
import { IconTelegram } from "@/components/icons";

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
    const r = await ask(() => requestPasswordReset(phone));
    if (r.ok) setSent(r.message ?? ""); else setError(r.error);
  });
  const reset = () => startTransition(async () => {
    setError(null);
    const r = await ask(() => resetPasswordWithCode(phone, code.trim(), pw));
    if (r.ok) router.replace("/login?reset=1"); else setError(r.error);
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="page-title">Барқарор кардани парол</h1>
        <p className="mt-2 text-fg-muted">Бот ба Telegram-и шумо рамзи 6-рақама мефиристад.</p>
      </div>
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
      <div className="space-y-3 pt-2">
        <p className="text-sm text-fg-muted">Telegram пайваст нест ё рамз намеояд? Админ пароли навро муқаррар мекунад.</p>
        <a href={adminUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>
          <IconTelegram size={20} /> Ба админ навиштан
        </a>
      </div>
    </div>
  );
}
