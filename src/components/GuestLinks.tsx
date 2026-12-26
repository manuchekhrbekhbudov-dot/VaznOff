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
      className="group flex h-11 items-center whitespace-nowrap rounded-xl px-1 max-[399px]:px-0.5 max-[359px]:px-0 text-sm font-semibold max-[359px]:text-xs focus-visible:outline-2 focus-visible:outline-brand">
      <span className="theme-glass is-wide">{t(login ? "common.signup" : "common.login")}</span>
    </Link>
  );
}
