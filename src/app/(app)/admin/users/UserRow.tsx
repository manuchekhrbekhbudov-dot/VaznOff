import Link from "@/components/AppLink";
import { formatPhone } from "@/lib/phone";
import { ROLE_LABEL } from "@/lib/labels";
import type { Role } from "@/lib/auth";

export type UserLine = { id: string; full_name: string; phone: string; role: Role; status: "active" | "blocked" };

/** Як корбар дар рӯйхатҳои админ */
export function UserRow({ u, note }: { u: UserLine; note?: string }) {
  const blocked = u.status === "blocked";
  return (
    <li>
      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 py-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${blocked ? "bg-danger-soft text-danger-ink" : "bg-brand-soft text-brand-ink"}`} aria-hidden="true" translate="no">
          {u.full_name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <b className="min-w-0 font-semibold leading-snug [overflow-wrap:anywhere]" translate="no">{u.full_name}</b>
            <span className={`shrink-0 text-sm ${blocked ? "font-semibold text-danger-ink" : "text-fg-muted"}`}>{blocked ? "Баста" : ROLE_LABEL[u.role]}</span>
          </span>
          <span className="block text-sm text-fg-muted">{formatPhone(u.phone)}</span>
          {note && <span className="block text-sm text-fg-muted">{note}</span>}
        </span>
      </Link>
    </li>
  );
}
