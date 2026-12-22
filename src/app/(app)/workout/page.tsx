import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { PAIN_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { STAGE_NAMES } from "@/lib/training/plan";
import { Alert, buttonClass } from "@/components/ui";
import { WorkoutView, type SubOption } from "./WorkoutView";
import { StartButton } from "./StartButton";
import { techniqueSteps } from "@/lib/training/technique";

const SECTION_ICON: Record<string, string> = { warmup: "🔥", main: "💪", hiit: "⚡", cardio: "🏃", cooldown: "🧘" };

export const metadata = { title: "Тренировкаи имрӯз" };

export default async function WorkoutPage() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const state = await loadTrainingState(user.id, supabase);
  if (!state) redirect("/profile");
  const plan = await todayPlan(state);

  if (plan.kind === "rest") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-extrabold">Тренировкаи имрӯз</h1>
        <section className="hero-brand rise-in space-y-3 p-6 text-center">
          <span className="wk-trophy wk-float" aria-hidden="true">🚶</span>
          <p className="text-lg font-bold">{plan.message}</p>
        </section>
        <Link href="/home" className={buttonClass("secondary")}>Ба саҳифаи асосӣ</Link>
      </div>
    );
  }

  const row = state.todayRow;
  const exerciseCount = plan.sections.reduce((n, s) => n + s.items.length, 0);
  const header = (
    <div className="space-y-3">
      <section className="hero-brand rise-in p-5">
        <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
          <span className="chip-on-brand">Марҳилаи {plan.stage} «{STAGE_NAMES[plan.stage]}»</span>
          <span className="chip-on-brand">{LEVEL_LABEL[plan.level]}</span>
          <span className="chip-on-brand"><span aria-hidden="true">⏱</span> {plan.minutes} дақиқа</span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold leading-tight">{plan.title}</h1>
        <p className="muted-on-brand mt-1 text-sm">{`${exerciseCount} машқ · ${plan.sections.length} қисм`}</p>
      </section>
      {plan.light && <Alert tone="warn">Барномаи сабук: бе HIIT ва ҷаҳиш. Агар дард ҳис кунед, қатъ кунед.</Alert>}
      {plan.deload && <Alert tone="info">Ҳафтаи сабук: вазни гантел 20% камтар.</Alert>}
      {plan.fatigueCut && <Alert tone="info">Дафъаи гузашта хеле хаста шудед — имрӯз тренировка 20% кӯтоҳтар.</Alert>}
    </div>
  );

  if (row?.status === "done") {
    return (
      <div className="space-y-4">
        {header}
        <section className="card rise-in space-y-2 p-6 text-center">
          <span className="medal-pop inline-grid h-20 w-20 place-items-center rounded-full bg-brand-soft text-4xl ring-1 ring-brand-line" aria-hidden="true">🏆</span>
          <p className="text-lg font-extrabold">Тренировкаи имрӯз тамом шуд ✅</p>
          <p className="text-sm text-fg-muted">Офарин! Фардо ё рӯзи тренировкаи навбатӣ бармегардем.</p>
        </section>
        <Link href="/home" className={buttonClass("secondary")}>Ба саҳифаи асосӣ</Link>
      </div>
    );
  }

  if (!row?.started_at) {
    return (
      <div className="space-y-4">
        {header}
        <ol className="wk-timeline stagger space-y-3">
          {plan.sections.map((s) => (
            <li key={s.key} className="card flex gap-3 p-4">
              <span className={`wk-sec-ico is-${s.key} relative z-[1]`} aria-hidden="true">{SECTION_ICON[s.key] ?? "•"}</span>
              <div className="min-w-0 flex-1 self-center">
                <p className="font-bold">{s.title} · {s.minutes} дақиқа</p>
                {s.items.length > 0 && <p className="mt-0.5 text-sm text-fg-muted">{s.items.map((i) => i.name).join(", ")}</p>}
              </div>
            </li>
          ))}
        </ol>
        <div className="sticky bottom-24 z-10">
          <StartButton icon="▶" />
        </div>
      </div>
    );
  }

  // тренировка рафта истодааст
  const planIds = plan.sections.flatMap((x) => x.items.map((i) => i.exercise_id));
  const [{ data: logs }, lib, { data: tech }] = await Promise.all([
    supabase.from("exercise_logs").select("exercise_id, rating, weight_kg").eq("workout_id", row.id),
    getLibrary(),
    supabase.from("exercises").select("id, technique").in("id", planIds.length ? planIds : [0]),
  ]);
  const techniques = Object.fromEntries((tech ?? []).map((t) => [t.id, techniqueSteps(t.technique)]));
  const logged = Object.fromEntries((logs ?? []).map((l) => [l.exercise_id, { rating: l.rating, weight: l.weight_kg == null ? null : Number(l.weight_kg) }]));
  const names = new Map(lib.exercises.map((e) => [e.id, e.name_tj]));
  const subs: Record<number, SubOption[]> = {};
  for (const s of plan.sections) for (const i of s.items) {
    subs[i.exercise_id] = lib.substitutes
      .filter((x) => x.exercise_id === i.exercise_id && names.has(x.substitute_id))
      .map((x) => ({ id: x.substitute_id, name: names.get(x.substitute_id)!, pain: x.pain ? PAIN_LABEL[x.pain].toLowerCase() : null }));
  }

  return (
    <div className="space-y-4">
      {header}
      {state.weightTestActive && (
        <Alert tone="info" title="Ҳафтаи санҷиши вазн">
          Агар вазнро 12 маротиба бо техникаи дуруст бардошта натавонед, қайд кунед — вазн худкор 1–2 кг кам мешавад.
        </Alert>
      )}
      <WorkoutView workoutId={row.id} sections={plan.sections} logged={logged} subs={subs} testWeek={state.weightTestActive} techniques={techniques} />
    </div>
  );
}
