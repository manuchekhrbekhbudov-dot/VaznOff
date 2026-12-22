import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { createClient } from "@/lib/supabase/server";
import { EQUIPMENT_LABEL, LEVEL_LABEL, PAIN_LABEL } from "@/lib/labels";
import { MUSCLE_LABEL } from "@/lib/training/labels";
import { Alert, Card } from "@/components/ui";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { ExerciseCoach } from "./ExerciseCoach";
import { FigureZoom } from "@/components/FigureZoom";
import { techniqueSteps } from "@/lib/training/technique";

/** «Фоидааш» — аз гурӯҳи мушак ва намуди машқ (маълумоти база), на аз худ */
const BENEFIT_BY_MUSCLE: Record<string, string> = {
  legs: "Пойҳо ва сурунро қавӣ мекунад",
  chest: "Сина ва дастҳоро қавӣ мекунад",
  back: "Пуштро қавӣ мекунад ва қоматро рост нигоҳ медорад",
  shoulders: "Китфҳоро қавӣ мекунад",
  arms: "Дастҳоро қавӣ мекунад",
  core: "Шикам ва камарро мустаҳкам мекунад",
  full_body: "Тамоми баданро ба кор меандозад",
};
const BENEFIT_BY_CATEGORY: Record<string, string> = {
  cardio: "Дилро қавӣ мекунад ва калория месӯзонад",
  hiit: "Дар вақти кам калорияи бисёр месӯзонад",
};
const HOLD_SLUGS = new Set(["plank", "side_plank", "wall_sit"]);


export async function generateMetadata({ params }: PageProps<"/exercises/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("exercises").select("name_tj").eq("slug", slug).maybeSingle();
  return { title: data?.name_tj ?? "Машқ" };
}

export default async function ExercisePage({ params }: PageProps<"/exercises/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const supabase = await createClient();
  const { data: e } = await supabase.from("exercises").select("*").eq("slug", slug).eq("active", true).maybeSingle();
  if (!e) notFound();
  const lib = await getLibrary();
  const subs = lib.substitutes.filter((s) => s.exercise_id === e.id)
    .map((s) => ({ ...s, ex: lib.exercises.find((x) => x.id === s.substitute_id) }))
    .filter((s) => s.ex);

  // Давр ва такрор: аз барномаи имрӯзи мизоҷ, агар ин машқ дар он бошад
  let coach = {
    sets: e.category === "cardio" ? 1 : 3,
    reps: e.category === "cardio" ? null as string | null : HOLD_SLUGS.has(e.slug) ? "30–45 с" : e.category === "hiit" ? "40 с" : "10–15",
    rest: 60,
  };
  if (user.role === "client") {
    const state = await loadTrainingState(user.id, supabase);
    const plan = state ? await todayPlan(state) : null;
    if (plan && plan.kind !== "rest") {
      for (const sec of plan.sections) for (const it of sec.items) {
        if (it.exercise_id === e.id) coach = { sets: sec.rounds ?? it.sets ?? coach.sets, reps: it.reps, rest: it.rest_sec || coach.rest };
      }
    }
  }
  const benefit = BENEFIT_BY_CATEGORY[e.category] ?? BENEFIT_BY_MUSCLE[e.muscle_group] ?? null;
  const steps = techniqueSteps(e.technique ?? "");

  // таърихи вазнҳои худи мизоҷ
  const { data: history } = user.role === "client" && e.uses_weight
    ? await supabase.from("exercise_logs").select("log_date, weight_kg, rating")
        .eq("client_id", user.id).eq("exercise_id", e.id).order("log_date", { ascending: false }).limit(10)
    : { data: null };

  return (
    <div className="space-y-4">
      <Link href="/exercises" className="tap text-sm font-semibold text-brand-ink underline">← Ҳамаи машқҳо</Link>
      <div>
        <h1 className="text-2xl font-extrabold">{e.name_tj}</h1>
        {e.name_alt && <p className="text-fg-subtle">{e.name_alt}</p>}
      </div>
      <ExerciseCoach sets={coach.sets} reps={coach.reps} restSec={coach.rest} storeKey={`coach:${e.slug}`}>
        {e.video_url ? (
          <video src={e.video_url} controls playsInline preload="metadata" className="w-full rounded-2xl bg-black" />
        ) : e.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={e.image_url} alt={e.name_tj} className="w-full rounded-2xl" />
        ) : hasExerciseFigure(e.slug) ? (
          <figure className="space-y-1">
            <FigureZoom slug={e.slug} title={e.name_tj} steps={steps} className="w-full rounded-3xl">
              <ExerciseFigure slug={e.slug} label={`Намунаи машқ: ${e.name_tj} — аз ҳолати аввал то охир`}
                className="fig-comic aspect-[4/3] w-full rounded-3xl p-2 ring-1 ring-line" />
            </FigureZoom>
            <figcaption className="text-center text-xs text-fg-subtle">Намунаи ҳаракат (расми нақшавӣ). Видео ҳоло нест — админ илова мекунад.</figcaption>
          </figure>
        ) : (
          <div className="rounded-2xl bg-muted p-6 text-center text-sm text-fg-subtle">Видео ва акс ҳоло нест — админ илова мекунад</div>
        )}
      </ExerciseCoach>

      <Card className="space-y-3">
        {benefit && (
          <div className="ex-benefit">
            <span className="wk-sec-ico is-main" aria-hidden="true">💪</span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-ink">Фоидааш</p>
              <p className="font-bold leading-snug">{benefit}</p>
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-1.5">
          <span className="ex-chip">{EQUIPMENT_LABEL[e.equipment]}</span>
          <span className="ex-chip">{LEVEL_LABEL[e.level]}</span>
          <span className="ex-chip">{MUSCLE_LABEL[e.muscle_group]}</span>
        </div>
        {e.stresses.map((pa) => {
          const alt = subs.find((x) => x.pain === pa);
          return (
            <p key={pa} className="rounded-2xl bg-warn-soft px-3 py-2 text-sm text-warn-ink ring-1 ring-warn-line">
              <span aria-hidden="true">⚠️ </span>
              {alt ? `Агар ${PAIN_LABEL[pa].toLowerCase()} дард кунад, ба ҷояш иҷро кунед:` : `Агар ${PAIN_LABEL[pa].toLowerCase()} дард кунад, ин машқро иҷро накунед.`}
              {alt && <> <Link href={`/exercises/${alt.ex!.slug}`} className="font-bold underline">{alt.ex!.name_tj}</Link></>}
            </p>
          );
        })}
        {e.high_impact && <Alert tone="warn">Машқи ҷаҳишдор — дар барномаи сабук дода намешавад.</Alert>}
      </Card>

      <Card className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><span aria-hidden="true">📋</span> Чӣ тавр машқ кунем</h2>
        <ol className="wk-steps">
          {steps.map((t, i) => <li key={i} className="!text-base !text-fg">{t}</li>)}
        </ol>
      </Card>
      {subs.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Машқҳои ивазкунанда</h2>
          <ul className="space-y-1">
            {subs.map((s) => (
              <li key={s.substitute_id + String(s.pain)}>
                <Link href={`/exercises/${s.ex!.slug}`} className="tap font-semibold text-brand-ink underline">{s.ex!.name_tj}</Link>
                <span className="text-sm text-fg-muted"> — {s.pain ? `ҳангоми дарди ${PAIN_LABEL[s.pain].toLowerCase()}` : "ивази умумӣ"}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {history && history.length > 0 && (
        <Card className="space-y-2">
          <h2 className="text-lg font-bold">Вазнҳои шумо</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {history.map((h) => (
              <li key={h.log_date} className="flex justify-between py-1.5">
                <span>{h.log_date.split("-").reverse().join(".")}</span>
                <span className="font-semibold">{h.weight_kg ?? "—"} кг</span>
                <span className="text-fg-subtle">{h.rating === "easy" ? "Осон" : h.rating === "hard" ? "Душвор" : h.rating === "ok" ? "Мӯътадил" : ""}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
