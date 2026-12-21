import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile } from "@/lib/data/client";
import { todayISO } from "@/lib/health";
import { isoDow, addDays } from "@/lib/training/plan";
import { WEEKDAYS, formatISODateTj } from "@/lib/labels";
import {
  MEASURE_KEYS, MEASURE_LABEL, earnedBadges, goalProgress, measureDeltas, nextMeasureDate, sleepWarning,
  weightInsights, workoutStreak, type MeasureKey,
} from "@/lib/progress";
import { Alert, Card } from "@/components/ui";
import { WeightChart } from "@/components/WeightChart";
import {
  DailyForm, DeletePhotoButton, DeleteWeightButton, MeasureForm, PhotoUpload, WeightForm,
} from "./ProgressForms";

export const metadata = { title: "Пешрафт" };

function Section({ id, title, icon, children }: { id: string; title: string; icon: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="card space-y-4 p-5">
      <h2 id={id} className="flex items-center gap-2 text-xl font-extrabold"><span aria-hidden="true">{icon}</span>{title}</h2>
      {children}
    </section>
  );
}

export default async function ProgressPage() {
  const user = await requireUser(["client"]);
  const p = await getClientProfile(user.id);
  if (!p) redirect("/profile");
  const supabase = await createClient();
  const today = todayISO();
  const startDate = p.created_at.slice(0, 10);

  const [{ data: eff }, { data: own }, { data: ms }, { data: photos }, { data: daily }, { data: wk }] = await Promise.all([
    supabase.from("effective_weights").select("log_date, weight, by_trainer").eq("client_id", user.id).order("log_date"),
    supabase.from("weight_logs").select("id, log_date, weight, by_trainer").eq("client_id", user.id)
      .order("log_date", { ascending: false }).limit(12),
    supabase.from("measurements").select("measured_on, waist, chest, arm, thigh, neck").eq("client_id", user.id).order("measured_on"),
    supabase.from("progress_photos").select("id, taken_on, front_path, side_path").eq("client_id", user.id).order("taken_on"),
    supabase.from("daily_metrics").select("day, sleep_hours, steps").eq("client_id", user.id)
      .gte("day", addDays(today, -13)).order("day", { ascending: false }),
    supabase.from("workouts").select("workout_date, status").eq("client_id", user.id).lte("workout_date", today)
      .order("workout_date", { ascending: false }).limit(400),
  ]);

  const start = Number(p.start_weight), goal = Number(p.goal_weight);
  const points = [{ date: startDate, kg: start }, ...(eff ?? []).filter((w) => w.log_date > startDate).map((w) => ({ date: w.log_date, kg: Number(w.weight) }))];
  if ((eff ?? []).some((w) => w.log_date === startDate)) points[0] = { date: startDate, kg: Number(eff!.find((w) => w.log_date === startDate)!.weight) };
  const current = points[points.length - 1].kg;
  const prog = goalProgress(start, current, goal);
  const measures = (ms ?? []).map((m) => ({ date: m.measured_on, waist: m.waist, chest: m.chest, arm: m.arm, thigh: m.thigh, neck: m.neck }));
  const deltas = measureDeltas(measures);
  const lastMeasure = measures[measures.length - 1];
  const nextM = nextMeasureDate(lastMeasure?.date ?? null, today);
  const insights = weightInsights({ weights: points, measures, startDate, weeklyPct: p.weeklyPct, today });
  const workouts = (wk ?? []).map((w) => ({ date: w.workout_date, status: w.status }));
  const streak = workoutStreak(workouts);
  const doneCount = workouts.filter((w) => w.status === "done").length;
  const badges = earnedBadges(doneCount, prog.lost, prog.reached);
  const todayDaily = (daily ?? []).find((d) => d.day === today);
  const sleepBad = sleepWarning((daily ?? []).map((d) => ({ day: d.day, sleep: d.sleep_hours == null ? null : Number(d.sleep_hours) })));
  const weighToday = isoDow(today) === p.weigh_day;
  const weighedToday = (own ?? []).some((w) => w.log_date === today && !w.by_trainer);

  // аксҳо: пайвандҳои муваққатӣ (1 соат), танҳо барои худи мизоҷ
  const paths = (photos ?? []).flatMap((ph) => [ph.front_path, ph.side_path]).filter((x): x is string => !!x);
  const signed = paths.length
    ? (await supabase.storage.from("progress-photos").createSignedUrls(paths, 3600)).data ?? []
    : [];
  const url = (path: string | null) => (path ? signed.find((s) => s.path === path)?.signedUrl ?? null : null);
  const firstPhoto = photos?.[0], lastPhoto = photos && photos.length > 1 ? photos[photos.length - 1] : null;
  const lastPhotoDays = photos?.length ? Math.round((Date.parse(today) - Date.parse(photos[photos.length - 1].taken_on)) / 86400000) : null;

  return (
    <div className="space-y-5">
      <section className="hero-brand rise-in rounded-3xl p-5">
        <span className="chip-on-brand">📈 Пешрафт</span>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="muted-on-brand text-sm">Ҳозир</p>
            <p className="text-4xl font-extrabold leading-none">{current}<span className="text-lg"> кг</span></p>
          </div>
          <div className="text-right">
            <p className="muted-on-brand text-sm">Кам шуд</p>
            <p className="text-2xl font-extrabold">{prog.lost > 0 ? `−${prog.lost}` : "0"} кг</p>
          </div>
        </div>
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.pct} aria-label="Роҳ то мақсад">
          <div className="h-full rounded-full bg-white shadow-[0_0_12px_rgb(255_255_255/0.7)] transition-[width] duration-700" style={{ width: `${Math.max(3, prog.pct)}%` }} />
        </div>
        <p className="muted-on-brand mt-2 text-sm">{prog.reached ? "🏆 Шумо ба вазни мақсад расидед!" : `${prog.pct}% роҳ гузашт · то мақсад ${prog.left} кг монд (${goal} кг)`}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip-on-brand">🔥 {streak} тренировка пай дар пай</span>
          <span className="chip-on-brand">✅ {doneCount} тренировка ҳамагӣ</span>
        </div>
      </section>

      {prog.reached && (
        <Alert tone="success" title="Табрик! Шумо ба мақсад расидед 🎉">
          Акнун вазифа — вазнро нигоҳ доштан: тренировкаҳоро идома диҳед ва хӯрокро аз норм зиёд накунед. Мақсади навро дар «Профил» гузошта метавонед.
        </Alert>
      )}
      {insights.map((i) => <Alert key={i.title} tone={i.tone} title={i.title}>{i.text}</Alert>)}

      {badges.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Нишонҳо">
          {badges.map((b) => (
            <div key={b.kind} className="medal-pop flex shrink-0 items-center gap-2 rounded-full bg-surface px-3 py-2 text-sm font-bold shadow-1 ring-1 ring-brand-line">
              <span aria-hidden="true">{b.icon}</span>{b.title}
            </div>
          ))}
        </div>
      )}

      <Section id="w-h" title="Вазн" icon="⚖️">
        {weighToday && !weighedToday && (
          <Alert tone="info" title="Имрӯз рӯзи вазнкашӣ">Саҳар, пеш аз хӯрок ва баъд аз ҳоҷатхона баркашед — рақам дақиқтар мешавад.</Alert>
        )}
        <WeightForm isWeighDay={weighToday} lastKg={current} />
        <WeightChart points={points} goal={goal} />
        <p className="text-xs text-fg-subtle">Рӯзи вазнкашии шумо: {WEEKDAYS.find((d) => d.n === p.weigh_day)?.long} (дар «Профил» иваз мешавад). Агар тренер ҳам нависад, вазни тренер асосӣ ҳисоб мешавад.</p>
        {(own ?? []).length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-sm font-semibold text-brand-ink">Таърихи вазн ({own!.length})</summary>
            <ul className="mt-2 divide-y divide-line">
              {own!.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                  <span>{formatISODateTj(w.log_date)}{w.by_trainer && <span className="ml-1 text-xs text-fg-subtle">· тренер</span>}</span>
                  <span className="flex items-center gap-1 font-bold">{Number(w.weight)} кг{!w.by_trainer && <DeleteWeightButton id={w.id} />}</span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Section>

      <Section id="m-h" title="Андозаҳо (см)" icon="📏">
        {Object.keys(deltas).length > 0 && (
          <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
            {MEASURE_KEYS.filter((k) => deltas[k]).map((k) => {
              const d = deltas[k]!;
              return (
                <div key={k} className="rounded-2xl bg-muted p-2.5">
                  <p className="text-xs text-fg-subtle">{MEASURE_LABEL[k]}</p>
                  <p className="text-lg font-extrabold">{d.last}</p>
                  <p className={`text-xs font-bold ${d.diff < 0 ? "text-brand-ink" : d.diff > 0 ? "text-warn-ink" : "text-fg-subtle"}`}>
                    {d.diff === 0 ? "бе тағйир" : `${d.diff > 0 ? "+" : "−"}${Math.abs(d.diff)} см`}
                  </p>
                </div>
              );
            })}
          </div>
        )}
        {deltas.waist && deltas.waist.diff < 0 && <p className="text-sm font-semibold text-brand-ink">Камар: −{Math.abs(deltas.waist.diff)} см аз аввал 💪</p>}
        <MeasureForm due={nextM.due} inDays={nextM.inDays}
          last={Object.fromEntries(MEASURE_KEYS.filter((k) => deltas[k]).map((k) => [k, deltas[k]!.last])) as Partial<Record<MeasureKey, number>>} />
      </Section>

      <Section id="p-h" title="Акси «пеш ва баъд»" icon="📸">
        {lastPhotoDays != null && lastPhotoDays >= 28 && <Alert tone="info">Як моҳ гузашт — акси нав гиред, то фарқро бинед.</Alert>}
        {firstPhoto && (
          <div className="grid grid-cols-2 gap-3">
            {[firstPhoto, lastPhoto].filter(Boolean).map((ph, i) => (
              <figure key={ph!.id} className="space-y-1.5">
                <figcaption className="text-sm font-bold">{i === 0 ? "Аввал" : "Ҳозир"} · <span className="font-normal text-fg-muted">{formatISODateTj(ph!.taken_on)}</span></figcaption>
                {[ph!.front_path, ph!.side_path].map((path) => url(path) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={path} src={url(path)!} alt={`Акси ${i === 0 ? "аввал" : "охирин"}`} className="aspect-[3/4] w-full rounded-2xl object-cover ring-1 ring-line" />
                ))}
                <DeletePhotoButton id={ph!.id} />
              </figure>
            ))}
          </div>
        )}
        <PhotoUpload userId={user.id} />
      </Section>

      <Section id="d-h" title="Хоб ва қадамҳо (имрӯз)" icon="🌙">
        {sleepBad && <Alert tone="warn" title="3 рӯз пай дар пай камтар аз 6 соат хоб">Хоби кам гуруснагиро зиёд мекунад ва ба кам кардани вазн халал мерасонад. Имшаб барвақттар хобед.</Alert>}
        <DailyForm sleep={todayDaily?.sleep_hours == null ? null : Number(todayDaily.sleep_hours)} steps={todayDaily?.steps ?? null} />
        {(daily ?? []).length > 0 && (
          <ul className="grid grid-cols-7 gap-1 text-center text-[11px]" aria-label="7 рӯзи охир">
            {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day) => {
              const d = daily!.find((x) => x.day === day);
              const sl = d?.sleep_hours == null ? null : Number(d.sleep_hours);
              return (
                <li key={day} className={`rounded-xl p-1.5 ${sl != null && sl < 6 ? "bg-warn-soft" : "bg-muted"}`}>
                  <p className="font-bold">{WEEKDAYS.find((w) => w.n === isoDow(day))?.short}</p>
                  <p>{sl != null ? `${sl}с` : "—"}</p>
                  <p className="text-fg-subtle">{d?.steps != null ? `${Math.round(d.steps / 100) / 10}k` : "—"}</p>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
      <Card className="text-sm text-fg-muted">
        Ҳадафи бехатар: на зиёда аз 1% вазн дар як ҳафта. Агар зудтар кам шавад, платформа огоҳ мекунад.
      </Card>
    </div>
  );
}
