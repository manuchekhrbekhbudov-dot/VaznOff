"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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

/**
 * Линзаи меню куҷост. Ҳамон лаҳзаи пахш ба ҷои нав мелағжад, саҳифаро интизор намешавад.
 * Дар саҳифае, ки тугмаи худро надорад (масалан, чат), линза дар ҷояш мемонад ва нопадид мешавад.
 */
function useLens(items: NavItem[], pathname: string) {
  const [seen, setSeen] = useState(pathname);
  const [target, setTarget] = useState<string | null>(null);
  if (seen !== pathname) { setSeen(pathname); setTarget(null); }
  const index = items.findIndex((it) => (target ? it.href === target : isActive(pathname, it.href)));
  const [spot, setSpot] = useState({ at: Math.max(index, 0), jump: 0 });
  if (index >= 0 && index !== spot.at) setSpot({ at: index, jump: index - spot.at });

  // агар саҳифа кушода нашуд (хат нест ё ба ҷои пештара баргардонд), линза ба ҷояш бармегардад
  useEffect(() => {
    if (!target) return;
    const id = setTimeout(() => setTarget(null), 8000);
    return () => clearTimeout(id);
  }, [target]);
  return { index, spot, go: setTarget };
}

/** Менюи поёнӣ дар телефон: капсулаи шишагии шинокунанда, саҳифаи кушода дар линзаи сабз */
export function BottomNav({ role }: { role: Role }) {
  const t = useT();
  const pathname = usePathname();
  const items = navItemsFor(role);
  useRoleSync(role, pathname);
  const { index, spot, go } = useLens(items, pathname);
  const lens = { "--n": items.length, "--at": spot.at, "--far": Math.min(Math.abs(spot.jump), 3) } as CSSProperties;
  return (
    <nav aria-label={t("common.mainNav")} className="tabbar md:hidden">
      <div className="tabbar-glass" style={lens}>
        <span className="tabbar-lens" data-off={index < 0 || undefined} aria-hidden="true">
          {/* key: ҳар лағжиш ҳаракати қатраро аз нав сар мекунад */}
          <span key={spot.at} className="tabbar-drop" data-dir={spot.jump < 0 ? "left" : spot.jump > 0 ? "right" : undefined} />
        </span>
        <ul>
          {items.map((it, i) => {
            const Icon = ICONS[it.icon];
            return (
              <li key={it.href}>
                <Link href={it.href} prefetch onNavigate={() => go(it.href)} aria-current={isActive(pathname, it.href) ? "page" : undefined}
                  className={`tab ${i === index ? "is-on" : ""}`}>
                  <span className="tab-icon"><Icon size={24} strokeWidth={i === index ? 2.1 : 1.8} /></span>
                  <span className="tab-name" data-long={t(it.key).length > 11 || undefined}>{t(it.key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
