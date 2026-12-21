"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/i18n/client";

/** Мундариҷаи саҳифаи 404 (дар ҳарду қолаб истифода мешавад) */
export function NotFoundContent() {
  const t = useT();
  return (
    <section className="mx-auto max-w-md space-y-4 rounded-3xl bg-surface p-6 text-center shadow-1 ring-1 ring-line">
      <p className="text-5xl font-black text-brand" aria-hidden>404</p>
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <p className="text-fg-muted">{t("notFound.text")}</p>
      <Link href="/" className="flex min-h-12 items-center justify-center rounded-2xl bg-brand px-4 py-2 text-center font-semibold text-white hover:bg-brand-strong">
        {t("notFound.home")}
      </Link>
    </section>
  );
}

/** Мундариҷаи саҳифаи хато */
export function ErrorContent({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section role="alert" className="mx-auto max-w-md space-y-4 rounded-3xl bg-surface p-6 text-center shadow-1 ring-1 ring-line">
      <h1 className="text-2xl font-bold">{t("error.title")}</h1>
      <p className="text-fg-muted">{t("error.text")}</p>
      <button type="button" onClick={() => retry()}
        className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        {t("error.retry")}
      </button>
      <Link href="/" className="block font-semibold text-brand-ink underline underline-offset-4">{t("error.home")}</Link>
    </section>
  );
}
