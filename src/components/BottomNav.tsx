"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import type { Role } from "@/lib/auth";
import { areaOwner } from "@/lib/areas";
import { IconBook, IconChart, IconDumbbell, IconFood, IconHome, IconShield, IconUser, IconUsers } from "./icons";

export type NavItem = { href: string; key: string; icon: "home" | "workout" | "book" | "user" | "users" | "shield" | "chart" | "food" };

export function navItemsFor(role: Role): NavItem[] {
  if (role === "admin") return [
    { href: "/admin", key: "common.admin", icon: "shield" },
    { href: "/admin/users", key: "common.users", icon: "users" },
    { href: "/admin/foods", key: "common.food", icon: "food" },
    { href: "/admin/exercises", key: "common.exercises", icon: "book" },
    { href: "/profile", key: "common.profile", icon: "user" },
  ];
  if (role === "trainer") return [
    { href: "/trainer", key: "common.trainer", icon: "users" },
    { href: "/exercises", key: "common.exercises", icon: "book" },
    { href: "/profile", key: "common.profile", icon: "user" },
  ];
  return [
    { href: "/home", key: "common.home", icon: "home" },
    { href: "/workout", key: "common.workout", icon: "workout" },
    { href: "/food", key: "common.food", icon: "food" },
    { href: "/progress", key: "common.progress", icon: "chart" },
    { href: "/profile", key: "common.profile", icon: "user" },
  ];
}

const ICONS = { chart: IconChart, food: IconFood, home: IconHome, workout: IconDumbbell, book: IconBook, user: IconUser, users: IconUsers, shield: IconShield };

export function isActive(pathname: string, href: string) {
  // залҳо дар меню тугмаи худро надоранд: онҳо аз панел кушода мешаванд
  if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/gyms");
  return pathname === href || pathname.startsWith(href + "/");
}

/**
 * Менюи поён як бор бо саҳифа сохта мешавад. Агар нақши корбар иваз шавад (масалан,
 * мизоҷ админ шуд), вақте барнома кушода аст, менюи кӯҳна мемонд ва ҳар тугма ба
 * «Панели админ» бармегардонд. Агар саҳифа ба нақши дигар тааллуқ дошта бошад —
 * маълумотро як бор аз сервер нав мекунем ва менюи дуруст пайдо мешавад.
 */
function useRoleSync(role: Role, pathname: string) {
  const router = useRouter();
  const refreshedFor = useRef<string | null>(null);
  useEffect(() => {
    const owner = areaOwner(pathname);
    if (!owner || owner === role || refreshedFor.current === pathname) return;
    refreshedFor.current = pathname;
    router.refresh();
  }, [role, pathname, router]);
}

/** Менюи поёнӣ дар телефон (мисли app) */
export function BottomNav({ role }: { role: Role }) {
  const t = useT();
  const pathname = usePathname();
  const items = navItemsFor(role);
  useRoleSync(role, pathname);
  return (
    <nav aria-label={t("common.mainNav")}
      className="glass fixed inset-x-0 bottom-0 z-30 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto flex max-w-xl">
        {items.map((it) => {
          const Icon = ICONS[it.icon];
          const active = isActive(pathname, it.href);
          return (
            <li key={it.href} className="flex-1">
              <Link href={it.href} prefetch aria-current={active ? "page" : undefined}
                className={`relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 pt-1 text-[11px] leading-tight transition-colors duration-150 ${active ? "nav-on font-bold text-brand-ink" : "font-medium text-fg-subtle hover:text-fg"}`}>
                {/* ақрабаки тарозу саҳифаи кушодаро нишон медиҳад */}
                {active && (
                  <svg viewBox="0 0 22 14" width="16" height="10" className="nav-needle absolute -top-px left-1/2 -translate-x-1/2" aria-hidden="true">
                    <path d="M3 2.5 11 10.5 19 2.5" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                <Icon size={24} strokeWidth={active ? 2.2 : 1.8} />
                <span className="max-w-full truncate">{t(it.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
