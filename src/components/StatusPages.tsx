"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/i18n/client";
import { buttonClass } from "@/components/ui";

/** Мундариҷаи саҳифаи 404 (дар ҳарду қолаб истифода мешавад) */
export function NotFoundContent() {
  const t = useT();
  return (
    <section className="mx-auto max-w-md space-y-4 card rise-in p-6 text-center">
      <p className="text-brand-grad text-7xl font-black tracking-tight" aria-hidden>404</p>
      <h1 className="text-2xl font-bold">{t("notFound.title")}</h1>
      <p className="text-fg-muted">{t("notFound.text")}</p>
      <Link href="/" className={buttonClass("primary")}>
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
    <section role="alert" className="mx-auto max-w-md space-y-4 card rise-in p-6 text-center">
      <h1 className="text-2xl font-bold">{t("error.title")}</h1>
      <p className="text-fg-muted">{t("error.text")}</p>
      <button type="button" onClick={() => retry()}
        className={buttonClass("primary")}>
        {t("error.retry")}
      </button>
      <Link href="/" className="block font-semibold text-brand-ink underline underline-offset-4">{t("error.home")}</Link>
    </section>
  );
}
