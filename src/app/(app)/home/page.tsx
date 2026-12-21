import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile } from "@/lib/data/client";
import { loadTrainingState, syncStage, todayPlan } from "@/lib/data/training";
import { Alert, buttonClass, Card } from "@/components/ui";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { LEVEL_LABEL, LOCATION_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj, formatISODateTj, givenName } from "@/lib/labels";
import { round1, todayISO } from "@/lib/health";
import { dailyTargets } from "@/lib/nutrition";
import { isoDow } from "@/lib/training/plan";
import { STAGE_NAMES, STAGE_WEEKS } from "@/lib/training/plan";
import { PASS_PERCENT } from "@/lib/training/progress";
import { StartButton } from "../workout/StartButton";
import { DeloadOffer, LevelOffer, NotificationItem } from "./HomeActions";

export const metadata = { title: "Асосӣ" };

const MARK_STYLE = {
  done: "text-white [background:var(--brand-grad)] shadow-[var(--brand-glow)]",
  missed: "bg-danger-soft text-danger-ink ring-1 ring-danger-line",
  today: "bg-brand-soft text-brand-ink ring-2 ring-brand",
  planned: "bg-surface text-fg ring-1 ring-line-strong",
  rest: "bg-muted text-fg-subtle",
} as const;
const MARK_LABEL = { done: "иҷро шуд", missed: "гузаронида шуд", today: "имрӯз", planned: "тренировка", rest: "истироҳат" } as const;

export default async function ClientHome({ searchParams }: PageProps<"/home">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const p = await getClientProfile(user.id);
  let state = await loadTrainingState(user.id, supabase);
  if (!p || !state) redirect("/profile");
  if (await syncStage(state, supabase)) state = (await loadTrainingState(user.id, supabase))!;
  const plan = await todayPlan(state);
  const sp = await searchParams;
  const today = todayISO();
  const [{ data: notes }, { data: myGroup }, { data: eatenRows }, { data: weighedToday }] = await Promise.all([
    supabase.from("notifications")
      .select("id, title, body").is("read_at", null).order("created_at", { ascending: false }).limit(5),
    supabase.from("group_members").select("group:trainer_groups(name)").eq("client_id", user.id).maybeSingle(),
    supabase.from("food_logs").select("kcal").eq("client_id", user.id).eq("eaten_on", today),
    supabase.from("weight_logs").select("id").eq("client_id", user.id).eq("log_date", today).limit(1),
  ]);
  const kcalTarget = dailyTargets({
    weightKg: p.currentWeight, heightCm: Number(p.height_cm), age: p.age, trainingDays: p.training_days.length,
    weeklyPct: p.weeklyPct, goalKg: Number(p.goal_weight), maintenance: p.mode === "maintenance",
  }).kcal;
  const eaten = Math.round((eatenRows ?? []).reduce((s, r) => s + Number(r.kcal), 0));
  const weighDay = isoDow(today) === p.weigh_day && !weighedToday?.length;

  const toGo = round1(p.currentWeight - Number(p.goal_weight));
  const row = state.todayRow;
  const weeks = STAGE_WEEKS[state.cp.stage];
  const check = state.stageCheck;
  const firstSlug = plan.kind === "rest" ? null : plan.sections.find((s) => s.key === "main")?.items[0]?.slug ?? null;

  return (
    <div className="space-y-4">
      <h1 className="rise-in text-[1.7rem] font-black tracking-tight">Салом, {givenName(user.full_name)}! 👋</h1>
      {sp.finished && <Alert tone="success">Офарин! Тренировка тамом шуд 💪{state.lastFatigueHigh ? " Тренировкаи навбатӣ 20% кӯтоҳтар мешавад." : ""}</Alert>}

      {state.cp.level_offer && <LevelOffer label={LEVEL_LABEL[state.cp.level_offer]} />}
      {state.deloadOffer && !row && <DeloadOffer />}
      {state.deload && state.cp.deload_until && (
        <Alert tone="info">Ҳафтаи сабук то {formatISODateTj(state.cp.deload_until)}: вазни гантел 20% камтар.</Alert>
      )}
      {weighDay && (
        <Alert tone="info" title="Имрӯз рӯзи вазнкашӣ ⚖️">
          Саҳар, пеш аз хӯрок баркашед ва <Link href="/progress" className="tap font-bold underline">вазнро нависед</Link>.
        </Alert>
      )}
      {(notes ?? []).map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} />)}

      {/* Тренировкаи имрӯз */}
      <section className="hero-brand rise-in space-y-4 p-5">
        <p className="chip-on-brand">Имрӯз · {formatISODateTj(state.today)}</p>
        {plan.kind === "rest" ? (
          <div className="flex items-center gap-3">
            <p className="flex-1 text-lg font-bold">🚶 {plan.message}</p>
            <ExerciseFigure slug="brisk_walk" tone="onBrand" label="" className="h-24 w-28 shrink-0" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-2xl font-black leading-tight tracking-tight">{plan.title}</h2>
                <div className="mt-3 flex flex-wrap gap-1.5 text-sm font-semibold">
                  <span className="chip-on-brand">⏱ {plan.minutes} дақиқа</span>
                  <span className="chip-on-brand">🕐 {state.cp.training_time.slice(0, 5)}</span>
                  <span className="chip-on-brand">💪 {plan.sections.find((s) => s.key === "main")?.items.length} машқ</span>
                </div>
              </div>
              {firstSlug && <ExerciseFigure slug={firstSlug} tone="onBrand" label="" className="hidden h-28 w-32 shrink-0 min-[380px]:block" />}
            </div>
            {row?.status === "done" ? (
              <div className="flex items-center gap-2 rounded-2xl bg-white/15 p-3 font-bold ring-1 ring-white/30" role="status">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-brand-ink">✓</span>Тренировкаи имрӯз иҷро шуд ✅
              </div>
            ) : row?.started_at ? (
              <Link href="/workout" prefetch className={buttonClass("white", undefined, { shine: true })}>Давом додан</Link>
            ) : (
              <>
                <StartButton label="Оғоз кардани тренировка" href="/workout" variant="white" />
                <Link href="/workout" prefetch className="block py-2.5 text-center text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-white">Аввал нақшаро дидан</Link>
              </>
            )}
          </>
        )}
      </section>

      {/* Ҳафта */}
      <Card className="space-y-2">
        <h2 className="font-bold">Ин ҳафта</h2>
        <ol className="grid grid-cols-7 gap-1.5">
          {state.week.map((d) => (
            <li key={d.date} className={`flex flex-col items-center gap-0.5 rounded-2xl py-2.5 text-xs font-bold transition ${MARK_STYLE[d.mark]}`}
              aria-label={`${WEEKDAYS[d.dow - 1].long}: ${MARK_LABEL[d.mark]}`}>
              <span>{WEEKDAYS[d.dow - 1].short}</span>
              <span aria-hidden="true">{d.mark === "done" ? "✓" : d.mark === "missed" ? "✕" : d.mark === "rest" ? "–" : "•"}</span>
            </li>
          ))}
        </ol>
        {state.week.some((d) => d.mark === "missed") && (
          <p className="text-sm text-fg-muted">Тренировкаи гузаронидашуда ҷамъ намешавад — барнома аз рӯзи навбатӣ муқаррарӣ идома меёбад.</p>
        )}
      </Card>

      {/* Марҳила */}
      <Card className="space-y-2 text-sm">
        <h2 className="text-lg font-bold">Марҳилаи {state.cp.stage} «{STAGE_NAMES[state.cp.stage]}»</h2>
        <p>Сатҳ: <b>{LEVEL_LABEL[state.cp.level]}</b> · {LOCATION_LABEL[state.cp.train_location]}{p.gym?.name ? ` · ${p.gym.name}` : ""}</p>
        {weeks ? (
          <p>
            Ҳафтаи {Math.min(state.stageWeek, weeks)} аз {weeks}
            {check.percent !== null && <> · иҷро: <b>{check.percent}%</b></>}
            {check.daysLeft ? ` · то санҷиш ${check.daysLeft} рӯз` : ""}
          </p>
        ) : <p>Марҳилаи охирин — пешрафтро бо вазни гантел пайгирӣ кунед.</p>}
        {weeks && <p className="text-fg-muted">Барои гузаштан ба марҳилаи навбатӣ {PASS_PERCENT}% тренировкаҳоро иҷро кунед.</p>}
        {weeks && check.percent !== null && (
          <div className="progress-track" aria-hidden="true"><div className="progress-fill" style={{ width: `${Math.min(100, check.percent)}%` }} /></div>
        )}
        <Link href="/exercises" className="tap font-semibold text-brand-ink underline">Китобхонаи машқҳо</Link>
      </Card>

      <Link href="/food" className="card group flex items-center gap-4 p-5 transition duration-300 ease-premium hover:-translate-y-0.5 active:scale-[.98]">
        <span className="icon-tile" aria-hidden="true">🍽️</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Хӯроки имрӯз: {eaten} / {kcalTarget} ккал</p>
          <div className="progress-track mt-2" aria-hidden="true"><div className="progress-fill" style={{ width: `${Math.min(100, Math.round((eaten / kcalTarget) * 100))}%` }} /></div>
          <p className="mt-1 text-sm text-fg-muted">{eaten ? (eaten > kcalTarget ? "Аз норм гузашт — хӯроки навбатиро сабуктар кунед" : `${kcalTarget - eaten} ккал монд`) : "Менюи имрӯзро бинед ва хӯрокро нависед"}</p>
        </div>
        <span className="font-bold text-brand-ink transition group-hover:translate-x-1" aria-hidden="true">→</span>
      </Link>

      <Card>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-muted py-3"><p className="text-xs font-semibold text-fg-subtle">Ҳозира</p><p className="text-2xl font-black tracking-tight">{round1(p.currentWeight)}</p><p className="text-xs text-fg-subtle">кг</p></div>
          <div className="rounded-2xl bg-brand-soft py-3 ring-1 ring-brand-line"><p className="text-xs font-semibold text-brand-ink">Мақсад</p><p className="text-brand-grad text-2xl font-black tracking-tight">{Number(p.goal_weight)}</p><p className="text-xs text-fg-subtle">кг</p></div>
          <div className="rounded-2xl bg-muted py-3"><p className="text-xs font-semibold text-fg-subtle">Монд</p><p className="text-2xl font-black tracking-tight">{toGo > 0 ? toGo : 0}</p><p className="text-xs text-fg-subtle">кг</p></div>
        </div>
        <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm text-fg-muted">
          <p>BMI: <b>{round1(p.currentBmi)}</b> · Мақсади ҳафтаина: <b>{p.weeklyPct}%</b> (~{round1(p.currentWeight * p.weeklyPct / 100)} кг)</p>
          {p.eta && <p>Тахминан ба мақсад мерасед: <b>{formatDateTj(p.eta.date)}</b> ({p.eta.weeks} ҳафта)</p>}
          <Link href="/progress" className="tap font-semibold text-brand-ink underline">График ва андозаҳо →</Link>
        </div>
      </Card>

      {p.risks.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          Сабаб: {p.risks.map((r) => RISK_LABEL[r]).join(", ")}. Барномаи шумо сабук аст: бе HIIT ва ҷаҳиш.
        </Alert>
      )}

      <Link href="/group" className="card group flex items-center gap-4 p-5 transition duration-300 ease-premium hover:-translate-y-0.5 active:scale-[.98]">
        <span className="icon-tile" aria-hidden="true">👥</span>
        <div className="min-w-0 flex-1">
          {myGroup?.group ? (
            <>
              <p className="text-sm text-fg-muted">Гурӯҳи ман</p>
              <p className="truncate font-bold">{myGroup.group.name} — рейтингро бинед 🏆</p>
            </>
          ) : (
            <>
              <p className="font-semibold">Гурӯҳ ва рейтинг</p>
              <p className="text-sm text-fg-muted">Рамзи гурӯҳро аз тренер гиред ва ҳамроҳ шавед</p>
            </>
          )}
        </div>
        <span className="font-bold text-brand-ink transition group-hover:translate-x-1" aria-hidden="true">→</span>
      </Link>

      {!user.telegram_linked && (
        <Card className="flex items-center gap-4">
          <span className="icon-tile" aria-hidden="true">✈️</span>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold">Telegram-ро пайваст кунед, то ёдраскуниҳоро гиред</p>
            <Link href="/onboarding/telegram" className="tap font-bold text-brand-ink underline underline-offset-4">Пайваст кардан →</Link>
          </div>
        </Card>
      )}
    </div>
  );
}
