import type { ReactNode } from "react";
import Link from "@/components/AppLink";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getClientProfile } from "@/lib/data/client";
import { lastActivity } from "@/lib/data/admin";
import { formatPhone } from "@/lib/phone";
import { dec } from "@/lib/format";
import { LEVEL_LABEL, LOCATION_LABEL, ROLE_LABEL, formatDateTj, formatISODateTj } from "@/lib/labels";
import { todayISO } from "@/lib/health";
import { DOCTOR_FIRST, MEDICAL_LABEL } from "@/lib/safety";
import { addDays } from "@/lib/training/plan";
import { Alert, buttonClass } from "@/components/ui";
import { BackLink } from "@/components/BackLink";
import { IconPhone } from "@/components/icons";
import { UserActions } from "./UserActions";

export const metadata = { title: "Корбар — админ" };

type Fact = { label: string; value: ReactNode };
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export default async function AdminUser({ params }: PageProps<"/admin/users/[id]">) {
  await requireUser(["admin"]);
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = createAdminClient();
  const { data: u } = await db.from("profiles").select("id, full_name, phone, phone2, role, status, telegram_chat_id, created_at").eq("id", id).maybeSingle().throwOnError();
  if (!u) notFound();
  const { facts, extra } = u.role === "client" ? await clientFacts(id) : u.role === "trainer" ? await trainerFacts(id) : { facts: [], extra: null };
  facts.push(
    { label: "Telegram", value: u.telegram_chat_id ? "Пайваст" : "Пайваст нест" },
    ...(u.phone2 ? [{ label: "Рақами дуюм", value: formatPhone(u.phone2) }] : []),
    { label: "Сабти ном", value: formatDateTj(new Date(u.created_at)) },
  );

  return (
    <div className="space-y-5">
      <BackLink href="/admin/users">Корбарон</BackLink>
      <header>
        <h1 className="page-title" translate="no">{u.full_name}</h1>
        <p className="mt-1 text-fg-muted">{ROLE_LABEL[u.role]}</p>
      </header>
      {u.status === "blocked" && <Alert tone="error" title="Аккаунт баста аст">Корбар ворид шуда наметавонад. Маълумоташ нигоҳ дошта мешавад.</Alert>}
      <a href={`tel:${u.phone}`} className={buttonClass("secondary")}><IconPhone size={20} /> {formatPhone(u.phone)}</a>
      {extra}
      <dl className="card divide-y divide-line px-4 text-sm">
        {facts.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="shrink-0 text-fg-muted">{f.label}</dt>
            <dd className="min-w-0 text-right font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>
      {u.role !== "admin" && <UserActions id={u.id} name={u.full_name} phone={u.phone} blocked={u.status === "blocked"} />}
    </div>
  );
}

async function clientFacts(id: string): Promise<{ facts: Fact[]; extra: ReactNode }> {
  const db = createAdminClient();
  const [p, last, { data: link }, { data: group }, { count: done }] = await Promise.all([
    getClientProfile(id),
    lastActivity([id]),
    db.from("trainer_clients").select("trainer:profiles!trainer_clients_trainer_id_fkey(id, full_name)").eq("client_id", id).eq("status", "active").maybeSingle().throwOnError(),
    db.from("group_members").select("group:trainer_groups(name)").eq("client_id", id).maybeSingle().throwOnError(),
    db.from("workouts").select("id", { count: "exact", head: true }).eq("client_id", id).eq("status", "done").gte("workout_date", addDays(todayISO(), -29)).throwOnError(),
  ]);
  if (!p) return { facts: [], extra: <Alert tone="warn">Корбар саволномаро пур накардааст.</Alert> };
  const day = last.get(id);
  return {
    extra: p.medical.length ? <Alert tone="warn" title={DOCTOR_FIRST}>Сабаб: {p.medical.map((f) => MEDICAL_LABEL[f]).join(", ")}. Ба ӯ нақшаи камкунӣ дода намешавад.</Alert> : null,
    facts: [
      { label: "Вазн", value: `${dec(p.startKg)} → ${dec(p.currentWeight)} кг` },
      ...(p.medical.length ? [] : [{ label: "Мақсад", value: `${dec(p.goalKg)} кг` }, { label: "Нормаи рӯз", value: `${p.targets.kcal} ккал` }]),
      { label: "Қад ва синну сол", value: `${dec(Number(p.height_cm))} см, ${p.age} сола` },
      { label: "Сатҳ", value: `${LEVEL_LABEL[p.level]}, марҳилаи ${p.stage}` },
      { label: "Ҷои тренировка", value: <>{LOCATION_LABEL[p.train_location]}{p.gym?.name && <span translate="no">: {p.gym.name}</span>}</> },
      { label: "Шаҳр", value: <span data-xl="city">{p.city?.name}</span> },
      { label: "Тренер", value: link?.trainer ? <Link href={`/admin/users/${link.trainer.id}`} className="link" translate="no">{link.trainer.full_name}</Link> : "Нест" },
      ...(group?.group ? [{ label: "Гурӯҳ", value: <span translate="no">{group.group.name}</span> }] : []),
      { label: "Тренировка дар 30 рӯз", value: done ?? 0 },
      { label: "Охирин фаъолият", value: day ? formatISODateTj(day) : "Ҳоло набуд" },
    ],
  };
}

async function trainerFacts(id: string): Promise<{ facts: Fact[]; extra: ReactNode }> {
  const db = createAdminClient();
  const [{ data: tp }, { data: clients }, { count: groups }] = await Promise.all([
    db.from("trainer_profiles").select("approved, experience_years, bio, city:cities(name), gym:gyms(name)").eq("user_id", id).maybeSingle().throwOnError(),
    db.from("trainer_clients").select("client:profiles!trainer_clients_client_id_fkey(id, full_name)").eq("trainer_id", id).eq("status", "active").throwOnError(),
    db.from("trainer_groups").select("id", { count: "exact", head: true }).eq("trainer_id", id).is("archived_at", null).throwOnError(),
  ]);
  return {
    extra: tp?.bio ? <p className="text-fg-muted" translate="no">{tp.bio}</p> : null,
    facts: [
      { label: "Шаҳр", value: <span data-xl="city">{tp?.city?.name ?? "—"}</span> },
      ...(tp?.gym ? [{ label: "Зал", value: <span translate="no">{tp.gym.name}</span> }] : []),
      { label: "Таҷриба", value: `${tp?.experience_years ?? 0} сол` },
      { label: "Гурӯҳҳо", value: groups ?? 0 },
      {
        label: "Мизоҷон",
        value: clients?.length ? (
          <ul className="space-y-1.5">{clients.map(({ client }) => client && <li key={client.id}><Link href={`/admin/users/${client.id}`} className="link" translate="no">{client.full_name}</Link></li>)}</ul>
        ) : 0,
      },
    ],
  };
}
