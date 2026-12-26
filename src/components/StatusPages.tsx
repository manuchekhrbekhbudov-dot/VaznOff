"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportBrowserError } from "@/app/actions/report";
import { useT } from "@/i18n/client";
import { buttonClass } from "@/components/ui";
import { ScaleBar, scaleAt } from "@/components/ScaleBar";
import { IconAlert } from "@/components/icons";

// 404 дар ҳамон «Хати тарозу»: аз 400 то 408
const TICKS = Array.from({ length: 41 }, (_, i) => ({ kg: 400 + i / 5, at: i * 2.5, major: i % 5 === 0 }));

/** Мундариҷаи саҳифаи 404 (дар ҳарду қолаб истифода мешавад) */
export function NotFoundContent() {
  const t = useT();
  return (
    <section className="space-y-6">
      <div aria-hidden="true" className="scale scale-lg">
        <div className="scale-slide" {...scaleAt(50)}><div className="scale-now" translate="no" {...scaleAt(50)}>404</div></div>
        <ScaleBar ticks={TICKS} text={String} p={50} />
      </div>
      <div>
        <h1 className="page-title">{t("notFound.title")}</h1>
        <p className="mt-2 text-fg-muted">{t("notFound.text")}</p>
      </div>
      <Link href="/" className={buttonClass("primary")}>{t("notFound.home")}</Link>
    </section>
  );
}

/** Мундариҷаи саҳифаи хато */
export function ErrorContent({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
    // digest дорад — хатои сервер аст ва аллакай хабар дода шудааст (src/instrumentation.ts)
    if (error instanceof Error && !("digest" in error && error.digest)) {
      reportBrowserError({ route: location.pathname, message: `${error.name}: ${error.message}`.slice(0, 500) }).catch(() => {});
    }
  }, [error]);
  return (
    <section role="alert" className="space-y-6">
      <span className="icon-tile !h-14 !w-14 !bg-danger-soft !text-danger-ink"><IconAlert size={30} /></span>
      <div>
        <h1 className="page-title">{t("error.title")}</h1>
        <p className="mt-2 text-fg-muted">{t("error.text")}</p>
      </div>
      <div className="grid gap-2">
        <button type="button" onClick={() => retry()} className={buttonClass("primary")}>{t("error.retry")}</button>
        <Link href="/" className={buttonClass("ghost")}>{t("error.home")}</Link>
      </div>
    </section>
  );
}
