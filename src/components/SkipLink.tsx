"use client";

import { useT } from "@/i18n/client";

/** «Гузаштан ба мундариҷа» — барои клавиатура ва screen reader */
export function SkipLink() {
  const t = useT();
  return (
    <a href="#main" className="sr-only rounded-sm bg-surface px-4 py-2 font-semibold text-fg shadow-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60]">
      {t("common.skipToContent")}
    </a>
  );
}
