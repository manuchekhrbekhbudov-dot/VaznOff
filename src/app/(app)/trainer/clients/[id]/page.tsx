import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile } from "@/lib/data/client";
import { round1, todayISO } from "@/lib/health";
import { addDays, isoDow } from "@/lib/training/plan";
import { LEVEL_LABEL, RISK_LABEL, WEEKDAYS, formatISODateTj } from "@/lib/labels";
import { formatPhone } from "@/lib/phone";
import { dailyTargets, MEAL_LABEL, type Meal } from "@/lib/nutrition";
import { goalProgress, MEASURE_KEYS, MEASURE_LABEL, measureDeltas, weightInsights } from "@/lib/progress";
import { weeklyGoalPct, bmi } from "@/lib/health";
import { Alert, Card } from "@/components/ui";
import { WeightChart } from "@/components/WeightChart";
import { CommentForm, PlanForm, RemoveClientButton, TrainerWeightForm } from "../../ClientForms";

export const metadata = { title: "Мизоҷ" };

const STATUS_STYLE = {
  done: "text-white [background:var(--brand-grad)]",
  missed: "bg-danger-soft text-danger-ink ring-1 ring-danger-line",
  today: "bg-warn-soft text-warn-ink ring-2 ring-warn-line",
  planned: "bg-surface ring-1 ring-line-strong",
  rest: "bg-muted text-fg-subtle",
} as const;

export default async function TrainerClientPage({ params }: PageProps<"/trainer/clients/[id]">) {
  const user = await requireUser(["trainer"]);
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: link } = await supabase.from("trainer_clients").select("id, created_at, responded_at")
    .eq("trainer_id", user.id).eq("client_id", id).eq("status", "active").maybeSingle();
  if (!link) notFound();

  const [p, { data: prof }] = await Promise.all([
    getClientProfile(id),
    supabase.from("profiles").select("full_name, phone").eq("id", id).single(),
  ]);
  if (!p || !prof) notFound();
  const today = todayISO();
  const from = addDays(today, -6);
  const monday = addDays(today, 1 - isoDow(today));
  const [{ data: weights }, { data: foods }, { data: ms }, { data: wk }, { data: daily }] = await Promise.all([
    supabase.from("effective_weights").select("log_date, weight").eq("client_id", id).order("log_date"),
    supabase.from("food_logs").select("id, eaten_on, meal, custom_name, grams, kcal, photo_path, trainer_comment, from_menu, food:foods(name_tj)")
      .eq("client_id", id).gte("eaten_on", from).order("eaten_on", { ascending: false }).order("created_at"),
    supabase.from("measurements").select("measured_on, waist, chest, arm, thigh, neck").eq("client_id", id).order("measured_on"),
    supabase.from("workouts").select("workout_date, status").eq("client_id", id).gte("workout_date", addDays(monday, -21)).lte("workout_date", addDays(monday, 6)),
    supabase.from("daily_metrics").select("day, sleep_hours, steps").eq("client_id", id).gte("day", from).order("day", { ascending: false }),
  ]);

  const startDate = p.created_at.slice(0, 10);
  const start = Number(p.start_weight), goal = Number(p.goal_weight);
  const points = [{ date: startDate, kg: start }, ...(weights ?? []).filter((w) => w.log_date > startDate).map((w) => ({ date: w.log_date, kg: Number(w.weight) }))];
  const prog = goalProgress(start, p.currentWeight, goal);
  const targets = dailyTargets({
    weightKg: p.currentWeight, heightCm: Number(p.height_cm), age: p.age, trainingDays: p.training_days.length,
    weeklyPct: p.weeklyPct, goalKg: goal, maintenance: p.mode === "maintenance",
  });
  const measures = (ms ?? []).map((m) => ({ date: m.measured_on, waist: m.waist, chest: m.chest, arm: m.arm, thigh: m.thigh, neck: m.neck }));
  const deltas = measureDeltas(measures);
  const insights = weightInsights({ weights: points, measures, startDate, weeklyPct: p.weeklyPct, today });

  const days = Array.from({ length: 7 }, (_, i) => addDays(today, -i));
  const byDay = days.map((d) => {
    const rows = (foods ?? []).filter((f) => f.eaten_on === d);
    return { date: d, rows, kcal: Math.round(rows.reduce((s, r) => s + Number(r.kcal), 0)) };
  });
  const paths = (foods ?? []).map((f) => f.photo_path).filter((x): x is string => !!x);
  const signed = paths.length ? (await supabase.storage.from("food-photos").createSignedUrls(paths, 3600)).data ?? [] : [];
  const url = (path: string | null) => (path ? signed.find((s) => s.path === path)?.signedUrl ?? null : null);

  // тақвими 4 ҳафта (танҳо дидан)
  const weeks = [-21, -14, -7, 0].map((off) => Array.from({ length: 7 }, (_, i) => addDays(monday, off + i)));
  const mark = (d: string) => {
    const row = (wk ?? []).find((w) => w.workout_date === d);
    if (row?.status === "done") return "done";
    if (d === today && p.training_days.includes(isoDow(d))) return "today";
    if (row?.status === "missed" || (d < today && p.training_days.includes(isoDow(d)) && d >= startDate)) return "missed";
    return p.training_days.includes(isoDow(d)) ? "planned" : "rest";
  };
  const autoPct = weeklyGoalPct(bmi(p.currentWeight, Number(p.height_cm)), null);

  return (
    <div className="space-y-5">
      <Link href="/trainer" className="tap text-sm font-semibold text-fg-muted hover:text-fg">← Мизоҷони ман</Link>

      <section className="hero-brand rise-in rounded-3xl p-5">
        <p className="muted-on-brand text-sm font-semibold">Мизоҷ</p>
        <h1 className="mt-1 text-2xl font-extrabold">{prof.full_name}</h1>
        <a href={`tel:${prof.phone}`} className="tap muted-on-brand text-sm underline">📞 {formatPhone(prof.phone)}</a>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip-on-brand">⚖️ {round1(p.currentWeight)} кг → {goal} кг</span>
          <span className="chip-on-brand">{prog.lost > 0 ? `−${prog.lost}` : "0"} кг · {prog.pct}%</span>
          <span className="chip-on-brand">{p.age} сол · {Number(p.height_cm)} см · BMI {round1(p.currentBmi)}</span>
          <span className="chip-on-brand">{LEVEL_LABEL[p.level]}</span>
        </div>
      </section>

      {p.risks.length > 0 && <Alert tone="warn" title="Саломатӣ">{p.risks.map((r) => RISK_LABEL[r]).join(", ")}{p.health_notes ? ` · ${p.health_notes}` : ""}</Alert>}
      {insights.map((i) => <Alert key={i.title} tone={i.tone} title={i.title}>{i.text}</Alert>)}

      <Card className="space-y-4">
        <h2 className="text-lg font-bold">Вазн</h2>
        <WeightChart points={points} goal={goal} />
        <TrainerWeightForm clientId={id} />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Мақсад ва барнома</h2>
        <p className="text-sm text-fg-muted">Ҳозир: <b className="text-fg">{p.weeklyPct}%</b> дар ҳафта (~{round1(p.currentWeight * p.weeklyPct / 100)} кг) · норми калория <b className="text-fg">{targets.kcal} ккал</b> · сафеда {targets.protein} г</p>
        <PlanForm clientId={id} pct={p.weekly_goal_pct == null ? null : Number(p.weekly_goal_pct)} level={p.level} autoPct={autoPct} />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Тренировкаҳо (4 ҳафта)</h2>
        <p className="text-sm text-fg-muted">Рӯзҳо: {p.training_days.map((d) => WEEKDAYS[d - 1].short).join(", ")} · соати {p.training_time.slice(0, 5)}</p>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-fg-subtle">{WEEKDAYS.map((w) => <span key={w.n}>{w.short}</span>)}</div>
        {weeks.map((w, i) => (
          <ol key={i} className="grid grid-cols-7 gap-1">
            {w.map((d) => {
              const m = mark(d);
              return (
                <li key={d} title={formatISODateTj(d)} className={`grid h-10 place-items-center rounded-xl text-xs font-bold ${STATUS_STYLE[m]}`}>
                  {d.slice(8)}
                </li>
              );
            })}
          </ol>
        ))}
        <p className="text-xs text-fg-subtle">🟩 иҷро шуд · 🟨 имрӯз · 🟥 иҷро нашуд</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Хӯрок (7 рӯз) · норм {targets.kcal} ккал</h2>
        {byDay.every((d) => !d.rows.length) && <p className="text-sm text-fg-muted">Мизоҷ ҳоло хӯрок нанавиштааст.</p>}
        {byDay.filter((d) => d.rows.length).map((d) => (
          <details key={d.date} open={d.date === today || d.date === byDay.find((x) => x.rows.length)?.date} className="rounded-2xl ring-1 ring-line">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 px-4 text-sm font-semibold">
              <span>{d.date === today ? "Имрӯз" : formatISODateTj(d.date)}</span>
              <span className={d.kcal > targets.kcal + 50 ? "text-warn-ink" : d.kcal < 1500 ? "text-danger-ink" : "text-brand-ink"}>{d.kcal} ккал</span>
            </summary>
            <ul className="divide-y divide-line px-4 pb-2">
              {d.rows.map((r) => {
                const food = r.food as { name_tj: string } | null;
                const u = url(r.photo_path);
                return (
                  <li key={r.id} className="py-2 text-sm">
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {u && <a href={u} target="_blank" rel="noreferrer"><img src={u} alt="Акси табақ" className="h-14 w-14 rounded-xl object-cover ring-1 ring-line" /></a>}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{food?.name_tj ?? r.custom_name}</p>
                        <p className="text-xs text-fg-subtle">{MEAL_LABEL[r.meal as Meal]} · {r.grams ? `${Math.round(Number(r.grams))} г · ` : ""}{Math.round(Number(r.kcal))} ккал{r.from_menu ? " · аз меню" : ""}</p>
                      </div>
                    </div>
                    {r.trainer_comment && <p className="mt-1 rounded-xl bg-info-soft px-3 py-1.5 text-info-ink">💬 {r.trainer_comment}</p>}
                    <CommentForm logId={r.id} initial={r.trainer_comment} />
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">Андозаҳо</h2>
        {Object.keys(deltas).length === 0 ? <p className="text-sm text-fg-muted">Ҳоло андоза нест.</p> : (
          <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
            {MEASURE_KEYS.filter((k) => deltas[k]).map((k) => (
              <div key={k} className="rounded-2xl bg-muted p-2.5">
                <p className="text-xs text-fg-subtle">{MEASURE_LABEL[k]}</p>
                <p className="text-lg font-extrabold">{deltas[k]!.last}</p>
                <p className="text-xs font-bold text-fg-muted">{deltas[k]!.diff > 0 ? "+" : deltas[k]!.diff < 0 ? "−" : ""}{Math.abs(deltas[k]!.diff)} см</p>
              </div>
            ))}
          </div>
        )}
        {(daily ?? []).length > 0 && (
          <p className="text-sm text-fg-muted">Хоб ва қадамҳо: {(daily ?? []).slice(0, 7).map((d) => `${WEEKDAYS[isoDow(d.day) - 1].short} ${d.sleep_hours ?? "—"}с/${d.steps ?? "—"}`).join(" · ")}</p>
        )}
        <p className="text-xs text-fg-subtle">🔒 Аксҳои «пеш ва баъд»-и мизоҷ танҳо барои худи ӯ намоёнанд.</p>
      </Card>

      <Card className="space-y-2">
        <p className="text-sm text-fg-muted">Мизоҷи шумо аз {formatISODateTj((link.responded_at ?? link.created_at).slice(0, 10))}</p>
        <RemoveClientButton clientId={id} name={prof.full_name} />
      </Card>
    </div>
  );
}
