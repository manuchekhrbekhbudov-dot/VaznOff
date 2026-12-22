import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui";
import { MARK_LABEL } from "@/components/day-mark";
import { IconAlert, IconCheck, IconChevron, IconUsers } from "@/components/icons";
import { WEEKDAYS, formatISODateTj, givenName } from "@/lib/labels";
import { dec, noEmoji } from "@/lib/format";
import { todayISO } from "@/lib/health";
import { medicalFlags, minGoalKg } from "@/lib/safety";
import { keepOf } from "@/lib/keep";
import { scalePercent } from "@/lib/scale";
import { addDays, daysBetween, isoDow } from "@/lib/training/plan";
import { DONE_OR_STOPPED, dayMark, type DayMark } from "@/lib/training/progress";
import { RespondButtons } from "./ClientForms";
import { NotificationItem } from "../home/HomeActions";
import { GroupForm } from "./GroupForms";

export const metadata = { title: "Тренер" };

type Slot = { id: string; name: string; time: string; mark: DayMark };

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
    supabase.from("client_profiles").select("*").in("user_id", ids),
    supabase.from("effective_weights").select("client_id, weight, log_date").in("client_id", ids).order("log_date", { ascending: false }),
    supabase.from("workouts").select("client_id, workout_date, status").in("client_id", ids).or(DONE_OR_STOPPED).gte("workout_date", monday).lte("workout_date", addDays(monday, 6)),
  ]) : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const clients = (profs ?? []).flatMap((pr) => {
    const cp = cps?.find((c) => c.user_id === pr.id);
    if (!cp) return [];
    const w = ws?.find((x) => x.client_id === pr.id);
    const start = Number(cp.start_weight), now = w ? Number(w.weight) : start;
    const goal = Math.max(Number(cp.goal_weight), minGoalKg(Number(cp.height_cm)));
    const startDate = cp.created_at.slice(0, 10);
    const mine = (wk ?? []).filter((x) => x.client_id === pr.id);
    const doneDates = mine.filter((x) => x.status === "done").map((x) => x.workout_date);
    const stoppedDates = mine.filter((x) => x.status !== "done").map((x) => x.workout_date);
    const medical = medicalFlags(cp).length > 0;
    const points = (ws ?? []).filter((x) => x.client_id === pr.id && x.log_date).map((x) => ({ date: x.log_date!, kg: Number(x.weight) })).reverse();
    const silent = daysBetween(w?.log_date ?? startDate, today) > 14;
    return [{
      id: pr.id, name: pr.full_name, cp, start, now, goal, doneDates, stoppedDates, startDate, medical,
      keeping: !medical && !!keepOf(points, goal, start).since,
      flag: medical ? "Аввал ба духтур" : silent ? "2 ҳафта вазн навишта нашудааст" : null,
    }];
  });

  // Ҷадвали ҳафта: кӣ, кай, соати чанд (танҳо дидан)
  const schedule = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((date) => {
    const items: Slot[] = clients.filter((c) => !c.medical && c.cp.training_days.includes(isoDow(date))).map((c) => ({
      id: c.id, name: c.name, time: c.cp.training_time.slice(0, 5),
      mark: dayMark(date, { today, days: c.cp.training_days, doneDates: c.doneDates, stoppedDates: c.stoppedDates, startDate: c.startDate }).mark,
    })).sort((a, b) => a.time.localeCompare(b.time));
    return { date, items, clash: items.some((x, i) => i > 0 && items[i - 1].time === x.time) };
  });
  const now = schedule.find((d) => d.date === today)!;
  const active = (groups ?? []).filter((g) => !g.archived_at);
  const archived = (groups ?? []).filter((g) => g.archived_at);

  return (
    <div className="space-y-6">
      <header className="-mt-3 flex items-baseline justify-between gap-3">
        <h1 className="min-w-0 truncate font-display text-lg font-bold">Салом, {givenName(user.full_name)}!</h1>
        <p className="shrink-0 text-sm text-fg-muted">{WEEKDAYS[isoDow(today) - 1].long.toLowerCase()}, {formatISODateTj(today).replace(/ \d{4}$/, "")}</p>
      </header>

      {!tp?.approved && (
        <Alert tone="warn" title="Профил ҳоло тасдиқ нашудааст">
          Шумо пеш аз тағйири қоида сабти ном шудаед. Админ профили шуморо тасдиқ мекунад; то он вақт мизоҷон ба гурӯҳҳои шумо ҳамроҳ шуда наметавонанд.
        </Alert>
      )}
      {(notes ?? []).length > 0 && (
        <section aria-labelledby="nt-h" className="card px-4 py-3">
          <h2 id="nt-h" className="sec-title pt-1">Паёмҳо</h2>
          <ul className="divide-y divide-line">{notes!.map((n) => <NotificationItem key={n.id} id={n.id} title={noEmoji(n.title)} body={noEmoji(n.body ?? "")} />)}</ul>
        </section>
      )}
      {(requests ?? []).length > 0 && (
        <section aria-labelledby="req-h" className="card p-4 ring-2 ring-brand">
          <h2 id="req-h" className="sec-title">Дархостҳои нав ({requests!.length})</h2>
          <ul className="divide-y divide-line">
            {requests!.map((r) => (
              <li key={r.link_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <p className="min-w-0 font-semibold">{r.full_name}{r.city && <span className="block text-sm font-normal text-fg-muted" data-xl="city">{r.city}</span>}</p>
                <RespondButtons linkId={r.link_id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {clients.length > 0 && (
        <section aria-labelledby="td-h" className="space-y-3">
          <h2 id="td-h" className="sec-title">Имрӯз машқ мекунанд</h2>
          {now.items.length ? <Slots items={now.items} clash={now.clash} /> : <p className="text-sm text-fg-muted">Имрӯз ягон мизоҷ рӯзи тренировка надорад.</p>}
          <details className="group card px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
              Ҷадвали ҳафта <IconChevron size={18} className="text-fg-subtle transition-transform group-open:rotate-90" />
            </summary>
            <ol className="divide-y divide-line pb-2">
              {schedule.map((d) => (
                <li key={d.date} className="space-y-2 py-3">
                  <p className={`text-sm font-semibold ${d.date === today ? "text-brand-ink" : ""}`}>{WEEKDAYS[isoDow(d.date) - 1].long}{d.date === today ? ", имрӯз" : ""}</p>
                  {d.items.length ? <Slots items={d.items} clash={d.clash} /> : <p className="text-sm text-fg-subtle">Тренировка нест</p>}
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}

      <section aria-labelledby="cl-h" className="space-y-3">
        <h2 id="cl-h" className="sec-title">Мизоҷони ман ({clients.length})</h2>
        {!clients.length && <p className="card p-4 text-sm text-fg-muted">Ҳоло мизоҷ надоред. Рамзи шахсии худро (дар поён) ё рамзи гурӯҳро ба мизоҷон диҳед.</p>}
        {clients.length > 0 && (
          <ul className="card divide-y divide-line px-4">
            {clients.map((c) => (
              <li key={c.id}>
                <Link href={`/trainer/clients/${c.id}`} className="flex items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-3"><b className="truncate font-semibold">{c.name}</b><span className="shrink-0 text-sm text-fg-muted">{c.doneDates.length} аз {c.cp.training_days.length} машқ</span></span>
                    <span className="mt-0.5 block text-sm text-fg-muted"><b className="num text-lg text-fg">{dec(c.now)}</b> кг{c.keeping ? ", ба мақсад расид" : !c.medical && `, мақсад ${dec(c.goal)} кг`}</span>
                    {!c.medical && <span className="progress-track mt-1.5 block" aria-hidden="true"><span className="progress-fill block" style={{ width: `${scalePercent(c.start, c.now, c.goal)}%` }} /></span>}
                    {c.flag && <span className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-warn-ink"><IconAlert size={16} className="shrink-0" /> {c.flag}</span>}
                  </span>
                  <IconChevron size={18} className="shrink-0 text-fg-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="groups-h">
        <h2 id="groups-h" className="sec-title">Гурӯҳҳои ман</h2>
        {active.length === 0 && (
          <div className="card flex items-start gap-3 p-4">
            <IconUsers size={26} className="shrink-0 text-brand-ink" />
            <p className="text-sm text-fg-muted"><b className="block text-base text-fg">Ҳоло гурӯҳ надоред</b> Гурӯҳ кушоед ва рамзи онро ба мизоҷон диҳед: онҳо дар «Гурӯҳ» рамзро ворид мекунанд.</p>
          </div>
        )}
        {active.length > 0 && (
          <ul className="card divide-y divide-line px-4">
            {active.map((g) => (
              <li key={g.id}>
                <Link href={`/trainer/groups/${g.id}`} className="flex min-h-16 items-center gap-3 py-2.5">
                  <IconUsers size={24} className="shrink-0 text-brand-ink" />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{g.name}</b>
                    <span className="block text-sm text-fg-muted">{g.members?.[0]?.count ?? 0} аъзо, рамз <span className="font-mono font-bold tracking-widest text-fg">{g.join_code}</span></span>
                  </span>
                  <IconChevron size={18} className="shrink-0 text-fg-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <GroupForm />
        {archived.length > 0 && (
          <details className="text-sm">
            <summary className="tap cursor-pointer font-semibold text-fg-muted">Бойгонӣ ({archived.length})</summary>
            <ul>
              {archived.map((g) => <li key={g.id}><Link className="tap underline" href={`/trainer/groups/${g.id}`}>{g.name}</Link></li>)}
            </ul>
          </details>
        )}
      </section>

      <section aria-labelledby="code-h" className="card space-y-2 p-4 text-sm text-fg-muted">
        <h2 id="code-h" className="sec-title text-fg">Рамзи шахсии шумо</h2>
        <p className="font-mono text-2xl font-bold tracking-[0.2em] text-fg">{tp?.invite_code}</p>
        <p>Мизоҷ дар «Профил», «Тренери ман» ин рамзро ворид мекунад ва шумо дархостро қабул мекунед.</p>
        <p><span data-xl="city">{tp?.city?.name ?? "Шаҳр нишон дода нашудааст"}</span>{tp?.gym?.name ? `, ${tp.gym.name}` : ""}. Таҷриба: {tp?.experience_years} сол.</p>
      </section>
    </div>
  );
}

function Slots({ items, clash }: { items: Slot[]; clash: boolean }) {
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {items.map((x) => (
          <li key={x.id}>
            <Link href={`/trainer/clients/${x.id}`} aria-label={`${x.name}, соати ${x.time}: ${MARK_LABEL[x.mark]}`}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold ${x.mark === "done" ? "bg-brand-soft text-brand-ink" : "bg-surface text-fg ring-1 ring-line"}`}>
              {x.mark === "done" && <IconCheck size={18} strokeWidth={2.6} />}
              <span className="font-normal text-fg-muted">{x.time}</span> <span className={x.mark === "missed" ? "text-fg-muted line-through" : ""}>{givenName(x.name)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {clash && <p className="flex items-center gap-1.5 text-sm font-semibold text-warn-ink"><IconAlert size={18} className="shrink-0" /> Чанд мизоҷ дар як вақт</p>}
    </>
  );
}
