"use client";

import { forgetPushDevice } from "@/app/actions/push";
import { Suspense, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { QueryNotice } from "@/components/QueryNotice";
import { Alert, Button, Card, Field, PhoneInput } from "@/components/ui";
import { createClient, noAnswer, warmClient } from "@/lib/supabase/client";
import { normalizePhone, phoneToLoginEmail } from "@/lib/phone";
import { useT } from "@/i18n/client";
import { PasswordInput } from "@/components/PasswordInput";

export function LoginForm({ figure }: { figure: ReactNode }) {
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
    // бе cookie-и сессия касе ворид нест ва Supabase-ро бор кардан лозим нест
    if (!document.cookie.includes("-auth-token")) return;
    let alive = true;
    (async () => {
      const sb = await createClient();
      const { data } = await sb.auth.getUser();
      if (!data.user) return;
      const { data: p } = await sb.from("profiles").select("full_name, role").eq("id", data.user.id).maybeSingle();
      if (alive && p) setCurrent({ name: p.full_name, role: p.role });
    })().catch(() => { /* танҳо қуттии «шумо ворид ҳастед» нишон дода намешавад */ });
    return () => { alive = false; };
  }, []);

  function signOutHere() {
    startTransition(async () => {
      await forgetPushDevice().catch(() => {});
      try {
        await (await createClient()).auth.signOut({ scope: "local" });
      } catch {
        return setError(t("login.errNet"));
      }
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
      const error = await createClient()
        .then((sb) => sb.auth.signInWithPassword({ email: phoneToLoginEmail(n), password }))
        .then((r) => r.error, () => ({ code: "", status: 0 }));
      sending.current = false;
      if (error) {
        setError(t(error.code === "user_banned" ? "login.errBlocked" : noAnswer(error) ? "login.errNet"
          : error.status === 429 ? "login.errMany" : "login.errWrong"));
        return;
      }
      router.replace("/app");
      // Layout (сарлавҳа, менюи поён) бояд корбари воридшударо бубинад
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="space-y-4 empty:hidden">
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
      </div>
      <div className="hero-green on-green -mb-7 flex items-end justify-between gap-2 px-5 pb-7 pt-4">
        <h1 className="page-title pb-5">{t("login.title")}</h1>
        {figure}
      </div>
      <Card className="relative space-y-4">
        <Field label={t("login.phone")} htmlFor="phone">
          <PhoneInput id="phone" value={phone} onChange={(e) => { warmClient(); setPhone(e.target.value); }} autoFocus />
        </Field>
        <Field label={t("login.password")} htmlFor="password">
          <PasswordInput id="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <Alert tone="error">{error}</Alert>}
        <Button type="submit" disabled={pending}>{pending ? t("login.checking") : t("login.submit")}</Button>
      </Card>
      <div className="mt-6 flex flex-col items-center gap-4 text-sm">
        <Link href="/forgot-password" className="tap link">{t("login.forgot")}</Link>
        <span className="text-fg-muted">{t("login.noAccount")} <Link href="/signup" prefetch className="tap link">{t("common.signup")}</Link></span>
      </div>
    </form>
  );
}
