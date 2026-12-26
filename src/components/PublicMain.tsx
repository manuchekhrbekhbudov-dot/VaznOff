"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Қуттии саҳифаҳои меҳмон. Саҳифаи аввал васеътар аст (инро CSS худаш бо `:has()` меёфт, вале ин телефони сустро банд мекунад) */
export function PublicMain({ children }: { children: ReactNode }) {
  const land = usePathname() === "/";
  return <main id="main" className={`mx-auto w-full flex-1 px-4 pb-10 pt-6 ${land ? "land-main max-w-5xl" : "max-w-xl"}`}>{children}</main>;
}
