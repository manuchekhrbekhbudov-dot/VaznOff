"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/client";

/** Меҳмон: як пайванди хурд. Тугмаи асосии саҳифа дар худи саҳифа аст, дар ин ҷо такрор намешавад. */
export function GuestLinks() {
  const t = useT();
  const login = usePathname() === "/login";
  return (
    <Link href={login ? "/signup" : "/login"} prefetch
      className="flex h-11 items-center whitespace-nowrap rounded-xl px-2.5 max-[399px]:px-1.5 max-[359px]:px-1 max-[359px]:text-xs text-sm font-semibold text-brand-ink hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-brand sm:px-3">
      {t(login ? "common.signup" : "common.login")}
    </Link>
  );
}
