"use client";

import { Suspense, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QueryNotice } from "@/components/QueryNotice";
import { Alert, Button, Card, Field, Input, PhoneInput } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { normalizePhone, phoneToLoginEmail } from "@/lib/phone";
import { useT } from "@/i18n/client";
import { PasswordInput } from "@/components/PasswordInput";

export function LoginForm() {
  const router = useRouter();
  const t = useT();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const sending = useRef(false);
  // Агар дар ин телефон аллакай касе ворид бошад (масалан, админ) — нишон медиҳем,
  // то бо профили дигар ворид шудан ё баромадан мумкин бошад
  const [current, setCurrent] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const sb = createClient();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      const { data: p } = await sb.from("profiles").select("full_name, role").eq("id", data.user.id).maybeSingle();
      if (alive && p) setCurrent({ name: p.full_name, role: p.role });
    })();
    return () => { alive = false; };
  }, []);

  function signOutHere() {
    startTransition(async () => {
      await createClient().auth.signOut({ scope: "local" });
      setCurrent(null);
      router.refresh();
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current) return;
    setError(null);
    const n = normalizePhone(phone);
    if (!n) return setError(t("login.errPhone"));
    if (!password) return setError(t("login.errPassword"));
    sending.current = true;
    startTransition(async () => {
      const { error } = await createClient().auth.signInWithPassword({ email: phoneToLoginEmail(n), password });
      sending.current = false;
      if (error) {
        setError(error.status === 429 ? t("login.errMany") : t("login.errWrong"));
        return;
      }
      router.replace("/app");
      // Layout (сарлавҳа, менюи поён) бояд корбари воридшударо бубинад
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h1 className="text-2xl font-extrabold">{t("login.title")}</h1>
      <Suspense fallback={null}>
        <QueryNotice messages={{ registered: t("login.registered"), reset: t("login.reset") }} />
      </Suspense>
      {current && (
        <Card className="space-y-3">
          <p className="font-semibold" data-testid="login-current">
            {t("login.current", {
              name: current.name,
              role: t(current.role === "admin" ? "login.roleAdmin" : current.role === "trainer" ? "login.roleTrainer" : "login.roleClient"),
            })}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" onClick={() => router.push("/app")}>{t("login.continue")}</Button>
            <Button type="button" variant="secondary" disabled={pending} onClick={signOutHere}>{t("login.logout")}</Button>
          </div>
          <p className="text-sm text-fg-muted">{t("login.other")}</p>
        </Card>
      )}
      <Card className="space-y-4">
        <Field label={t("login.phone")} htmlFor="phone">
          <PhoneInput id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
        </Field>
        <Field label={t("login.password")} htmlFor="password">
          <PasswordInput id="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" disabled={pending}>{pending ? t("login.checking") : t("login.submit")}</Button>
      </Card>
      <div className="flex flex-col items-center gap-2 text-sm">
        <Link href="/forgot-password" className="tap font-semibold text-brand-ink underline">{t("login.forgot")}</Link>
        <span className="text-fg-muted">{t("login.noAccount")} <Link href="/signup" prefetch className="tap font-semibold text-brand-ink underline">{t("common.signup")}</Link></span>
      </div>
    </form>
  );
}
