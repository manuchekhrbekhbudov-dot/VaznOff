"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QueryNotice } from "@/components/QueryNotice";
import { Alert, Button, Card, Field, Input, PhoneInput } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { normalizePhone, phoneToLoginEmail } from "@/lib/phone";

export function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const n = normalizePhone(phone);
    if (!n) return setError("Рақами телефон бояд 9 рақам бошад");
    if (!password) return setError("Паролро нависед");
    startTransition(async () => {
      const { error } = await createClient().auth.signInWithPassword({ email: phoneToLoginEmail(n), password });
      if (error) {
        setError(error.status === 429 ? "Кӯшишҳо зиёд шуданд. Каме баъд боз кӯшиш кунед." : "Рақам ё парол нодуруст аст");
        return;
      }
      router.replace("/app");
      // Layout (сарлавҳа, менюи поён) бояд корбари воридшударо бубинад
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h1 className="text-2xl font-extrabold">Ворид шудан</h1>
      <Suspense fallback={null}>
        <QueryNotice messages={{ registered: "Аккаунт сохта шуд. Акнун ворид шавед.", reset: "Парол нав шуд. Акнун ворид шавед." }} />
      </Suspense>
      <Card className="space-y-4">
        <Field label="Рақами телефон" htmlFor="phone">
          <PhoneInput id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
        </Field>
        <Field label="Парол" htmlFor="password">
          <Input id="password" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" disabled={pending}>{pending ? "Санҷида истодааст…" : "Ворид шудан"}</Button>
      </Card>
      <div className="flex flex-col items-center gap-2 text-sm">
        <Link href="/forgot-password" className="tap font-semibold text-brand-ink underline">Паролро фаромӯш кардед?</Link>
        <span className="text-fg-muted">Аккаунт надоред? <Link href="/signup" prefetch className="tap font-semibold text-brand-ink underline">Сабти ном</Link></span>
      </div>
    </form>
  );
}
