import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { PAIN_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { STAGE_NAMES } from "@/lib/training/plan";
import { Alert, Card } from "@/components/ui";
import { WorkoutView, type SubOption } from "./WorkoutView";
import { StartButton } from "./StartButton";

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
        <Card className="space-y-2 text-center">
          <p className="text-4xl" aria-hidden="true">🚶</p>
          <p className="text-lg font-bold">{plan.message}</p>
        </Card>
        <Link href="/home" className="block text-center font-semibold text-green-700 underline">Ба саҳифаи асосӣ</Link>
      </div>
    );
  }

  const row = state.todayRow;
  const header = (
    <div className="space-y-1">
      <p className="text-sm font-semibold text-green-700">
        Марҳилаи {plan.stage} «{STAGE_NAMES[plan.stage]}» · {LEVEL_LABEL[plan.level]} · {plan.minutes} дақиқа
      </p>
      <h1 className="text-2xl font-extrabold">{plan.title}</h1>
      {plan.light && <Alert tone="warn">Барномаи сабук: бе HIIT ва ҷаҳиш. Агар дард ҳис кунед, қатъ кунед.</Alert>}
      {plan.deload && <Alert tone="info">Ҳафтаи сабук: вазни гантел 20% камтар.</Alert>}
      {plan.fatigueCut && <Alert tone="info">Дафъаи гузашта хеле хаста шудед — имрӯз тренировка 20% кӯтоҳтар.</Alert>}
    </div>
  );

  if (row?.status === "done") {
    return (
      <div className="space-y-4">
        {header}
        <Alert tone="success" title="Тренировкаи имрӯз тамом шуд ✅">Офарин! Фардо ё рӯзи тренировкаи навбатӣ бармегардем.</Alert>
        <Link href="/home" className="block text-center font-semibold text-green-700 underline">Ба саҳифаи асосӣ</Link>
      </div>
    );
  }

  if (!row?.started_at) {
    return (
      <div className="space-y-4">
        {header}
        <Card className="space-y-3">
          {plan.sections.map((s) => (
            <div key={s.key} className="border-b border-slate-100 pb-2 last:border-0">
              <p className="font-bold">{s.title} · {s.minutes} дақиқа</p>
              {s.items.length > 0 && <p className="text-sm text-slate-600">{s.items.map((i) => i.name).join(", ")}</p>}
            </div>
          ))}
        </Card>
        <StartButton />
      </div>
    );
  }

  // тренировка рафта истодааст
  const [{ data: logs }, lib] = await Promise.all([
    supabase.from("exercise_logs").select("exercise_id, rating, weight_kg").eq("workout_id", row.id),
    getLibrary(),
  ]);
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
      <WorkoutView workoutId={row.id} sections={plan.sections} logged={logged} subs={subs} testWeek={state.weightTestActive} />
    </div>
  );
}
