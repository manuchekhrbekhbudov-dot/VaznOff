"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { forgetSide, navSide, rememberSide } from "@/lib/nav-dir";
import { waiting } from "@/lib/net";

/**
 * Хати сабзи тунук дар болои экран: ҳамон лаҳзае, ки корбар ба пайванд (link) зер мекунад, пайдо мешавад
 * ва то кушода шудани саҳифаи нав мемонад. Дар интернети суст корбар мебинад, ки сайт ҷавоб дод.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = `${pathname}?${search}`;
  // Суроғае, ки аз он гузариш сар шуд. Вақте саҳифа иваз мешавад, суроға дигар мешавад ва хат худ аз худ пинҳон мешавад.
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = startedAt === here;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // ҳамон саҳифа ё #
      const tabs = Array.from(document.querySelectorAll(".tabbar a"), (x) => x.getAttribute("href") ?? "");
      rememberSide(url.pathname, navSide(location.pathname, url.pathname, tabs));
      setStartedAt(`${location.pathname}?${new URLSearchParams(location.search).toString()}`);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setStartedAt(null), 30_000); // эҳтиёт: ҳеҷ гоҳ абадӣ намемонад
    };
    // capture: Link-и Next.js худаш preventDefault мекунад, бинобар ин клик пеш аз он гирифта мешавад
    document.addEventListener("click", onClick, true);
    addEventListener("popstate", forgetSide);
    return () => { document.removeEventListener("click", onClick, true); removeEventListener("popstate", forgetSide); };
  }, []);

  // дер монад, «Интернет суст аст» мебарояд
  useEffect(() => (active ? waiting() : undefined), [active]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
      {active && <div className="nav-progress h-full bg-brand" />}
    </div>
  );
}
