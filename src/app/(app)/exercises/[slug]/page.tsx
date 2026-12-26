import { cache } from "react";
import Link from "@/components/AppLink";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { createClient } from "@/lib/supabase/server";
import { GEAR_LABEL, LEVEL_LABEL, PAIN_LABEL } from "@/lib/labels";
import { dec, dmy } from "@/lib/format";
import { workRest } from "@/lib/clock";
import { activeSeconds, kcalOf } from "@/lib/training/energy";
import { defaultDose, isStepEachSide } from "@/lib/training/plan";
import { techniqueSteps } from "@/lib/training/technique";
import { Alert, Card } from "@/components/ui";
import { BackLink } from "@/components/BackLink";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { ExerciseInfo } from "@/components/ExerciseInfo";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { FigureZoom } from "@/components/FigureZoom";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { IconAlert, IconChevron } from "@/components/icons";
import { CardioCoach, ExerciseCoach } from "./ExerciseCoach";

const RATING = { easy: "Осон", ok: "Мӯътадил", hard: "Душвор" } as const;

/** Як бор барои сарлавҳа ва саҳифа */
const exerciseBySlug = cache(async (slug: string) => {
  const { data, error } = await (await createClient()).from("exercises").select("*").eq("slug", slug).eq("active", true).maybeSingle();
  if (error) throw new Error(`DB no answer: ${error.message}`);
  return data;
});

export async function generateMetadata({ params }: PageProps<"/exercises/[slug]">) {
  return { title: (await exerciseBySlug((await params).slug))?.name_tj ?? "Машқ" };
}

export default async function ExercisePage({ params }: PageProps<"/exercises/[slug]">) {
  const user = await requireUser();
  const { slug } = await params;
  const supabase = await createClient();
  const [e, lib, state] = await Promise.all([exerciseBySlug(slug), getLibrary(), user.role === "client" ? loadTrainingState(user.id, supabase) : null]);
  if (!e) notFound();
  const subs = lib.substitutes.filter((s) => s.exercise_id === e.id)
    .flatMap((s) => { const ex = lib.exercises.find((x) => x.id === s.substitute_id); return ex ? [{ pain: s.pain, ex }] : []; });

  // Давр ва такрор: аз барномаи имрӯзи мизоҷ, агар ин машқ дар он бошад
  let coach = defaultDose(e);
  let weightKg = 80;
  let own = false;
  if (user.role === "client") {
    if (state) { weightKg = state.profile.weight_kg; own = true; }
    const plan = state && !state.medical.length ? await todayPlan(state) : null;
    if (plan && plan.kind !== "rest") {
      for (const sec of plan.sections) for (const it of sec.items) {
        if (it.exercise_id === e.id) coach = { sets: sec.rounds ?? it.sets ?? coach.sets, reps: it.reps, rest: it.rest_sec || coach.rest };
      }
    }
  }
  const each = isStepEachSide(e, coach.reps);
  const kcal = kcalOf(e.met, weightKg, activeSeconds(coach.sets, coach.reps, each));
  const wr = workRest(coach.reps);
  // «20 дақиқа» дар як давр — як таймери баръакс
  const minutes = coach.sets === 1 && !each && /^\d+ дақиқа$/.test(coach.reps) ? parseInt(coach.reps, 10) : null;
  const unit = wr || coach.reps.endsWith(" с") ? (each && !wr ? "сония, ҳар тараф" : "сония")
    : coach.reps.endsWith(" дақиқа") ? (each ? "дақиқа, ҳар тараф" : "дақиқа") : each ? "такрор, ҳар тараф" : "такрор";
  // кашиш ва ҳаракатҳои нишаста: рақами «≈ 1 ккал» чизе намегӯяд, рости гапро менависем
  const light = e.category === "stretch" || Number(e.met) <= 1;
  const steps = techniqueSteps(e.technique);

  // таърихи вазнҳои худи мизоҷ
  const { data: history } = user.role === "client" && e.uses_weight
    ? await supabase.from("exercise_logs").select("log_date, weight_kg, rating")
        .eq("client_id", user.id).eq("exercise_id", e.id).order("log_date", { ascending: false }).limit(10).throwOnError()
    : { data: null };

  return (
    <div className="space-y-4">
      <BackLink href="/exercises">Ҳамаи машқҳо</BackLink>
      <figure className="space-y-1.5">
        {e.video_url ? <video src={e.video_url} controls playsInline preload="metadata" className="w-full rounded-[20px] bg-black" />
          // eslint-disable-next-line @next/next/no-img-element
          : e.image_url ? <img src={e.image_url} alt={e.name_tj} className="w-full rounded-[20px]" />
          : hasExerciseFigure(e.slug) ? (
            <FigureZoom slug={e.slug} title={e.name_tj} steps={steps} className="overflow-hidden rounded-[20px]">
              <PauseOffscreen>
                <ExerciseFigure slug={e.slug} label={`Намунаи машқ: ${e.name_tj} — аз ҳолати аввал то охир`} className="fig-comic aspect-[4/3] w-full p-2" />
              </PauseOffscreen>
            </FigureZoom>
          ) : <div className="rounded-[20px] bg-muted p-6 text-center text-sm text-fg-muted">Видео ва акс ҳоло нест — админ илова мекунад</div>}
        {!e.video_url && hasExerciseFigure(e.slug) && !e.image_url && (
          <figcaption className="text-sm text-fg-subtle">Расми ҳаракаткунанда. Видео ҳоло нест — админ илова мекунад.</figcaption>
        )}
      </figure>
      <header>
        <h1 className="page-title">{e.name_tj}</h1>
        {e.muscles && <p className="mt-2">{e.muscles}</p>}
        <p className="mt-3 flex flex-wrap gap-1.5">
          <span className="chip">{GEAR_LABEL[e.equipment]}</span>
          <span className="chip">{LEVEL_LABEL[e.level]}</span>
          <span className="chip">{wr ? `${coach.sets} давр × ${wr.work} с` : minutes ? coach.reps : `${coach.sets} × ${coach.reps}${each ? " ҳар тараф" : ""}`}</span>
          {coach.sets > 1 && <span className="chip">истироҳат {coach.rest === 75 ? "60–90" : wr ? wr.rest : coach.rest} сония</span>}
          {kcal != null && !light && <span className="chip chip-energy">≈ {kcal} ккал{own ? "" : " барои 80 кг"}</span>}
        </p>
        {light && <p className="mt-3 text-[15px] text-fg-muted">Ин ҳаракат калория қариб намесӯзад: он барои буғум, мушак ва ҳаракати озод муфид аст.</p>}
      </header>

      {e.stresses.map((pa) => {
        const alt = subs.find((x) => x.pain === pa);
        return (
          <p key={pa} className="flex gap-2.5 rounded-2xl bg-warn-soft px-3.5 py-3 text-[15px] text-warn-ink ring-1 ring-warn-line">
            <IconAlert size={22} className="mt-px shrink-0" />
            <span>
              {alt ? `Агар ${PAIN_LABEL[pa].toLowerCase()} дард кунад, ба ҷояш иҷро кунед:` : `Агар ${PAIN_LABEL[pa].toLowerCase()} дард кунад, ин машқро иҷро накунед.`}
              {alt && <> <Link href={`/exercises/${alt.ex.slug}`} className="font-semibold underline underline-offset-2">{alt.ex.name_tj}</Link></>}
            </span>
          </p>
        );
      })}
      {e.high_impact && <Alert tone="warn">Машқи ҷаҳишдор: барои BMI аз 30 боло, дарди зону ё миён дода намешавад.</Alert>}

      <Card className="space-y-4">
        <h2 className="sec-title">Чӣ тавр иҷро кардан</h2>
        <ExerciseInfo info={{ steps, muscles: e.muscles, mistake: e.mistake, easy: e.easy_variant, home: e.home_variant }} />
        {e.source_url && <p className="border-t border-line pt-3 text-sm text-fg-muted">Техника аз рӯи манбаи <a href={e.source_url} target="_blank" rel="noreferrer" className="link">{e.source_name ?? "Манбаъ"}</a></p>}
      </Card>

      {minutes ? <CardioCoach minutes={minutes} storeKey={`coach:${e.slug}`} /> : (
        <ExerciseCoach sets={coach.sets} reps={wr ? `${wr.work}` : coach.reps.replace(/ (с|дақиқа)$/, "")} restSec={wr ? wr.rest : coach.rest} storeKey={`coach:${e.slug}`} unit={unit} />
      )}
      {e.plan_use === "none" && <p className="text-sm text-fg-muted">Ин машқ иловагӣ аст: ба барномаи рӯзонаи шумо худкор намедарояд. Агар дард пайдо шавад, бас кунед ва ба духтур муроҷиат кунед.</p>}

      {subs.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="sec-title">Машқҳои ивазкунанда</h2>
          <ul className="card divide-y divide-line">
            {subs.map((s) => (
              <li key={`${s.ex.id}-${s.pain}`}>
                <Link href={`/exercises/${s.ex.slug}`} className="flex items-center gap-3 p-2.5 pr-3.5">
                  <ExerciseThumb slug={s.ex.slug} image={s.ex.image_url} />
                  <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{s.ex.name_tj}</b>
                    <span className="block text-sm text-fg-muted">{s.pain ? `ҳангоми дарди ${PAIN_LABEL[s.pain].toLowerCase()}` : "ивази умумӣ"}</span></span>
                  <IconChevron size={18} className="shrink-0 text-fg-subtle" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {history && history.length > 0 && (
        <Card className="space-y-2">
          <h2 className="sec-title">Вазнҳои шумо</h2>
          <ul className="divide-y divide-line text-[15px]">
            {history.map((h) => (
              <li key={h.log_date} className="flex justify-between gap-3 py-2">
                <span className="text-fg-muted">{dmy(h.log_date)}</span>
                <b className="font-semibold">{h.weight_kg == null ? "—" : `${dec(Number(h.weight_kg))} кг`}</b>
                <span className="w-20 text-right text-fg-muted">{h.rating ? RATING[h.rating] : ""}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {e.met != null && (
        <p className="text-sm text-fg-subtle">
          MET {dec(Number(e.met))}, рамзи {e.met_code}, 2024 Compendium of Physical Activities. ≈ ккал танҳо вақти корро ҳисоб мекунад. <Link href="/sources" className="link">Манбаъҳо</Link>
        </p>
      )}
    </div>
  );
}
