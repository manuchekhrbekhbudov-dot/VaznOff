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

/** База чанд сония ҷавоб надиҳад, саҳифаи хато нишон дода мешавад (на интизории беохир) */
const DB_WAIT_MS = 8000;

/**
 * Корбари ҷорӣ (як бор дар як дархост). null — агар ворид нашуда бошад.
 * Агар база ҷавоб надиҳад, хато мепартояд: пештар корбар ба саҳифаи вуруд партофта мешуд ва касе аз хато хабар намеёфт.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub;
  if (!uid) return null;
  const { data: p, error } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone, phone2, status, telegram_verified, telegram_chat_id")
    .eq("id", uid)
    .abortSignal(AbortSignal.timeout(DB_WAIT_MS))
    .maybeSingle();
  // PGRST30x — токен кӯҳна ё нодуруст аст: аз нав ворид шудан лозим
  if (error && !error.code?.startsWith("PGRST30")) throw new Error(`DB no answer: ${error.message}`);
  if (!p) return null;
  return {
    id: p.id, role: p.role, full_name: p.full_name, phone: p.phone, phone2: p.phone2,
    status: p.status, telegram_verified: p.telegram_verified, telegram_linked: p.telegram_chat_id != null,
  };
});

/** Барои қолаб ва саҳифаҳои кушода: агар база ҷавоб надиҳад, мисли меҳмон (хаторо худи саҳифа нишон медиҳад). */
export async function getCurrentUserOrNull(): Promise<CurrentUser | null> {
  try {
    return await getCurrentUser();
  } catch {
    return null;
  }
}

/** Мизоҷи зан — расми машқ бо фигураи зан нишон дода мешавад. Хато ё сутуни нав ҳоло нест → мард, мисли пештара. */
export async function isWoman(user: CurrentUser | null): Promise<boolean> {
  if (user?.role !== "client") return false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.from("client_profiles").select("sex").eq("user_id", user.id).abortSignal(AbortSignal.timeout(DB_WAIT_MS)).maybeSingle();
    return data?.sex === "female";
  } catch {
    return false;
  }
}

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
