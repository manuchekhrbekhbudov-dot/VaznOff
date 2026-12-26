import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert } from "@/components/ui";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { Leaderboard, type LeaderRow } from "@/components/Leaderboard";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { JoinForm, LeaveButton, RatingToggle } from "./GroupClient";

export const metadata = { title: "Гурӯҳ" };

export default async function GroupPage({ searchParams }: PageProps<"/group">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const raw = (await searchParams).code;
  const code = (typeof raw === "string" ? raw : "").toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 6);

  const { data: member } = await supabase.from("group_members")
    .select("group_id, show_in_rating, group:trainer_groups(id, name, description, archived_at, trainer_id)")
    .eq("client_id", user.id).maybeSingle().throwOnError();

  if (!member?.group) {
    const { data: preview } = code.length === 6
      ? await supabase.rpc("find_group_by_code", { p_code: code })
      : { data: null };
    const g = preview?.[0];
    return (
      <div className="space-y-5">
        <PauseOffscreen className="fig-comic flex justify-center overflow-hidden rounded-[20px]">
          {["db_curl", "squat_bw", "db_shoulder_press"].map((s) => <ExerciseFigure key={s} slug={s} label="" className="-mx-5 h-36 w-1/3 min-w-[8.5rem]" />)}
        </PauseOffscreen>
        <div>
          <h1 className="page-title">Бо дигарон якҷоя машқ кунед</h1>
          <p className="mt-2 text-fg-muted">Тренератон рамзи гурӯҳро медиҳад. Ӯ пешрафти шуморо мебинад, ва дар рейтинг онҳое пешанд, ки тренировкаро бештар иҷро кардаанд.</p>
        </div>
        {g && (
          <Alert tone="success" title={g.name}>
            Тренер: {g.trainer_name}, {g.members} аъзо{g.description && <span className="block">{g.description}</span>}
          </Alert>
        )}
        {code.length === 6 && !g && <Alert tone="warn">Гурӯҳ бо рамзи {code} ёфт нашуд. Рамзро аз тренер боз пурсед.</Alert>}
        <section className="card p-4 min-[400px]:p-5"><JoinForm initialCode={code} /></section>
      </div>
    );
  }

  const group = member.group;
  const [{ data: trainer }, board] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", group.trainer_id).maybeSingle(),
    supabase.rpc("group_leaderboard", { p_group: group.id }).throwOnError(),
  ]);
  const rows = (board.data ?? []) as LeaderRow[];
  const me = rows.findIndex((r) => r.is_me);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">{group.name}</h1>
        {trainer?.full_name && <p className="mt-1 text-fg-muted">Тренер: {trainer.full_name}</p>}
        {group.description && <p className="mt-1 text-fg-muted">{group.description}</p>}
      </div>
      {me >= 0 && (
        <dl className="flex gap-8 text-sm">
          <div><dd className="num text-4xl font-extrabold leading-none">{me + 1}</dd><dt className="mt-1 text-fg-muted">ҷои шумо</dt></div>
          <div><dd className="num text-4xl font-extrabold leading-none">{rows[me].month_done}</dd><dt className="mt-1 text-fg-muted">тренировка дар ин моҳ</dt></div>
        </dl>
      )}

      <section className="space-y-3" aria-labelledby="r-h">
        <h2 id="r-h" className="sec-title">Рейтинги гурӯҳ</h2>
        <p className="text-sm text-fg-muted">Танҳо тренировкаҳои иҷрошуда ҳисоб мешаванд, на килои партофта. Номи онҳое намоён аст, ки розӣ шудаанд.</p>
        <Leaderboard rows={rows} viewer="client" />
      </section>

      <RatingToggle initial={member.show_in_rating} />
      <LeaveButton />
    </div>
  );
}
