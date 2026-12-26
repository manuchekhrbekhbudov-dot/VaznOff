import { redirect } from "next/navigation";
import Link from "@/components/AppLink";
import type { ComponentType, ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile, type ClientProfile } from "@/lib/data/client";
import { todayISO } from "@/lib/health";
import { keptWeeks } from "@/lib/keep";
import { isoDow, addDays, daysBetween, weekKinds } from "@/lib/training/plan";
import { WEEKDAYS, formatDateTj, formatISODateTj } from "@/lib/labels";
import { dec } from "@/lib/format";
import { shareFacts } from "@/lib/share";
import {
  MEASURE_KEYS, MEASURE_LABEL, earnedBadges, goalProgress, measureDeltas, nextMeasureDate, nextWorkoutBadge, sleepWarning,
  weightInsights, workoutStreak, type BadgeArt, type MeasureKey,
} from "@/lib/progress";
import { Alert } from "@/components/ui";
import { KeepWeek, ReviewAsk } from "@/components/KeepTask";
import { Photo } from "@/components/Photo";
import { ShareResult } from "@/components/ShareResult";
import { WeightChart } from "@/components/WeightChart";
import { CountUp } from "@/components/Party";
import { WeightScale } from "@/components/WeightScale";
import {
  IconCamera, IconChart, IconChevron, IconDumbbell, IconMedal, IconMoon, IconRuler, IconScale, IconTrophy,
} from "@/components/icons";
import { WeighButton } from "../home/HomeActions";
import { DailyForm, DeletePhotoButton, DeleteWeightButton, MeasureForm, PhotoUpload } from "./ProgressForms";

export const metadata = { title: "Пешрафт" };

function Section({ id, title, icon: Icon, still = false, children }: { id: string; title: string; icon: ComponentType<{ size?: number; className?: string }>; still?: boolean; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`card space-y-4 p-4 min-[400px]:p-5 ${still ? "still" : ""}`}>
      <h2 id={id} className="sec-title flex items-center gap-2"><Icon size={22} className="shrink-0 text-brand-ink" /> {title}</h2>
      {children}
    </section>
  );
}

export default async function ProgressPage() {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const today = todayISO();
  const [p, { data: own }, { data: ms }, { data: photos }, { data: daily }, { data: wk }] = await Promise.all([
    getClientProfile(user.id),
    supabase.from("weight_logs").select("id, log_date, weight, by_trainer").eq("client_id", user.id)
      .order("log_date", { ascending: false }).limit(12).throwOnError(),
    supabase.from("measurements").select("measured_on, waist, chest, arm, thigh, neck").eq("client_id", user.id).order("measured_on").throwOnError(),
    // id: ду акси як рӯз ҷой иваз накунанд (вагарна «Аввал» ва «Ҳозир» чаппа мешуданд)
    supabase.from("progress_photos").select("id, taken_on, front_path, side_path").eq("client_id", user.id).order("taken_on").order("id").throwOnError(),
    supabase.from("daily_metrics").select("day, sleep_hours, steps").eq("client_id", user.id)
      .gte("day", addDays(today, -13)).order("day", { ascending: false }).throwOnError(),
    supabase.from("workouts").select("workout_date, status").eq("client_id", user.id).lte("workout_date", today)
      .order("workout_date", { ascending: false }).limit(1000).throwOnError(),
  ]);
  if (!p) redirect("/profile");
  const medical = p.medical.length > 0;
  const keeping = !medical && !!p.keep.since;
  const review = !medical && p.keep.reached ? await supabase.from("reviews").select("status").eq("client_id", user.id).maybeSingle() : null;

  const prog = goalProgress(p.startKg, p.currentWeight, p.goalKg);
  const measures = (ms ?? []).map((m) => ({ date: m.measured_on, waist: m.waist, chest: m.chest, arm: m.arm, thigh: m.thigh, neck: m.neck }));
  const deltas = measureDeltas(measures);
  const nextM = nextMeasureDate(measures[measures.length - 1]?.date ?? null, today);
  const insights = weightInsights({ weights: p.weights, measures, startDate: p.startDate, weeklyKg: medical ? 0 : p.weeklyKg, today, medical, keeping });
  const workouts = (wk ?? []).map((w) => ({ date: w.workout_date, status: w.status }));
  const doneCount = workouts.filter((w) => w.status === "done").length;
  const thisWeek = workouts.filter((w) => w.date >= addDays(today, 1 - isoDow(today)));
  const todayDaily = (daily ?? []).find((d) => d.day === today);
  const sleepBad = sleepWarning((daily ?? []).map((d) => ({ day: d.day, sleep: d.sleep_hours == null ? null : Number(d.sleep_hours) })));
  const weighToday = isoDow(today) === p.weigh_day && !(own ?? []).some((w) => w.log_date === today && !w.by_trainer);

  const facts = shareFacts({
    startKg: p.startKg, nowKg: p.currentWeight, days: daysBetween(p.startDate, today), workouts: doneCount, hideKg: medical || p.keep.below,
  });

  const pair = photos?.length ? (photos.length > 1 ? [photos[0], photos[photos.length - 1]] : [photos[0]]) : [];
  const photoAge = photos?.length ? daysBetween(photos[photos.length - 1].taken_on, today) : null;

  return (
    <div className="space-y-5">
      <h1 className="page-title">Пешрафт</h1>

      <section aria-label="Вазн" className="space-y-4">
        {medical ? (
          <div className="flex items-center justify-between gap-3">
            <p><span className="block text-sm text-fg-muted">Вазни ҳозира</span><b className="num text-4xl">{dec(p.currentWeight)} кг</b></p>
            <WeighButton start={p.startKg} now={p.currentWeight} goal={p.goalKg} due={weighToday} plain />
          </div>
        ) : (
          <div className="hero-green relative p-5">
            <div className="on-green space-y-4">
              <WeightScale size="lg" side keep={keeping} start={p.startKg} now={p.currentWeight} goal={p.goalKg} />
            <dl className="grid grid-cols-3 gap-3 text-sm">
              <Fact label="Аз аввал" value={`${prog.lost > 0 ? "−" : prog.lost < 0 ? "+" : ""}${dec(Math.abs(prog.lost))} кг`} />
              {keeping ? (
                <>
                  <Fact label="Мақсад" value={`${dec(p.goalKg)} кг`} />
                  <Fact label="Дар мақсад" value={`ҳафтаи ${keptWeeks(p.keep.since!, today) + 1}`} />
                </>
              ) : (
                <>
                  <Fact label="То мақсад" value={`${dec(prog.left)} кг`} />
                  <Fact label="Роҳ" value={`${prog.pct}%`} />
                </>
              )}
            </dl>
            {p.eta && !prog.reached && (
              <p className="text-sm text-fg-muted">Тахминан <b className="text-fg">{formatDateTj(p.eta.date)}</b> ба мақсад мерасед: ≈ {dec(p.weeklyKg, 2)} кг дар ҳафта.</p>
            )}
            </div>
            <div className="absolute right-5 top-7"><WeighButton keep={keeping} start={p.startKg} now={p.currentWeight} goal={p.goalKg} due={weighToday} /></div>
          </div>
        )}
        {facts && <ShareResult facts={facts} />}
      </section>

      {weighToday && (
        <Alert tone="info" title="Имрӯз рӯзи вазнкашӣ">Саҳар, пеш аз хӯрок ва баъд аз ҳоҷатхона баркашед: рақам дақиқтар мешавад.</Alert>
      )}
      {keeping && <KeepPlan p={p} done={thisWeek.filter((w) => w.status === "done").length} />}
      {review && !review.error && !review.data && <ReviewAsk />}
      {insights.map((i) => <Alert key={i.title} tone={i.tone} title={i.title}>{i.text}</Alert>)}

      <Section id="w-h" title="Графики вазн" icon={IconChart}>
        {p.weights.length > 1
          ? <WeightChart points={p.weights} goal={medical ? null : p.goalKg} />
          : <p className="rounded-2xl bg-muted p-4 text-sm text-fg-muted">Ҳоло як вазн ҳаст: {dec(p.currentWeight)} кг. Баъди вазнкашии навбатӣ ин ҷо графикро мебинед.</p>}
        {(own ?? []).length > 0 && (
          <details className="group border-t border-line">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 font-semibold">
              Таърихи вазн <IconChevron size={18} className="text-fg-subtle transition-transform group-open:rotate-90" />
            </summary>
            <ul className="divide-y divide-line">
              {own!.map((w) => (
                <li key={w.id} className="flex min-h-12 items-center justify-between gap-3 text-sm">
                  <span>{formatISODateTj(w.log_date)}{w.by_trainer && <span className="block text-xs text-fg-subtle">навишти тренер</span>}</span>
                  <span className="flex items-center gap-1 text-base font-bold">{dec(Number(w.weight))} кг{w.by_trainer ? <span className="w-11" /> : <DeleteWeightButton id={w.id} />}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="text-xs text-fg-subtle">Рӯзи вазнкашии шумо: {WEEKDAYS.find((d) => d.n === p.weigh_day)?.long.toLowerCase()} (дар «Профил» иваз мешавад). Агар тренер ҳам нависад, вазни тренер асосӣ ҳисоб мешавад.</p>
      </Section>

      <Workouts done={doneCount} streak={workoutStreak(workouts)} badges={earnedBadges(doneCount, medical ? 0 : prog.lost, !medical && !!p.keep.reached)} />

      <Section id="m-h" title="Андозаҳо" icon={IconRuler} still>
        {Object.keys(deltas).length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Фарқ аз андозаи аввал">
            {MEASURE_KEYS.filter((k) => deltas[k]).map((k) => {
              const d = deltas[k]!.diff;
              return <li key={k} className={`chip ${d < 0 ? "chip-brand" : ""}`}>{MEASURE_LABEL[k]}: {d === 0 ? "бе тағйир" : `${d > 0 ? "+" : "−"}${dec(Math.abs(d))} см`}</li>;
            })}
          </ul>
        )}
        <MeasureForm due={nextM.due} inDays={nextM.inDays}
          last={Object.fromEntries(MEASURE_KEYS.filter((k) => deltas[k]).map((k) => [k, deltas[k]!.last])) as Partial<Record<MeasureKey, number>>} />
      </Section>

      <Section id="p-h" title="Акси «пеш ва баъд»" icon={IconCamera} still>
        {photoAge != null && photoAge >= 28 && <Alert tone="info">Як моҳ гузашт: акси нав гиред, то фарқро бинед.</Alert>}
        {pair.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {pair.map((ph, i) => (
              <figure key={ph.id} className="space-y-2">
                <figcaption className="text-sm"><b className="block">{i === 0 ? "Аввал" : "Ҳозир"}</b><span className="text-fg-muted">{formatISODateTj(ph.taken_on)}</span></figcaption>
                {[ph.front_path, ph.side_path].map((path) => path && (
                  <Photo key={path} bucket="progress-photos" path={path} alt={`Акси ${i === 0 ? "аввал" : "охирин"}`} className="aspect-[3/4] w-full rounded-2xl bg-muted object-cover" />
                ))}
                <DeletePhotoButton id={ph.id} />
              </figure>
            ))}
          </div>
        )}
        <PhotoUpload userId={user.id} />
      </Section>

      <Section id="d-h" title="Хоб ва қадамҳо" icon={IconMoon} still>
        {sleepBad && <Alert tone="warn" title="3 рӯз пай дар пай камтар аз 6 соат хоб">Хоби кам гуруснагиро зиёд мекунад ва ба кам кардани вазн халал мерасонад. Имшаб барвақттар хобед.</Alert>}
        <DailyForm sleep={todayDaily?.sleep_hours == null ? null : Number(todayDaily.sleep_hours)} steps={todayDaily?.steps ?? null} />
        {(daily ?? []).length > 0 && <WeekTable today={today} rows={daily!.map((d) => ({ day: d.day, sleep: d.sleep_hours == null ? null : Number(d.sleep_hours), steps: d.steps }))} />}
      </Section>

      <p className="text-sm text-fg-muted">
        Суръати бехатар ≈ 0,45–0,9 кг дар ҳафта аст. Агар ду ҳафта пай дар пай аз 1 кг зиёд кам шавад, барнома худаш калорияро зиёд мекунад. <Link href="/sources" className="tap font-semibold text-brand-ink underline">Манбаъҳо</Link>
      </p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-fg-muted">{label}</dt><dd className="num text-xl font-bold">{value}</dd></div>;
}

/** Ҳадди вазни муқаррарӣ (WHO): аз ин поён дигар кам кардан лозим нест */
const NORMAL_BMI = 25;

/** Вазифаи алоҳида баъди мақсад: чӣ бояд кард ва агар вазн аз доира барояд, чӣ мешавад */
function KeepPlan({ p, done }: { p: ClientProfile; done: number }) {
  const { reached, lo, hi, below } = p.keep;
  const planned = Object.values(weekKinds(p.training_days, p.stage)).filter((k) => k !== "rest").length;
  return (
    <section aria-labelledby="keep-h" className="card space-y-4 p-4 min-[400px]:p-5">
      <div className="flex items-center gap-3">
        <span className="coin h-14 w-14"><IconTrophy size={28} /></span>
        <div className="min-w-0">
          <p className="font-bold text-brand-ink">{reached ? "Табрик! Шумо ба мақсад расидед" : "Вазни шумо дар мақсад аст"}</p>
          {reached && <p className="text-sm text-fg-muted">{`${formatISODateTj(reached.date)}: аз ${dec(p.startKg)} то ${dec(reached.kg)} кг`}</p>}
        </div>
      </div>
      <div className="space-y-1">
        <h2 id="keep-h" className="sec-title">Вазифаи нав: вазнро нигоҳ доред</h2>
        <p className="text-sm text-fg-muted">{`Ақрабак бояд дар қисми сабз бошад: аз ${dec(lo)} то ${dec(hi)} кг.`}</p>
      </div>
      {below && (
        <Alert tone="warn" title={`Вазн аз ${dec(lo)} кг поён рафт`}>Аз норм кам нахӯред, ба ҳар хӯрок каме илова кунед. Агар вазн боз кам шавад, ба духтур равед.</Alert>
      )}
      <KeepWeek weighed={p.weighedThisWeek} done={done} planned={planned} />
      <ul className="list-disc space-y-1.5 pl-5 text-sm marker:text-brand-ink">
        <li>{`Хӯрок: ≈ ${p.targets.kcal} ккал дар рӯз. Ин норма бе камбуд аст.`}</li>
        <li>Ҳаракат: 200–300 дақиқа дар ҳафта. Роҳгардӣ ҳам ҳисоб аст.</li>
        <li>{`Агар вазн аз ${dec(hi)} кг гузарад, барнома калорияро боз кам мекунад, то ба ${dec(p.goalKg)} кг баргардед.`}</li>
      </ul>
      {p.currentBmi >= NORMAL_BMI
        ? <p className="text-sm text-fg-muted">Боз кам кардан мехоҳед? <Link href="/profile#body" className="tap link">Мақсади нав гузоред</Link></p>
        : <p className="text-sm text-fg-muted">{`BMI ${dec(p.currentBmi)}: вазни муқаррарӣ. Дигар кам кардан лозим нест.`}</p>}
    </section>
  );
}

const BADGE_ICON: Record<BadgeArt, typeof IconMedal> = { medal: IconMedal, scale: IconScale, trophy: IconTrophy };

function Workouts({ done, streak, badges }: { done: number; streak: number; badges: ReturnType<typeof earnedBadges> }) {
  const next = nextWorkoutBadge(done);
  return (
    <Section id="t-h" title="Тренировкаҳо" icon={IconDumbbell}>
      <dl className="flex gap-8 text-sm">
        <div><dd className="num text-4xl font-extrabold leading-none"><CountUp value={done} /></dd><dt className="mt-1 text-fg-muted">иҷро шуд</dt></div>
        <div><dd className="num text-4xl font-extrabold leading-none"><CountUp value={streak} /></dd><dt className="mt-1 text-fg-muted">пай дар пай</dt></div>
      </dl>
      {(badges.length > 0 || next) && (
        <ul tabIndex={0} className="scroll-row -mx-4 flex gap-4 overflow-x-auto px-4 min-[400px]:-mx-5 min-[400px]:px-5" aria-label="Нишонҳо">
          {badges.map((b) => {
            const I = BADGE_ICON[b.art];
            return (
              <li key={b.kind} className="grid w-[5.5rem] shrink-0 justify-items-center gap-1.5 text-center text-xs font-semibold">
                <span className="coin h-14 w-14"><I size={28} /></span>{b.title}
              </li>
            );
          })}
          {next && (
            <li className="grid w-[5.5rem] shrink-0 justify-items-center gap-1.5 text-center text-xs text-fg-muted">
              <span className="num grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-line-strong text-lg font-bold">{next.at}</span>боз {next.left} тренировка
            </li>
          )}
        </ul>
      )}
    </Section>
  );
}

/** 7 рӯзи охир: хоб ва қадамҳо. Хоби камтар аз 6 соат бо замина ҷудо мешавад. */
function WeekTable({ today, rows }: { today: string; rows: { day: string; sleep: number | null; steps: number | null }[] }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => ({ day, ...rows.find((r) => r.day === day) }));
  return (
    <table className="w-full table-fixed text-center text-[13px]">
      <caption className="mb-1 text-left text-sm font-semibold">7 рӯзи охир</caption>
      <thead>
        <tr className="text-fg-muted"><td className="w-[3.75rem]" />{days.map((d) => <th key={d.day} scope="col" className="py-1.5 font-semibold">{WEEKDAYS[isoDow(d.day) - 1].short}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-line">
        <tr><th scope="row" className="py-2 text-left text-xs font-medium text-fg-muted">Хоб, соат</th>
          {days.map((d) => <td key={d.day} className={`py-2 font-semibold ${d.sleep != null && d.sleep < 6 ? "rounded-md bg-warn-soft text-warn-ink" : ""}`}>{d.sleep == null ? "–" : dec(d.sleep)}</td>)}</tr>
        <tr><th scope="row" className="py-2 text-left text-xs font-medium text-fg-muted">Қадам, ҳазор</th>
          {days.map((d) => <td key={d.day} className="py-2 font-semibold">{d.steps == null ? "–" : dec(d.steps / 1000)}</td>)}</tr>
      </tbody>
    </table>
  );
}
