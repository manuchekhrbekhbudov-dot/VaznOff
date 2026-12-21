import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert, Card } from "@/components/ui";
import { IconArrowRight, IconUsers } from "@/components/icons";
import { givenName } from "@/lib/labels";
import { NotificationItem } from "../home/HomeActions";
import { GroupForm } from "./GroupForms";

export const metadata = { title: "Тренер" };

export default async function TrainerHome() {
  const user = await requireUser(["trainer"]);
  const supabase = await createClient();
  const [{ data: tp }, { data: notes }, { data: groups }] = await Promise.all([
    supabase.from("trainer_profiles")
      .select("approved, invite_code, experience_years, city:cities(name), gym:gyms(name)")
      .eq("user_id", user.id).single(),
    supabase.from("notifications")
      .select("id, title, body").is("read_at", null).order("created_at", { ascending: false }).limit(10),
    supabase.from("trainer_groups")
      .select("id, name, description, join_code, archived_at, members:group_members(count)")
      .eq("trainer_id", user.id).order("archived_at", { nullsFirst: true }).order("created_at", { ascending: false }),
  ]);
  const active = (groups ?? []).filter((g) => !g.archived_at);
  const archived = (groups ?? []).filter((g) => g.archived_at);
  const memberCount = (g: { members: { count: number }[] }) => g.members?.[0]?.count ?? 0;
  const totalMembers = active.reduce((s, g) => s + memberCount(g), 0);

  return (
    <div className="space-y-5">
      <section className="hero-brand rise-in rounded-3xl p-5">
        <p className="muted-on-brand text-sm font-semibold">Тренер</p>
        <h1 className="mt-1 text-2xl font-extrabold">Салом, {givenName(user.full_name)}! 👋</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip-on-brand">👥 {active.length} гурӯҳ</span>
          <span className="chip-on-brand">🏃 {totalMembers} мизоҷ</span>
          {tp?.city?.name && <span className="chip-on-brand">📍 {tp.city.name}</span>}
        </div>
      </section>

      {(notes ?? []).map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} />)}

      {!tp?.approved && (
        <Alert tone="warn" title="Профил ҳоло тасдиқ нашудааст">
          Шумо пеш аз тағйири қоида сабти ном шудаед. Админ профили шуморо тасдиқ мекунад; то он вақт мизоҷон ба гурӯҳҳои шумо ҳамроҳ шуда наметавонанд.
        </Alert>
      )}

      <section className="space-y-3" aria-labelledby="groups-h">
        <div className="flex items-center justify-between">
          <h2 id="groups-h" className="text-xl font-extrabold">Гурӯҳҳои ман</h2>
        </div>
        {active.length === 0 && (
          <Card className="space-y-2 text-center">
            <span className="icon-tile mx-auto"><IconUsers size={24} /></span>
            <p className="font-bold">Ҳоло гурӯҳ надоред</p>
            <p className="text-sm text-fg-muted">Гурӯҳ кушоед ва рамзи онро ба мизоҷон диҳед: онҳо дар барнома «Гурӯҳ» → рамзро ворид мекунанд.</p>
          </Card>
        )}
        <ul className="stagger space-y-3">
          {active.map((g) => (
            <li key={g.id}>
              <Link href={`/trainer/groups/${g.id}`}
                className="card group flex items-center gap-4 p-4 transition duration-300 ease-premium hover:-translate-y-0.5 active:scale-[.98]">
                <span className="icon-tile shrink-0"><IconUsers size={22} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-lg font-bold">{g.name}</p>
                  <p className="text-sm text-fg-muted">{memberCount(g)} аъзо · рамз <span className="font-mono font-bold tracking-widest text-fg">{g.join_code}</span></p>
                </div>
                <IconArrowRight size={20} className="text-fg-subtle transition group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
        <Card><GroupForm /></Card>
        {archived.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold text-fg-muted">Бойгонӣ ({archived.length})</summary>
            <ul className="mt-2 space-y-2">
              {archived.map((g) => (
                <li key={g.id}><Link className="underline" href={`/trainer/groups/${g.id}`}>{g.name}</Link></li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <Card className="space-y-1 text-sm text-fg-muted">
        <p>{tp?.city?.name ?? "Шаҳр нишон дода нашудааст"}{tp?.gym?.name ? ` · ${tp.gym.name}` : ""} · таҷриба {tp?.experience_years} сол</p>
        <p>Рамзи шахсии тренер: <span className="font-mono font-bold tracking-widest text-fg">{tp?.invite_code}</span></p>
      </Card>
    </div>
  );
}
