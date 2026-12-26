"use client";

import Link from "@/components/AppLink";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/i18n/client";
import type { Role } from "@/lib/auth";
import { isActive, navItemsFor } from "./BottomNav";

/** Navbar-и sticky: ҳангоми scroll шишагӣ ва каме пасттар мешавад (IntersectionObserver, на scroll event) */
export function HeaderShell({ children }: { children: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    // data-scrolled: зери сарлавҳаи шишагӣ дурахши осмон меистад (winter.css)
    const root = document.documentElement;
    const io = new IntersectionObserver(([e]) => { setScrolled(!e.isIntersecting); root.toggleAttribute("data-scrolled", !e.isIntersecting); });
    io.observe(el);
    return () => { io.disconnect(); root.removeAttribute("data-scrolled"); };
  }, []);
  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute top-0 h-2 w-px" />
      <header className={`site-head sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,border-color] duration-300 ease-premium ${scrolled ? "glass border-b border-line shadow-1" : "border-b border-transparent bg-canvas"}`}>
        <div data-scrolled={scrolled || undefined} className="group/header mx-auto flex h-16 max-w-5xl items-center gap-2 px-3 max-[399px]:gap-1 max-[399px]:px-2 sm:px-4">
          {children}
        </div>
        {/* Чароғакҳои солинавӣ: ҳангоми поён рафтан пинҳон мешаванд */}
        <span key={pathname} aria-hidden="true" className="garland" data-hide={scrolled || undefined}><i /><i /><i /></span>
      </header>
    </>
  );
}

/** Менюи болоӣ дар компютер ва планшет */
export function DesktopNav({ role }: { role: Role }) {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav aria-label={t("common.mainNav")} className="ml-4 hidden items-center gap-1 md:flex">
      {navItemsFor(role).map((it) => {
        const active = isActive(pathname, it.href);
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={`relative flex h-10 items-center rounded-full px-2.5 text-sm font-semibold transition-colors lg:px-3.5 duration-150 ${active ? "bg-brand-soft text-brand-ink" : "text-fg-muted hover:bg-muted hover:text-fg"}`}>
            {t(it.key)}
          </Link>
        );
      })}
    </nav>
  );
}
