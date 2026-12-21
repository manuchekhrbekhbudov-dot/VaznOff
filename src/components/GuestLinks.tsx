"use client";

import Link from "next/link";
import { useT } from "@/i18n/client";

/** Тугмаҳои «Ворид шудан» ва «Сабти ном» дар сарлавҳа (барои меҳмон) */
export function GuestLinks() {
  const t = useT();
  return (
    <>
      <Link href="/login" prefetch className="hidden h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-fg-muted transition hover:bg-muted hover:text-fg sm:flex">
        {t("common.login")}
      </Link>
      <Link href="/signup" prefetch className="ml-1 hidden h-11 items-center whitespace-nowrap rounded-full bg-brand min-[420px]:flex px-4 text-sm font-semibold text-white shadow-1 transition duration-150 ease-premium hover:bg-brand-strong active:scale-[0.97]">
        {t("common.signup")}
      </Link>
    </>
  );
}
