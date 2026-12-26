import Form from "next/form";
import Link from "@/components/AppLink";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { lastActivity } from "@/lib/data/admin";
import { one, pageOf, userFilter } from "@/lib/admin-search";
import { formatDateTj, formatISODateTj } from "@/lib/labels";
import { Input, buttonClass } from "@/components/ui";
import { IconSearch } from "@/components/icons";
import { UserRow } from "./UserRow";

export const metadata = { title: "Корбарон — админ" };

const PAGE = 30;
const TABS = [["", "Ҳама"], ["client", "Мизоҷон"], ["trainer", "Тренерон"], ["blocked", "Баста"]] as const;

export default async function AdminUsers({ searchParams }: PageProps<"/admin/users">) {
  await requireUser(["admin"]);
  const sp = await searchParams;
  const q = one(sp.q).trim().slice(0, 60), page = pageOf(sp.page);
  const tab = TABS.find(([k]) => k === one(sp.f))?.[0] ?? "";
  const filter = userFilter(q);

  let query = createAdminClient().from("profiles")
    .select("id, full_name, phone, role, status, created_at", { count: "exact" }).neq("role", "admin");
  if (tab === "blocked") query = query.eq("status", "blocked");
  else if (tab) query = query.eq("role", tab);
  if (filter) query = query.ilike(filter.column, filter.pattern);
  const { data, count } = await query.order("created_at", { ascending: false }).order("id").range((page - 1) * PAGE, page * PAGE - 1).throwOnError();
  const users = data ?? [], total = count ?? 0;
  const last = await lastActivity(users.filter((u) => u.role === "client").map((u) => u.id));
  const url = (o: { f?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (o.f ?? tab) p.set("f", o.f ?? tab);
    if ((o.page ?? 1) > 1) p.set("page", String(o.page));
    return `/admin/users${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <h1 className="page-title">Корбарон</h1>
      <Form action="/admin/users" className="flex gap-2" role="search">
        {tab && <input type="hidden" name="f" value={tab} />}
        <Input type="search" name="q" defaultValue={q} key={q} maxLength={60} placeholder="Ном ё рақами телефон" aria-label="Ҷустуҷӯи корбар" enterKeyHint="search" />
        <button type="submit" aria-label="Ҷустуҷӯ" className={buttonClass("secondary", "w-12 shrink-0 !px-0")}><IconSearch size={22} /></button>
      </Form>
      <nav className="scroll-row -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Гурӯҳи корбарон">
        {TABS.map(([k, label]) => <Link key={k} href={k ? url({ f: k }) : `/admin/users${q ? `?q=${encodeURIComponent(q)}` : ""}`} aria-current={tab === k ? "page" : undefined} className="tab-chip">{label}</Link>)}
      </nav>

      {users.length ? (
        <>
          <ul className="card divide-y divide-line px-4">
            {users.map((u) => {
              const day = last.get(u.id);
              return <UserRow key={u.id} u={u} note={day ? `Охирин фаъолият: ${formatISODateTj(day)}` : `Сабт: ${formatDateTj(new Date(u.created_at))}`} />;
            })}
          </ul>
          <div className="flex items-center justify-between gap-3">
            {page > 1 ? <Link href={url({ page: page - 1 })} className={buttonClass("secondary", "w-auto")}>Пештар</Link> : <span />}
            <p className="text-sm text-fg-muted">{(page - 1) * PAGE + 1}–{(page - 1) * PAGE + users.length} аз {total}</p>
            {page * PAGE < total ? <Link href={url({ page: page + 1 })} className={buttonClass("secondary", "w-auto")}>Баъдӣ</Link> : <span />}
          </div>
        </>
      ) : (
        <p className="card p-4 text-fg-muted">{q ? "Ёфт нашуд. Танҳо насаб ё 4 рақами охири телефонро нависед." : tab === "blocked" ? "Аккаунти баста нест." : "Ҳоло касе нест."}</p>
      )}
    </div>
  );
}
