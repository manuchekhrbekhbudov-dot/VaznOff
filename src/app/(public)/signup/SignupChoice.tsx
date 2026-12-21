"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";

export function SignupChoice() {
  const t = useT();
  const note = t("signup.formsNote");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">{t("signup.title")}</h1>
      <p className="text-fg-muted">{t("signup.who")}</p>
      <Link href="/signup/client" prefetch className="block rounded-3xl bg-surface p-5 ring-1 ring-line transition duration-150 ease-premium active:scale-[0.98] active:bg-muted">
        <span className="text-lg font-bold">{t("signup.client")}</span>
        <span className="mt-1 block text-sm text-fg-muted">{t("signup.clientText")}</span>
      </Link>
      <Link href="/signup/trainer" prefetch className="block rounded-3xl bg-surface p-5 ring-1 ring-line transition duration-150 ease-premium active:scale-[0.98] active:bg-muted">
        <span className="text-lg font-bold">{t("signup.trainer")}</span>
        <span className="mt-1 block text-sm text-fg-muted">{t("signup.trainerText")}</span>
      </Link>
      {note && <p className="text-center text-xs text-fg-subtle">{note}</p>}
      <p className="text-center text-sm text-fg-muted">
        {t("signup.have")} <Link href="/login" prefetch className="tap font-semibold text-brand-ink underline">{t("signup.login")}</Link>
      </p>
    </div>
  );
}
