import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { formatISODateTj } from "@/lib/labels";
import { dec } from "@/lib/format";
import { Alert } from "@/components/ui";
import { Leaderboard, type LeaderRow } from "@/components/Leaderboard";
import { ArchiveButton, CopyButton, GroupForm, RemoveMemberButton } from "../../GroupForms";
import { BackLink } from "@/components/BackLink";

export const metadata = { title: "Гурӯҳ" };

export default async function TrainerGroupPage({ params }: PageProps<"/trainer/groups/[id]">) {
  const user = await requireUser(["trainer"]);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const supabase = await createClient();
  const { data: g } = await supabase.from("trainer_groups")
    .select("id, name, description, join_code, archived_at")
    .eq("id", id).eq("trainer_id", user.id).maybeSingle();
  if (!g) notFound();

  const today = todayISO();
  const weekStart = addDays(today, 1 - isoDow(today));
  const { data: memberRows } = await supabase.from("group_members")
    .select("client_id, show_in_rating, joined_at").eq("group_id", id).order("joined_at");
  const ids = (memberRows ?? []).map((m) => m.client_id);

  const [{ data: profiles }, { data: cps }, { data: weights }, { data: workouts }, { data: lastDone }, board] = await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", ids),
    supabase.from("client_profiles").select("user_id, start_weight, goal_weight, training_days").in("user_id", ids),
    supabase.from("effective_weights").select("client_id, log_date, weight").in("client_id", ids)
      .order("log_date", { ascending: false }),
    supabase.from("workouts").select("client_id").in("client_id", ids).eq("status", "done")
      .gte("workout_date", weekStart).lte("workout_date", today),
    supabase.from("workouts").select("client_id, workout_date").in("client_id", ids).eq("status", "done")
      .order("workout_date", { ascending: false }).limit(500),
    supabase.rpc("group_leaderboard", { p_group: id }),
  ]);

  const host = (await headers()).get("host");
  const proto = host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https";
  const link = `${proto}://${host}/group?code=${g.join_code}`;

  const members = (memberRows ?? []).map((m) => {
    const p = profiles?.find((x) => x.id === m.client_id);
    const cp = cps?.find((x) => x.user_id === m.client_id);
    const current = weights?.find((w) => w.client_id === m.client_id);
    const week = (workouts ?? []).filter((w) => w.client_id === m.client_id);
    const last = lastDone?.find((w) => w.client_id === m.client_id);
    const start = cp ? Number(cp.start_weight) : null;
    const now = current?.weight != null ? Number(current.weight) : null;
    return {
      id: m.client_id,
      name: p?.full_name ?? "–",
      done: week.length,
      planned: cp?.training_days?.length ?? 0,
      last: last?.workout_date ?? null,
      start, now,
      goal: cp ? Number(cp.goal_weight) : null,
      diff: start != null && now != null ? Math.round((now - start) * 10) / 10 : null,
    };
  });

  return (
    <div className="space-y-6">
      <BackLink href="/trainer">Гурӯҳҳои ман</BackLink>

      <div>
        <h1 className="page-title">{g.name}</h1>
        {g.description && <p className="mt-1 text-fg-muted">{g.description}</p>}
      </div>
      {g.archived_at
        ? <Alert tone="info" title="Гурӯҳ дар бойгонӣ аст">Мизоҷони нав ҳамроҳ шуда наметавонанд, аъзо мемонанд.</Alert>
        : (
          <section aria-labelledby="c-h" className="card space-y-3 p-4 min-[400px]:p-5">
            <h2 id="c-h" className="text-sm font-semibold text-fg-muted">Рамзи ҳамроҳшавӣ</h2>
            <p className="font-mono text-4xl font-extrabold tracking-[0.24em]" data-testid="join-code">{g.join_code}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={g.join_code} label="Нусхаи рамз" />
              <CopyButton text={link} label="Нусхаи пайванд" />
            </div>
          </section>
        )}

      <section className="space-y-3" aria-labelledby="m-h">
        <h2 id="m-h" className="sec-title">Аъзо ({members.length})</h2>
        {members.length === 0
          ? <p className="card p-4 text-sm text-fg-muted">Ҳоло касе ҳамроҳ нашудааст. Рамзро ба мизоҷон диҳед: онҳо дар «Гурӯҳ» рамзро ворид мекунанд.</p>
          : (
            <ul className="card divide-y divide-line px-4">
              {members.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2 py-3">
                  <Link href={`/trainer/clients/${m.id}`} className="min-w-0 flex-1 text-sm text-fg-muted">
                    <b className="block truncate text-base font-semibold text-fg">{m.name}</b>
                    <span className="block">Ин ҳафта: <b className="text-fg">{m.done} аз {m.planned}</b> тренировка</span>
                    <span className="block">Вазн: <b className="text-fg">{m.now == null && m.start == null ? "–" : dec(m.now ?? m.start!)} кг</b>{m.diff ? ` (${m.diff > 0 ? "+" : "−"}${dec(Math.abs(m.diff))})` : ""}{m.goal != null && `, мақсад ${dec(m.goal)} кг`}</span>
                    <span className="block">Охирин тренировка: {m.last ? formatISODateTj(m.last) : "ҳоло нест"}</span>
                  </Link>
                  <RemoveMemberButton groupId={id} clientId={m.id} name={m.name} />
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className="space-y-3" aria-labelledby="r-h">
        <h2 id="r-h" className="sec-title">Рейтинг</h2>
        <p className="text-sm text-fg-muted">Аз рӯи тренировкаҳои иҷрошуда. Мизоҷон танҳо номи онҳоеро мебинанд, ки розӣ шудаанд. Вазн дар рейтинг нест.</p>
        <Leaderboard rows={(board.data ?? []) as LeaderRow[]} viewer="trainer" />
      </section>

      <section className="card space-y-3 p-4 min-[400px]:p-5" aria-labelledby="s-h">
        <h2 id="s-h" className="sec-title">Танзимоти гурӯҳ</h2>
        <GroupForm group={{ id: g.id, name: g.name, description: g.description }} />
        <ArchiveButton id={g.id} archived={!!g.archived_at} />
      </section>
    </div>
  );
}
