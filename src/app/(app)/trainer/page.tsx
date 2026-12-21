import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert, Card } from "@/components/ui";
import { IconArrowRight, IconUsers } from "@/components/icons";
import { WEEKDAYS, givenName } from "@/lib/labels";
import { round1, todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { RespondButtons } from "./ClientForms";
import { NotificationItem } from "../home/HomeActions";
import { GroupForm } from "./GroupForms";

export const metadata = { title: "Тренер" };

export default async function TrainerHome() {
  const user = await requireUser(["trainer"]);
  const supabase = await createClient();
  const [{ data: tp }, { data: notes }, { data: groups }, { data: requests }, { data: links }] = await Promise.all([
    supabase.from("trainer_profiles")
      .select("approved, invite_code, experience_years, city:cities(name), gym:gyms(name)")
      .eq("user_id", user.id).single(),
    supabase.from("notifications")
      .select("id, title, body").is("read_at", null).order("created_at", { ascending: false }).limit(10),
    supabase.from("trainer_groups")
      .select("id, name, description, join_code, archived_at, members:group_members(count)")
      .eq("trainer_id", user.id).order("archived_at", { nullsFirst: true }).order("created_at", { ascending: false }),
    supabase.rpc("pending_requests_for_me"),
    supabase.from("trainer_clients").select("client_id").eq("trainer_id", user.id).eq("status", "active"),
  ]);
  const ids = (links ?? []).map((l) => l.client_id);
  const today = todayISO();
  const monday = addDays(today, 1 - isoDow(today));
  const [{ data: profs }, { data: cps }, { data: ws }, { data: wk }] = ids.length ? await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", ids).order("full_name"),
    supabase.from("client_profiles").select("user_id, goal_weight, start_weight, training_days, training_time").in("user_id", ids),
    supabase.from("effective_weights").select("client_id, weight, log_date").in("client_id", ids).order("log_date", { ascending: false }),
    supabase.from("workouts").select("client_id, workout_date, status").in("client_id", ids).gte("workout_date", monday).lte("workout_date", addDays(monday, 6)),
  ]) : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];
  const clients = (profs ?? []).map((pr) => {
    const cp = cps?.find((c) => c.user_id === pr.id);
    const w = ws?.find((x) => x.client_id === pr.id);
    return { id: pr.id, name: pr.full_name, now: w ? Number(w.weight) : cp ? Number(cp.start_weight) : null, goal: cp ? Number(cp.goal_weight) : null, cp };
  });
  // Ҷадвали ҳафта: кӣ, кай, соати чанд (танҳо дидан)
  const schedule = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
    const items = clients.filter((c) => c.cp?.training_days.includes(isoDow(d))).map((c) => {
      const row = wk?.find((x) => x.client_id === c.id && x.workout_date === d);
      const state = row?.status === "done" ? "done" : d === today ? "today" : d < today ? "missed" : "planned";
      return { id: c.id, name: c.name, time: c.cp!.training_time.slice(0, 5), state };
    }).sort((a, b) => a.time.localeCompare(b.time));
    const clash = items.some((x, i) => i > 0 && items[i - 1].time === x.time);
    return { date: d, items, clash };
  });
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
          <span className="chip-on-brand">🏃 {Math.max(totalMembers, clients.length)} мизоҷ</span>
          {tp?.city?.name && <span className="chip-on-brand">📍 <span data-xl="city">{tp.city.name}</span></span>}
        </div>
      </section>

      {(notes ?? []).map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} />)}

      {(requests ?? []).length > 0 && (
        <section aria-labelledby="req-h" className="card space-y-3 p-5">
          <h2 id="req-h" className="text-lg font-bold">Дархостҳои нав ({requests!.length})</h2>
          <ul className="divide-y divide-line">
            {requests!.map((r) => (
              <li key={r.link_id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0"><p className="font-semibold">{r.full_name}</p>{r.city && <p className="text-sm text-fg-muted">📍 <span data-xl="city">{r.city}</span></p>}</div>
                <RespondButtons linkId={r.link_id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="cl-h" className="space-y-3">
        <h2 id="cl-h" className="text-xl font-extrabold">Мизоҷони ман ({clients.length})</h2>
        {!clients.length && <Card className="text-sm text-fg-muted">Ҳоло мизоҷ надоред. Рамзи шахсии худро (дар поён) ё рамзи гурӯҳро ба мизоҷон диҳед.</Card>}
        <ul className="stagger space-y-2">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/trainer/clients/${c.id}`} className="card group flex items-center gap-3 p-4 transition duration-300 ease-premium hover:-translate-y-0.5 active:scale-[.98]">
                <span className="icon-tile shrink-0 text-sm font-black">{c.name.slice(0, 1)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{c.name}</p>
                  <p className="text-sm text-fg-muted">{c.now != null ? `${round1(c.now)} кг` : "—"}{c.goal != null ? ` → ${c.goal} кг` : ""}</p>
                </div>
                <IconArrowRight size={20} className="text-fg-subtle transition group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {clients.length > 0 && (
        <section aria-labelledby="cal-h" className="card space-y-3 p-5">
          <h2 id="cal-h" className="text-lg font-bold">Ҷадвали ҳафта</h2>
          <ol className="space-y-2">
            {schedule.map((d) => (
              <li key={d.date} className={`rounded-2xl p-3 ${d.date === today ? "bg-brand-soft ring-1 ring-brand-line" : "bg-muted/60"}`}>
                <p className="text-sm font-bold">{WEEKDAYS[isoDow(d.date) - 1].long}{d.date === today ? " · имрӯз" : ""}</p>
                {d.clash && <p className="text-xs font-semibold text-warn-ink">⚠️ Ду мизоҷ дар як вақт</p>}
                {d.items.length ? (
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {d.items.map((x) => (
                      <li key={x.id}>
                        <Link href={`/trainer/clients/${x.id}`} className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-semibold ring-1 ${x.state === "done" ? "bg-brand-soft text-brand-ink ring-brand-line" : x.state === "today" ? "bg-warn-soft text-warn-ink ring-warn-line" : x.state === "missed" ? "bg-danger-soft text-danger-ink ring-danger-line" : "bg-surface ring-line"}`}>
                          {x.time} · {x.name.split(" ")[0]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-xs text-fg-subtle">Тренировка нест</p>}
              </li>
            ))}
          </ol>
          <p className="text-xs text-fg-subtle">🟩 иҷро шуд · 🟨 имрӯз · 🟥 иҷро нашуд</p>
        </section>
      )}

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
        <p><span data-xl="city">{tp?.city?.name ?? "Шаҳр нишон дода нашудааст"}</span>{tp?.gym?.name ? ` · ${tp.gym.name}` : ""} · таҷриба {tp?.experience_years} сол</p>
        <p>Рамзи шахсии тренер: <span className="font-mono font-bold tracking-widest text-fg">{tp?.invite_code}</span></p>
        <p>Мизоҷ дар «Профил» → «Тренер дорам» ин рамзро ворид мекунад ва шумо дархостро қабул мекунед.</p>
      </Card>
    </div>
  );
}
