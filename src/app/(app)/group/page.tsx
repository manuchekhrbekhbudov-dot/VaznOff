import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert, Card } from "@/components/ui";
import { IconUsers } from "@/components/icons";
import { Leaderboard, type LeaderRow } from "@/components/Leaderboard";
import { JoinForm, LeaveButton, RatingToggle } from "./GroupClient";

export const metadata = { title: "Гурӯҳ" };

export default async function GroupPage({ searchParams }: PageProps<"/group">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const raw = (await searchParams).code;
  const code = (typeof raw === "string" ? raw : "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);

  const { data: member } = await supabase.from("group_members")
    .select("group_id, show_in_rating, group:trainer_groups(id, name, description, archived_at, trainer_id)")
    .eq("client_id", user.id).maybeSingle();

  if (!member?.group) {
    const { data: preview } = code.length === 6
      ? await supabase.rpc("find_group_by_code", { p_code: code })
      : { data: null };
    const g = preview?.[0];
    return (
      <div className="space-y-5">
        <section className="hero-brand rise-in rounded-3xl p-5">
          <span className="chip-on-brand">👥 Гурӯҳ</span>
          <h1 className="mt-2 text-2xl font-extrabold">Бо дигарон якҷоя машқ кунед</h1>
          <p className="muted-on-brand mt-1 text-sm">Тренератон рамзи гурӯҳро медиҳад. Ҳамроҳ шавед, тренер пешрафти шуморо мебинад ва дар рейтинги гурӯҳ рақобат мекунед.</p>
        </section>
        {g && (
          <Alert tone="success" title={`Гурӯҳ: ${g.name}`}>
            Тренер: {g.trainer_name} · {g.members} аъзо{g.description ? ` · ${g.description}` : ""}
          </Alert>
        )}
        {code.length === 6 && !g && <Alert tone="warn">Гурӯҳ бо рамзи {code} ёфт нашуд. Рамзро аз тренер боз пурсед.</Alert>}
        <Card><JoinForm initialCode={code} /></Card>
      </div>
    );
  }

  const group = member.group;
  const [{ data: trainer }, board] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", group.trainer_id).maybeSingle(),
    supabase.rpc("group_leaderboard", { p_group: group.id }),
  ]);
  const rows = (board.data ?? []) as LeaderRow[];
  const me = rows.findIndex((r) => r.is_me);

  return (
    <div className="space-y-5">
      <section className="hero-brand rise-in rounded-3xl p-5">
        <span className="chip-on-brand">👥 Гурӯҳи ман</span>
        <h1 className="mt-2 text-2xl font-extrabold">{group.name}</h1>
        {group.description && <p className="muted-on-brand mt-1 text-sm">{group.description}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          {trainer?.full_name && <span className="chip-on-brand">🧑‍🏫 {trainer.full_name}</span>}
          {me >= 0 && <span className="chip-on-brand">🏆 Ҷойи {me + 1}</span>}
          {me >= 0 && <span className="chip-on-brand">✅ {rows[me].month_done} дар ин моҳ</span>}
        </div>
      </section>

      <section className="space-y-3" aria-labelledby="r-h">
        <h2 id="r-h" className="flex items-center gap-2 text-xl font-extrabold"><IconUsers size={22} /> Рейтинги гурӯҳ</h2>
        <p className="text-sm text-fg-muted">Тренировкаҳои иҷрошуда дар ин моҳ ва ҳафта. Танҳо номи онҳое, ки розӣ шудаанд.</p>
        <Leaderboard rows={rows} viewer="client" />
      </section>

      <Card className="space-y-3">
        <RatingToggle initial={member.show_in_rating} />
        <LeaveButton />
      </Card>
    </div>
  );
}
