"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/i18n/client";
import type { Role } from "@/lib/auth";
import { IconBook, IconChart, IconDumbbell, IconFood, IconHome, IconShield, IconUser, IconUsers } from "./icons";

export type NavItem = { href: string; key: string; icon: "home" | "workout" | "book" | "user" | "users" | "shield" | "chart" | "food" };

export function navItemsFor(role: Role): NavItem[] {
  if (role === "admin") return [
    { href: "/admin", key: "common.admin", icon: "shield" },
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
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

/** Менюи поёнӣ дар телефон (мисли app) */
export function BottomNav({ role }: { role: Role }) {
  const t = useT();
  const pathname = usePathname();
  const items = navItemsFor(role);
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
                className={`group flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold leading-tight transition-colors duration-150 ${active ? "text-brand-ink" : "text-fg-subtle hover:text-fg"}`}>
                <span className={`nav-pill grid h-8 w-14 place-items-center rounded-full transition duration-300 ease-premium group-active:scale-90 ${active ? "text-white shadow-[var(--brand-glow)] [background:var(--brand-grad)]" : "group-hover:bg-muted"}`}>
                  <Icon size={22} />
                </span>
                <span className="max-w-full truncate">{t(it.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
