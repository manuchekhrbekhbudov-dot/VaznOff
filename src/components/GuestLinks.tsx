"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";
import { buttonClass } from "@/components/ui";

/** Тугмаҳои «Ворид шудан» ва «Сабти ном» дар сарлавҳа (барои меҳмон) */
export function GuestLinks() {
  const t = useT();
  return (
    <>
      <Link href="/login" prefetch className="hidden h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-fg-muted transition hover:bg-muted hover:text-fg sm:flex">
        {t("common.login")}
      </Link>
      <Link href="/signup" prefetch className={buttonClass("primary", "ml-1 hidden whitespace-nowrap min-[420px]:flex", { full: false, small: true })}>
        {t("common.signup")}
      </Link>
    </>
  );
}
