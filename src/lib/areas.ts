import type { Role } from "./auth";

/** Қисмҳое, ки танҳо аз они як нақш ҳастанд (саҳифаҳои умумӣ, мисли /profile ва /exercises, дар ин ҷо нестанд) */
export const AREA_OWNER: [string, Role][] = [
  ["/admin", "admin"], ["/trainer", "trainer"],
  ["/home", "client"], ["/workout", "client"], ["/food", "client"], ["/progress", "client"], ["/group", "client"], ["/chat", "client"],
  ["/profile/trainer", "client"],
];

/** Саҳифа аз они кадом нақш аст; null — саҳифаи умумӣ */
export function areaOwner(pathname: string): Role | null {
  const hit = AREA_OWNER.find(([p]) => pathname === p || pathname.startsWith(p + "/"));
  return hit ? hit[1] : null;
}
