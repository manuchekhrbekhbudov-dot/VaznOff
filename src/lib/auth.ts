import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export type Role = "client" | "trainer" | "admin";
export type CurrentUser = {
  id: string;
  role: Role;
  full_name: string;
  phone: string;
  phone2: string | null;
  status: "active" | "blocked";
  telegram_verified: boolean;
  telegram_linked: boolean;
};

/** Корбари ҷорӣ (як бор дар як дархост). null — агар ворид нашуда бошад. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return null;
  const { data: p } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone, phone2, status, telegram_verified, telegram_chat_id")
    .eq("id", uid)
    .maybeSingle();
  if (!p) return null;
  return {
    id: p.id, role: p.role, full_name: p.full_name, phone: p.phone, phone2: p.phone2,
    status: p.status, telegram_verified: p.telegram_verified, telegram_linked: p.telegram_chat_id != null,
  };
});

/** Корбари воридшуда бо яке аз нақшҳо; дар акси ҳол — ба саҳифаи мувофиқ. */
export async function requireUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?relogin=1");
  if (user.status === "blocked") redirect("/blocked");
  if (roles && !roles.includes(user.role)) redirect("/app");
  return user;
}

export function homePathFor(role: Role): string {
  return role === "admin" ? "/admin" : role === "trainer" ? "/trainer" : "/home";
}
