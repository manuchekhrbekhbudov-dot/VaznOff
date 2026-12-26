"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { sideFor } from "@/lib/nav-dir";

/** Қолаби гузариш: қисмҳои саҳифа паси ҳам аз тарафи тугмаи пахшшуда мелағжанд (motion.css) */
export function PageSlide({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [from] = useState(() => sideFor(path));
  // саҳифаи аввал (data-wide) яклухт мелағжад, дигарон қисм ба қисм
  return <div className="animate-page" data-from={from} data-whole={path === "/" || undefined}>{children}</div>;
}
