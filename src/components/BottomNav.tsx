"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "@/components/AppLink";
import { usePathname, useRouter } from "next/navigation";
import { useT } from "@/i18n/client";
import type { Role } from "@/lib/auth";
import { areaOwner } from "@/lib/areas";
import { IconBook, IconChart, IconDumbbell, IconFood, IconHome, IconShield, IconUser, IconUsers } from "./icons";
import { useLensDrag } from "./useLensDrag";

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
  const [spot, setSpot] = useState<{ at: number; dir?: "left" | "right" }>({ at: Math.max(index, 0) });
  if (index >= 0 && index !== spot.at) setSpot({ at: index, dir: index < spot.at ? "left" : "right" });

  // агар саҳифа кушода нашуд (хат нест ё ба ҷои пештара баргардонд), линза ба ҷояш бармегардад
  useEffect(() => {
    if (!target) return;
    const id = setTimeout(() => setTarget(null), 8000);
    return () => clearTimeout(id);
  }, [target]);
  return { index, spot, go: setTarget };
}

/** Менюи поёнӣ дар телефон: капсулаи шишагии шинокунанда, саҳифаи кушода дар линзаи сабз. Линзаро бо ангушт кашидан мумкин аст. */
export function BottomNav({ role }: { role: Role }) {
  const t = useT();
  const pathname = usePathname();
  const items = navItemsFor(role);
  useRoleSync(role, pathname);
  const { index, spot, go } = useLens(items, pathname);
  const [over, setOver] = useState<number | null>(null); // тугмае, ки ҳоло зери ангушт аст
  const box = useLensDrag(items.length, index, setOver);
  const on = (i: number) => (i === (over ?? index) ? "tab is-on" : "tab");
  const long = (it: NavItem) => t(it.key).length > 11 || undefined;
  return (
    <nav aria-label={t("common.mainNav")} className="tabbar md:hidden">
      <div ref={box} className="tabbar-glass" data-dir={spot.dir} data-off={index < 0 || undefined} style={{ "--n": items.length, "--at": spot.at } as CSSProperties}>
        <ul>
          {items.map((it, i) => {
            const Icon = ICONS[it.icon];
            return (
              <li key={it.href}>
                <Link href={it.href} draggable={false} onNavigate={() => go(it.href)} aria-current={isActive(pathname, it.href) ? "page" : undefined} className={on(i)}>
                  <span className="tab-icon"><Icon size={24} /></span>
                  <span className="tab-name" data-long={long(it)}>{t(it.key)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {/* Линзаи сабз ва болои он нусхаи сафеди нишонаҳо, ки бо шакли линза бурида мешавад:
            матн маҳз дар канори линза ранг иваз мекунад. Нусха матн надорад (attr), то хонандаи экран такрор нашунавад */}
        <span className="tabbar-drop" aria-hidden="true"><span key={spot.at} className="tabbar-glint" /></span>
        <div className="tabbar-copy" aria-hidden="true">
          {items.map((it, i) => {
            const Icon = ICONS[it.icon];
            return (
              <span key={it.href} className={on(i)}>
                <span className="tab-icon"><Icon size={24} strokeWidth={2.1} /></span>
                <span className="tab-name" data-long={long(it)} data-name={t(it.key)} />
              </span>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
