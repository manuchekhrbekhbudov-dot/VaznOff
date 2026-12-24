import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { PAIN_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { availableEquipment, isSafeFor, isoDow, STAGE_NAMES, weekKinds, type DayKind, type DayPlan } from "@/lib/training/plan";
import { itemLine } from "@/lib/training/text";
import { techniqueSteps } from "@/lib/training/technique";
import { EMERGENCY_NUMBER } from "@/lib/safety";
import { Alert, buttonClass } from "@/components/ui";
import { DoctorFirst } from "@/components/DoctorFirst";
import { HealthQuestions } from "@/components/HealthQuestions";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import type { ExerciseText } from "@/components/ExerciseInfo";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { SectionIcon } from "@/components/SectionIcon";
import { IconArrowRight, IconCheck, IconPhone } from "@/components/icons";
import { WorkoutView, type SubOption } from "./WorkoutView";
import { StartButton } from "./StartButton";

export const metadata = { title: "Тренировкаи имрӯз" };

type Workout = Extract<DayPlan, { kind: "workout" }>;
const NEXT_KIND: Record<DayKind, string> = { strength: "Пагоҳ рӯзи қувва.", cardio: "Пагоҳ рӯзи кардио.", rest: "Пагоҳ истироҳати фаъол." };

export default async function WorkoutPage() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const state = await loadTrainingState(user.id, supabase);
  if (!state) redirect("/profile");

  if (state.askHealth) return <div className="space-y-4"><h1 className="page-title">Тренировка</h1><HealthQuestions /></div>;
  if (state.medical.length) {
    return (
      <div className="space-y-4">
        <h1 className="page-title">Тренировка</h1>
        <DoctorFirst flags={state.medical} what="workout" />
      </div>
    );
  }
  const plan = await todayPlan(state);
  const tomorrow = weekKinds(state.cp.training_days, state.cp.stage)[(isoDow(state.today) % 7) + 1];

  if (plan.kind === "rest" && plan.stopped) {
    return (
      <div className="space-y-4">
        <h1 className="page-title">Тренировка қатъ шуд</h1>
        <p className="text-lg">{plan.message}</p>
        <p>Агар <b>сина дард кунад, сар чарх занад ё нафас нарасад</b>, ҳозир ба ёрии таъҷилӣ занг занед.</p>
        <a href={`tel:${EMERGENCY_NUMBER}`} className={buttonClass("danger", "min-h-14 text-lg")}><IconPhone size={22} /> Занг ба {EMERGENCY_NUMBER}</a>
        <Link href="/home" className={buttonClass("secondary")}>Ба «Имрӯз»</Link>
      </div>
    );
  }
  if (plan.kind === "rest") {
    return (
      <div className="space-y-4">
        <h1 className="page-title">Имрӯз истироҳат</h1>
        <PauseOffscreen><ExerciseFigure slug="brisk_walk" label="" className="fig-comic aspect-[16/11] w-full overflow-hidden rounded-[20px] p-2" /></PauseOffscreen>
        <p className="text-lg">{plan.message}. {NEXT_KIND[tomorrow]}</p>
        <Link href="/exercises?g=warm" className={buttonClass("secondary")}>Ҳаракатҳои кашиш <IconArrowRight size={20} /></Link>
      </div>
    );
  }

  const row = state.todayRow;
  if (row?.status === "done") {
    return (
      <div className="space-y-5 pt-6 text-center">
        <span className="medal-pop mx-auto grid h-24 w-24 place-items-center rounded-full bg-brand-strong text-white"><IconCheck size={56} strokeWidth={2.6} /></span>
        <div className="space-y-1">
          <h1 className="page-title">Тренировкаи имрӯз тамом шуд</h1>
          <p className="text-fg-muted">{plan.title}, {plan.minutes} дақиқа{plan.kcal ? `, ≈ ${plan.kcal} ккал` : ""}. {NEXT_KIND[tomorrow]}</p>
        </div>
        <Link href="/home" className={buttonClass("primary", "min-h-14 text-lg")}>Ба «Имрӯз»</Link>
      </div>
    );
  }

  const notes = (
    <>
      {plan.light && <Alert tone="warn">Барномаи сабук: бе HIIT ва ҷаҳиш. Агар дард ҳис кунед, қатъ кунед.</Alert>}
      {!plan.light && plan.no_jump && <Alert tone="info">Бе ҷаҳиш, берпи ва ресмон: барои зону ва миёни шумо ҳамин безарар аст.</Alert>}
      {plan.deload && <Alert tone="info">Ҳафтаи сабук: вазни гантел 20% камтар.</Alert>}
      {plan.fatigueCut && <Alert tone="info">Дафъаи гузашта хеле хаста шудед, бинобар ин тренировкаи имрӯз 20% кӯтоҳтар аст.</Alert>}
    </>
  );

  if (!row?.started_at) return <Preview plan={plan} notes={notes} />;

  // тренировка рафта истодааст
  const [{ data: logs }, lib] = await Promise.all([
    supabase.from("exercise_logs").select("exercise_id, rating, weight_kg").eq("workout_id", row.id),
    getLibrary(),
  ]);
  const logged = Object.fromEntries((logs ?? []).map((l) => [l.exercise_id, { rating: l.rating, weight: l.weight_kg == null ? null : Number(l.weight_kg) }]));
  const byId = new Map(lib.exercises.map((e) => [e.id, e]));
  const items = plan.sections.flatMap((s) => s.items);
  const inPlan = new Set(items.map((i) => i.exercise_id));
  const equip = availableEquipment(state.profile);
  const subs: Record<number, SubOption[]> = {};
  const info: Record<number, ExerciseText> = {};
  for (const i of items) {
    // танҳо машқҳое, ки барои ҳамин одам безарар ҳастанд ва асбобашон ҳаст
    subs[i.exercise_id] = lib.substitutes.filter((x) => x.exercise_id === i.exercise_id && !inPlan.has(x.substitute_id)).flatMap((x) => {
      const e = byId.get(x.substitute_id);
      return e && isSafeFor(state.profile, e) && equip.has(e.equipment) ? [{ id: e.id, name: e.name_tj, pain: x.pain ? PAIN_LABEL[x.pain].toLowerCase() : null }] : [];
    }).filter((x, n, all) => all.findIndex((y) => y.id === x.id) === n);
    const e = byId.get(i.exercise_id);
    info[i.exercise_id] = {
      steps: techniqueSteps(e?.technique), muscles: e?.muscles ?? null, mistake: e?.mistake ?? null, easy: e?.easy_variant ?? null, home: e?.home_variant ?? null,
    };
  }

  return (
    <div className="space-y-4">
      <h1 className="page-title">{plan.title}</h1>
      <WorkoutView workoutId={row.id} sections={plan.sections} logged={logged} subs={subs} testWeek={state.weightTestActive} info={info} />
    </div>
  );
}

/** Нақша пеш аз оғоз: ҳамаи қисмҳо, машқҳо бо расм, сет × такрор ва ≈ ккал */
function Preview({ plan, notes }: { plan: Workout; notes: React.ReactNode }) {
  return (
    <div className="space-y-4">
      <header className="hero-green on-green p-5">
        <h1 className="page-title">{plan.title}</h1>
        <p className="mt-1 text-fg-muted">Марҳилаи {plan.stage} «{STAGE_NAMES[plan.stage]}», {LEVEL_LABEL[plan.level].toLowerCase()}</p>
        <p className="mt-3 flex flex-wrap gap-1.5">
          <span className="chip">{plan.minutes} дақиқа</span>
          <span className="chip">{plan.sections.reduce((n, s) => n + s.items.length, 0)} машқ</span>
          {plan.kcal != null && <span className="chip chip-energy">≈ {plan.kcal} ккал</span>}
        </p>
      </header>
      {notes}
      <ol className="space-y-3">
        {plan.sections.map((s) => (
          <li key={s.key} className="card px-4 py-3">
            <div className="flex items-center gap-2.5">
              <SectionIcon section={s.key} size={22} />
              <h2 className="min-w-0 flex-1 font-semibold">{s.title} · {s.minutes} дақиқа</h2>
              {s.kcal != null && <span className="text-sm font-semibold text-energy-ink">≈ {s.kcal} ккал</span>}
            </div>
            {s.items.length > 0 && (
              <ul className="mt-2 divide-y divide-line">
                {s.items.map((i) => (
                  <li key={i.exercise_id}>
                    <Link href={`/exercises/${i.slug}`} className="flex items-center gap-3 py-2">
                      <ExerciseThumb slug={i.slug} image={i.image_url} />
                      <span className="min-w-0 flex-1">
                        <b className="block font-semibold leading-snug">{i.name}</b>
                        <span className="block text-sm text-fg-muted">{itemLine(i, s)}</span>
                        {i.replaced_from && <span className="block text-sm text-warn-ink">Ба ҷои «{i.replaced_from}»</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
      <p className="text-sm text-fg-muted">
        ≈ ккал танҳо вақти корро ҳисоб мекунад, бе истироҳат. <Link href="/sources" className="link">Аз куҷо ин рақамҳо?</Link>
      </p>
      <p className="text-sm text-fg-muted">Агар сина дард кунад, сар чарх занад ё нафас нарасад: машқро қатъ кунед ва ба <a href={`tel:${EMERGENCY_NUMBER}`} className="link">{EMERGENCY_NUMBER}</a> занг занед.</p>
      <div className="main-action"><StartButton /></div>
    </div>
  );
}
