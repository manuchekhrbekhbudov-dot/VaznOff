"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { IconArrowRight, IconGroup } from "@/components/icons";
import { useT } from "@/i18n/client";

export function SignupChoice({ figure }: { figure: ReactNode }) {
  const t = useT();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="page-title">{t("signup.title")}</h1>
        <p className="mt-2 text-fg-muted">{t("signup.who")}</p>
      </div>
      <Link href="/signup/client" prefetch className="hero-green on-green relative flex min-h-56 flex-col justify-between overflow-hidden p-5">
        <span className="relative z-1 max-w-[10.5rem]">
          <span className="block font-display text-3xl font-extrabold tracking-tight">{t("signup.client")}</span>
          <span className="mt-1.5 block text-fg-muted">{t("signup.clientText")}</span>
        </span>
        <span className="btn btn-white btn-sm relative z-1 mt-4 self-start px-5">{t("signup.start")} <IconArrowRight size={18} /></span>
        {figure}
      </Link>
      <Link href="/signup/trainer" prefetch className="card flex items-center gap-4 p-4">
        <span className="icon-tile shrink-0"><IconGroup /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold">{t("signup.trainer")}</span>
          <span className="block text-sm text-fg-muted">{t("signup.trainerText")}</span>
        </span>
        <IconArrowRight className="shrink-0 text-brand-ink" />
      </Link>
      <p className="text-center text-sm text-fg-muted">
        {t("signup.have")} <Link href="/login" prefetch className="tap link">{t("signup.login")}</Link>
      </p>
    </div>
  );
}
