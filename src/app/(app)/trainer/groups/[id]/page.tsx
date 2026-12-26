import Link from "@/components/AppLink";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { medicalFlags, minGoalKg } from "@/lib/safety";
import { groupMembers } from "@/lib/data/trainer";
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
  const today = todayISO();
  // гурӯҳи бегонаро RLS нишон намедиҳад: рӯйхат холӣ меояд ва саҳифа «Ёфт нашуд» мегӯяд
  const [{ data: g }, rows, board] = await Promise.all([
    supabase.from("trainer_groups").select("*").eq("id", id).eq("trainer_id", user.id).maybeSingle().throwOnError(),
    groupMembers(id, addDays(today, 1 - isoDow(today)), today),
    supabase.rpc("group_leaderboard", { p_group: id }),
  ]);
  if (!g) notFound();

  const host = (await headers()).get("host");
  const proto = host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https";
  const link = `${proto}://${host}/group?code=${g.join_code}`;

  const members = rows.map(({ client_id, client: p }) => {
    const cp = p?.cp;
    const start = cp ? Number(cp.start_weight) : null;
    const now = p?.weights[0] ? Number(p.weights[0].weight) : null;
    return {
      id: client_id,
      name: p?.full_name ?? "–",
      done: p?.week.length ?? 0,
      planned: cp?.training_days.length ?? 0,
      last: p?.last[0]?.workout_date ?? null,
      start, now,
      // ҳамон қоидаи рӯйхати мизоҷон: мақсади аз ҳад кам бардошта мешавад, бо беморӣ нишон дода намешавад
      goal: cp && !medicalFlags(cp).length ? Math.max(Number(cp.goal_weight), minGoalKg(Number(cp.height_cm))) : null,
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
                    <b className="block text-base font-semibold leading-snug text-fg [overflow-wrap:anywhere]">{m.name}</b>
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
        <GroupForm group={{ id: g.id, name: g.name, description: g.description, women_only: g.women_only }} />
        <ArchiveButton id={g.id} archived={!!g.archived_at} />
      </section>
    </div>
  );
}
