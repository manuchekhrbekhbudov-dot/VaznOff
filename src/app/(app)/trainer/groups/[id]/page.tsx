import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { formatISODateTj } from "@/lib/labels";
import { Alert, Card } from "@/components/ui";
import { Leaderboard, type LeaderRow } from "@/components/Leaderboard";
import { ArchiveButton, CopyButton, GroupForm, RemoveMemberButton } from "../../GroupForms";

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
    supabase.from("profiles").select("id, full_name, phone").in("id", ids),
    supabase.from("client_profiles").select("user_id, start_weight, goal_weight, training_days").in("user_id", ids),
    supabase.from("effective_weights").select("client_id, log_date, weight").in("client_id", ids)
      .order("log_date", { ascending: false }),
    supabase.from("workouts").select("client_id, workout_date, status").in("client_id", ids)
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
      name: p?.full_name ?? "—",
      phone: p?.phone ?? null,
      done: week.filter((w) => w.status === "done").length,
      missed: week.filter((w) => w.status === "missed").length,
      planned: cp?.training_days?.length ?? 0,
      last: last?.workout_date ?? null,
      start, now,
      goal: cp ? Number(cp.goal_weight) : null,
      diff: start != null && now != null ? Math.round((now - start) * 10) / 10 : null,
    };
  });

  return (
    <div className="space-y-5">
      <Link href="/trainer" className="tap text-sm font-semibold text-fg-muted hover:text-fg">← Гурӯҳҳои ман</Link>

      <section className="hero-brand rise-in rounded-3xl p-5">
        <p className="muted-on-brand text-sm font-semibold">{g.archived_at ? "Гурӯҳ дар бойгонӣ" : "Гурӯҳ"}</p>
        <h1 className="mt-1 text-2xl font-extrabold">{g.name}</h1>
        {g.description && <p className="muted-on-brand mt-1 text-sm">{g.description}</p>}
        <div className="mt-4 rounded-2xl bg-white/12 p-4 ring-1 ring-white/20">
          <p className="muted-on-brand text-xs font-semibold uppercase tracking-wider">Рамзи ҳамроҳшавӣ</p>
          <p className="mt-1 font-mono text-4xl font-extrabold tracking-[0.3em]" data-testid="join-code">{g.join_code}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <CopyButton text={g.join_code} label="Нусхаи рамз" />
            <CopyButton text={link} label="Нусхаи пайванд" />
          </div>
        </div>
      </section>

      {g.archived_at && <Alert tone="info">Гурӯҳ дар бойгонӣ аст: мизоҷони нав ҳамроҳ шуда наметавонанд.</Alert>}

      <section className="space-y-3" aria-labelledby="m-h">
        <h2 id="m-h" className="text-xl font-extrabold">Аъзо ({members.length})</h2>
        {members.length === 0 && (
          <Card className="text-sm text-fg-muted">Ҳоло касе ҳамроҳ нашудааст. Рамзро ба мизоҷон диҳед: онҳо дар барнома «Гурӯҳ» → рамзро ворид мекунанд.</Card>
        )}
        <ul className="stagger space-y-3">
          {members.map((m) => (
            <li key={m.id} className="card space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/trainer/clients/${m.id}`} className="tap block truncate text-lg font-bold underline-offset-4 hover:underline">{m.name} →</Link>
                  {m.phone && <a href={`tel:${m.phone}`} className="text-sm font-semibold text-brand-ink">{m.phone}</a>}
                </div>
                <RemoveMemberButton groupId={id} clientId={m.id} name={m.name} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-muted p-2">
                  <p className="text-xs text-fg-subtle">Ин ҳафта</p>
                  <p className={`text-lg font-extrabold ${m.planned && m.done >= m.planned ? "text-brand-ink" : ""}`}>{m.done}/{m.planned}</p>
                  {m.missed > 0 && <p className="text-[11px] font-semibold text-danger-ink">{m.missed} гузаронд</p>}
                </div>
                <div className="rounded-xl bg-muted p-2">
                  <p className="text-xs text-fg-subtle">Вазн</p>
                  <p className="text-lg font-extrabold">{m.now ?? m.start ?? "—"}<span className="text-xs font-semibold"> кг</span></p>
                  {m.diff != null && m.diff !== 0 && (
                    <p className={`text-[11px] font-semibold ${m.diff < 0 ? "text-brand-ink" : "text-warn-ink"}`}>{m.diff > 0 ? "+" : ""}{m.diff} кг</p>
                  )}
                </div>
                <div className="rounded-xl bg-muted p-2">
                  <p className="text-xs text-fg-subtle">Мақсад</p>
                  <p className="text-lg font-extrabold">{m.goal ?? "—"}<span className="text-xs font-semibold"> кг</span></p>
                </div>
              </div>
              <p className="text-xs text-fg-muted">
                Охирин тренировка: {m.last ? formatISODateTj(m.last) : "ҳоло нест"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="r-h">
        <h2 id="r-h" className="text-xl font-extrabold">Рейтинг 🏆</h2>
        <p className="text-sm text-fg-muted">Мизоҷон танҳо номи онҳоеро мебинанд, ки розӣ шудаанд. Вазн дар рейтинг нишон дода намешавад.</p>
        <Leaderboard rows={(board.data ?? []) as LeaderRow[]} viewer="trainer" />
      </section>

      <Card className="space-y-3">
        <h2 className="font-bold">Танзимоти гурӯҳ</h2>
        <GroupForm group={{ id: g.id, name: g.name, description: g.description }} />
        <ArchiveButton id={g.id} archived={!!g.archived_at} />
      </Card>
    </div>
  );
}
