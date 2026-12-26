import type { ReactNode } from "react";
import Link from "@/components/AppLink";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientProfile, type ClientProfile } from "@/lib/data/client";
import { getWeekMenu, preloadPicks } from "@/lib/data/foods";
import { loadTrainingState, syncStage, todayPlan, type TrainingState } from "@/lib/data/training";
import { Alert, buttonClass } from "@/components/ui";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { KeepWeek, ReviewAsk } from "@/components/KeepTask";
import { NewYear } from "@/components/NewYear";
import { CountUp, Finished } from "@/components/Party";
import { WeightScale } from "@/components/WeightScale";
import { LiveDish } from "@/components/DishArt";
import { DoctorFirst } from "@/components/DoctorFirst";
import { HealthQuestions } from "@/components/HealthQuestions";
import { MARK_LABEL, MARK_STYLE } from "@/components/day-mark";
import {
  IconArrowRight, IconBell, IconBook, IconChat, IconCheck, IconChevron, IconDoctor, IconDumbbell, IconMoon, IconPlay, IconStar, IconTrophy, IconUsers, IconWalk,
} from "@/components/icons";
import { LEVEL_LABEL, LOCATION_LABEL, RISK_LABEL, WEEKDAYS, formatDateTj, formatISODateTj, givenName } from "@/lib/labels";
import { hourNow, round1, todayISO } from "@/lib/health";
import { keptWeeks } from "@/lib/keep";
import { publicReviews } from "@/lib/data/reviews";
import { dec, noEmoji } from "@/lib/format";
import type { DayMenu, Meal, MenuMeal } from "@/lib/nutrition";
import { MAIN_MEALS, nextStep, type MainMeal, type NextStep } from "@/lib/today";
import { STAGE_NAMES, STAGE_WEEKS, isoDow, weekKinds, type DayKind, type DayPlan } from "@/lib/training/plan";
import { PASS_PERCENT, hasPledge } from "@/lib/training/progress";
import { StartButton } from "../workout/StartButton";
import { DeloadOffer, LevelOffer, LogMealButton, NotificationItem, WeighButton } from "./HomeActions";

export const metadata = { title: "Имрӯз" };

const SHORT_MEAL: Record<MainMeal, string> = { breakfast: "Наҳорӣ", lunch: "Нисфирӯзӣ", dinner: "Шом" };

export default async function ClientHome({ searchParams }: PageProps<"/home">) {
  const user = await requireUser(["client"]);
  const supabase = await createClient();
  const today = todayISO();
  // «Шумо ба мақсад расидед» дар карти вазифаи нав, «вазн кунед» дар тугмаи асосӣ аст; баргашт — ӯ аллакай ин ҷост
  const unread = () => supabase.from("notifications").select("id, title, body").is("read_at", null)
    .not("kind", "in", "(goal_reached,weigh_reminder,comeback)").order("created_at", { ascending: false }).limit(5);
  // ҳама якбора: ҳар рафтуомади иловагӣ ба база саҳифаро дертар мекушояд
  preloadPicks(user.id, today);
  const [sp, p, loaded, firstNotes, { data: myGroup }, { data: eatenRows }, { data: weighed }, { count: reviewCount }] = await Promise.all([
    searchParams,
    getClientProfile(user.id),
    loadTrainingState(user.id, supabase),
    unread(),
    supabase.from("group_members").select("group:trainer_groups(name)").eq("client_id", user.id).maybeSingle().throwOnError(),
    supabase.from("food_logs").select("kcal, meal").eq("client_id", user.id).eq("eaten_on", today).throwOnError(),
    supabase.from("weight_logs").select("id").eq("client_id", user.id).eq("log_date", today).limit(1).throwOnError(),
    publicReviews(),
  ]);
  if (!p || !loaded) redirect("/profile");
  // марҳилаи нав: сатри мизоҷ ва паёмҳо худи ҳозир иваз шуданд
  const moved = await syncStage(loaded, supabase);
  const state = moved ? (await loadTrainingState(user.id, supabase, true))! : loaded;
  const { data: notes } = moved ? await unread() : firstNotes;
  const medical = p.medical.length > 0;
  const [plan, menu, review] = await Promise.all([
    todayPlan(state),
    medical ? null : getWeekMenu(user.id, p, today),
    askReview(p) ? supabase.from("reviews").select("status").eq("client_id", user.id).maybeSingle() : null,
  ]);
  const day = menu?.week.find((d) => d.date === today) ?? null;
  const logged = new Set((eatenRows ?? []).map((r) => r.meal as Meal));
  const eaten = Math.round((eatenRows ?? []).reduce((s, r) => s + Number(r.kcal), 0));
  const weighDue = isoDow(today) === p.weigh_day && !weighed?.length;
  const row = state.todayRow;
  const step = nextStep({
    workout: medical || plan.kind === "rest" ? "none" : row?.status === "done" ? "done" : row?.started_at ? "started" : "planned",
    weighDue, hour: hourNow(), logged, menu: !!day?.meals.some((m) => m.meal !== "snack" && m.kcal > 0),
  });
  const list = (notes ?? []).map((n) => ({ id: n.id, title: noEmoji(n.title), body: noEmoji(n.body ?? "") }));

  const hello = (
    <header className="-mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
      <h1 className="min-w-0 [overflow-wrap:anywhere] font-display text-lg font-bold">Салом, {givenName(user.full_name)}!</h1>
      <p className="shrink-0 text-sm text-fg-muted">{WEEKDAYS[isoDow(today) - 1].long.toLowerCase()}, {formatISODateTj(today).replace(/ \d{4}$/, "")}</p>
    </header>
  );
  if (p.askHealth) return <div className="space-y-4">{hello}<HealthQuestions /></div>;

  return (
    <div className="space-y-4">
      {hello}
      {sp.finished && row?.status === "done" && <Finished text={state.lastFatigueHigh ? "Тренировкаи навбатӣ 20% кӯтоҳтар мешавад." : undefined} />}
      <NewYear />
      {list.length > 0 && (
        <a href="#payomho" className="flex min-h-11 items-center gap-2 rounded-xl bg-info-soft px-3 text-sm font-semibold text-info-ink">
          <IconBell size={18} className="shrink-0" /><span className="min-w-0 flex-1 py-2 leading-snug">{list[0].title}</span>
          {list.length > 1 && <span className="shrink-0">+{list.length - 1}</span>}<IconChevron size={16} className="shrink-0 rotate-90" />
        </a>
      )}
      {!medical && state.cp.level_offer && <LevelOffer label={LEVEL_LABEL[state.cp.level_offer]} />}
      {!medical && state.deloadOffer && !row && <DeloadOffer />}

      {medical ? (
        <>
          <DoctorFirst flags={p.medical} what="home" />
          <div className="flex items-center justify-between gap-3">
            <p><span className="block text-sm text-fg-muted">Вазни ҳозира</span><b className="num text-2xl">{dec(p.currentWeight)} кг</b></p>
            {step.kind !== "weigh" && <WeighButton start={p.startKg} now={p.currentWeight} goal={p.goalKg} due={weighDue} plain />}
          </div>
        </>
      ) : (
        <>
          {p.keep.since
            ? <KeepTask p={p} state={state} scale={<Scale p={p} button={step.kind !== "weigh"} due={weighDue} />} />
            : <Scale p={p} button={step.kind !== "weigh"} due={weighDue} />}
          {review && !review.error && !review.data && <ReviewAsk />}
          <ComeBack state={state} plan={plan} />
          <TodayWorkout plan={plan} state={state} />
          {day && <TodayFood day={day} eaten={eaten} target={p.targets.kcal} logged={logged} />}
        </>
      )}
      <MainAction step={step} day={day} today={today} p={p} tomorrow={weekKinds(state.cp.training_days, state.cp.stage)[(isoDow(today) % 7) + 1]} medical={medical} />

      {list.length > 0 && (
        <section id="payomho" aria-labelledby="payom-h" className="card scroll-mt-20 px-4 py-3">
          <h2 id="payom-h" className="sec-title pt-1">Паёмҳо</h2>
          <ul className="divide-y divide-line">{list.map((n) => <NotificationItem key={n.id} id={n.id} title={n.title} body={n.body} />)}</ul>
        </section>
      )}
      {!medical && <Week state={state} gym={p.gym?.name ?? null} />}
      {!medical && <Goal p={p} />}
      {!medical && p.risks.length > 0 && (
        <Alert tone="warn" title="Пеш аз оғоз бо духтур маслиҳат кунед">
          Сабаб: {p.risks.map((r) => RISK_LABEL[r]).join(", ")}. Барномаи шумо сабук аст: бе HIIT ва ҷаҳиш.
        </Alert>
      )}
      <More group={myGroup?.group?.name ?? null} telegram={user.telegram_linked} reviews={reviewCount} />
    </div>
  );
}

/** Отзывро 2 ҳафта баъди расидан ба мақсад мепурсем, баъд он танҳо дар «Пешрафт» мемонад */
const askReview = (p: ClientProfile) => !p.medical.length && !!p.keep.reached && keptWeeks(p.keep.reached.date, todayISO()) < 2;

function Scale({ p, button, due }: { p: ClientProfile; button: boolean; due: boolean }) {
  const keep = !!p.keep.since;
  return (
    <div className={`relative ${keep ? "" : "hero-green px-4 pb-3 pt-4"}`}>
      <Link href="/progress" className={`block rounded-xl ${keep ? "" : "on-green"}`}>
        <span className="sr-only">Пешрафт</span>
        <WeightScale side={button} keep={keep} start={p.startKg} now={p.currentWeight} goal={p.goalKg} />
      </Link>
      {button && <div className={`absolute ${keep ? "right-0 top-1.5" : "right-4 top-5"}`}><WeighButton keep={keep} start={p.startKg} now={p.currentWeight} goal={p.goalKg} due={due} /></div>}
    </div>
  );
}

/** Вазифаи алоҳида барои касе, ки ба мақсад расид: вазн дар доираи сабз монад */
function KeepTask({ p, state, scale }: { p: ClientProfile; state: TrainingState; scale: ReactNode }) {
  const { since, reached, lo, hi, below } = p.keep;
  const weeks = keptWeeks(since!, state.today);
  const days = state.week.filter((d) => d.kind !== "rest").length;
  return (
    <section aria-labelledby="keep-h" className="card space-y-3 p-4">
      <div className="flex items-center gap-3">
        <span className={`coin h-11 w-11 ${reached?.date === state.today ? "medal-pop" : ""}`}><IconTrophy size={24} /></span>
        <div className="min-w-0">
          <p className="text-sm text-fg-muted">{weeks ? `Вазнро ${weeks} ҳафта нигоҳ доштед` : reached ? "Табрик! Шумо ба мақсад расидед" : "Вазни шумо дар мақсад аст"}</p>
          <h2 id="keep-h" className="sec-title">Вазифаи нав: вазнро нигоҳ доред</h2>
        </div>
      </div>
      {scale}
      {below
        ? <Alert tone="warn">{`Вазн аз ${dec(lo)} кг поён рафт. Аз норм кам нахӯред, ба ҳар хӯрок каме илова кунед.`}</Alert>
        : <p className="text-sm text-fg-muted">{`Ақрабак бояд дар қисми сабз бошад: аз ${dec(lo)} то ${dec(hi)} кг.`}</p>}
      <KeepWeek weighed={p.weighedThisWeek} done={state.week.filter((d) => d.mark === "done").length} planned={days} />
    </section>
  );
}

/** Тренировкаи охирин гузаронида шуд, имрӯз рӯзи машқ аст: аҳди худи мизоҷро ба ёдаш меорем */
function ComeBack({ state, plan }: { state: TrainingState; plan: DayPlan }) {
  const { missed, todayRow } = state;
  const own = state.cp.training_days.includes(isoDow(state.today));
  if (!missed || !own || plan.kind === "rest" || todayRow?.started_at || state.deloadOffer) return null;
  return (
    <section aria-labelledby="back-h" className="space-y-1 rounded-2xl bg-warn-soft p-4 text-warn-ink">
      <h2 id="back-h" className="font-bold"><span>{WEEKDAYS[missed.dow - 1].long}</span>: <span>машқ гузаронида шуд</span></h2>
      {hasPledge(state.cp.created_at) && <p>Шумо аҳд карда будед: «Агар як рӯзро гузаронам, рӯзи навбатӣ бармегардам».</p>}
      <p>Рӯзи навбатӣ имрӯз аст. Дуюмашро нагузаронед.</p>
    </section>
  );
}

/** Машқи имрӯз: одамча машқи аввалро нишон медиҳад */
function TodayWorkout({ plan, state }: { plan: DayPlan; state: TrainingState }) {
  const row = state.todayRow;
  if (plan.kind === "rest") {
    return (
      <section aria-labelledby="wk-h" className="card flex items-center gap-4 p-3">
        {plan.stopped ? <span className="icon-tile shrink-0 !bg-danger-soft !text-danger-ink"><IconDoctor size={26} /></span> : <Figure slug="brisk_walk" />}
        <div className="min-w-0 flex-1">
          <h2 id="wk-h" className="sec-title">Имрӯз истироҳат</h2>
          <p className="mt-1 text-sm text-fg-muted">{plan.message}</p>
        </div>
      </section>
    );
  }
  const main = plan.sections.find((s) => s.key === "main");
  const slug = (main ?? plan.sections.find((s) => s.items.length))?.items[0]?.slug;
  const done = row?.status === "done";
  return (
    <section aria-labelledby="wk-h">
      <Link href="/workout" className="card card-glow flex items-center gap-4 p-3">
        {slug && <Figure slug={slug} still={done} />}
        <div className="min-w-0 flex-1">
          <h2 id="wk-h" className="sec-title">{plan.title}</h2>
          <p className="mt-0.5 text-sm text-fg-muted">
            <span className="block">{done ? `${plan.minutes} дақиқа` : `Соати ${state.cp.training_time.slice(0, 5)}, ${plan.minutes} дақиқа`}</span>
            <span>{plan.sections.reduce((n, s) => n + s.items.length, 0)} машқ</span>
            {plan.kcal != null && ", "}
            {plan.kcal != null && <span className="font-semibold text-energy-ink">≈ {plan.kcal} ккал</span>}
          </p>
          {done
            ? <p role="status" className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-brand-ink"><IconCheck size={18} strokeWidth={2.6} className="mt-px shrink-0" /> Тренировкаи имрӯз иҷро шуд</p>
            : <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-brand-ink">{state.deload ? "Ҳафтаи сабук: вазн 20% камтар" : "Нақшаро дидан"} <IconChevron size={16} className="shrink-0" /></p>}
        </div>
      </Link>
    </section>
  );
}

function Figure({ slug, still = false }: { slug: string; still?: boolean }) {
  return (
    <PauseOffscreen className="shrink-0">
      <ExerciseFigure slug={slug} label="" still={still} className="fig-comic h-[92px] w-[116px] overflow-hidden rounded-xl" />
    </PauseOffscreen>
  );
}

/** Се хӯроки асосии имрӯз: расм, грамм ва ккал */
function TodayFood({ day, eaten, target, logged }: { day: DayMenu; eaten: number; target: number; logged: ReadonlySet<Meal> }) {
  const meals = MAIN_MEALS.map((k) => day.meals.find((m) => m.meal === k)).filter((m): m is MenuMeal => !!m && m.kcal > 0);
  return (
    <section aria-labelledby="fd-h" className="card card-amber space-y-2.5 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="fd-h" className="sec-title">Хӯроки имрӯз</h2>
        <p className="text-sm text-fg-muted"><b className="num text-base text-fg"><CountUp value={eaten} /></b> / {target} ккал</p>
      </div>
      <div className="progress-track" role="progressbar" aria-label="Калорияи хӯрдашуда" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(eaten, target)}>
        <div className="progress-fill is-energy" style={{ width: `${Math.min(100, Math.round((eaten / target) * 100))}%` }} />
      </div>
      {meals.length ? (
        <ul className="cascade grid grid-cols-3 gap-2.5">
          {meals.map((m) => {
            const name = m.custom?.name ?? m.dish?.name ?? "";
            const done = logged.has(m.meal);
            return (
              <li key={m.meal}>
                <Link href={`/food#${m.meal}`} className="block rounded-xl">
                  <span className="relative block">
                    <LiveDish slug={m.dish?.slug ?? null} name={name} image={m.dish?.image} parts={m.dish?.ingredients} label={m.dish?.label} eager dim={done} className="aspect-square w-full" />
                    {done && <span className="absolute inset-0 grid place-items-center"><span className="coin h-10 w-10"><IconCheck size={24} strokeWidth={2.6} /></span></span>}
                  </span>
                  <span className="mt-1.5 block text-xs font-medium text-fg-muted">{SHORT_MEAL[m.meal as MainMeal]}{done && <span className="sr-only">: хӯрда шуд</span>}</span>
                  <span className="line-clamp-2 text-[13px] font-semibold leading-tight">{name}</span>
                  <span className="mt-0.5 block text-xs text-fg-muted">{m.grams} г · <b className="font-semibold text-energy-ink">{m.kcal} ккал</b></span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Link href="/food" className="tap font-semibold text-brand-ink underline">Менюи имрӯзро дидан</Link>
      )}
    </section>
  );
}

const ATE: Record<MainMeal, string> = { breakfast: "Наҳориро хӯрдам", lunch: "Нисфирӯзиро хӯрдам", dinner: "Шомро хӯрдам" };
const TOMORROW: Record<DayKind, string> = { strength: "Пагоҳ рӯзи қувва.", cardio: "Пагоҳ рӯзи кардио.", rest: "Пагоҳ истироҳати фаъол." };

/** Як тугмаи асосӣ дар минтақаи ангушт: кори навбатии рӯз */
function MainAction({ step, day, today, p, tomorrow, medical }: {
  step: NextStep; day: DayMenu | null; today: string; p: ClientProfile; tomorrow: DayKind; medical: boolean;
}) {
  if (step.kind === "wait" || step.kind === "done") {
    if (medical) return <Link href="/food" className={buttonClass("primary", "min-h-14 text-lg")}>Хӯрокро навиштан</Link>;
    const all = step.kind === "done";
    return (
      <p className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-brand-ink" role="status">
        <span className={`coin h-10 w-10 ${all ? "medal-pop" : ""}`}><IconCheck size={24} strokeWidth={2.6} /></span>
        <span className="text-sm">
          <b className="block text-base">{all ? "Кори имрӯз тамом" : "Ҳоло ҳама кор иҷро шуд"}</b>
          {all ? TOMORROW[tomorrow] : `Навбатӣ: ${SHORT_MEAL[step.meal]}.`}
        </span>
      </p>
    );
  }
  return (
    <div className="main-action">
      {step.kind === "start" && <StartButton label="Оғоз кардани тренировка" href="/workout" />}
      {step.kind === "continue" && <Link href="/workout" className={buttonClass("primary", "min-h-14 text-lg")}><IconPlay size={20} fill="currentColor" /> Давом додани тренировка</Link>}
      {step.kind === "weigh" && <WeighButton main start={p.startKg} now={p.currentWeight} goal={p.goalKg} due plain={medical} keep={!!p.keep.since} />}
      {step.kind === "meal" && (
        <LogMealButton key={step.meal} date={today} meal={step.meal}>
          {ATE[step.meal]} <span className="font-medium">{`≈ ${day?.meals.find((x) => x.meal === step.meal)?.kcal ?? 0} ккал`}</span>
        </LogMealButton>
      )}
    </div>
  );
}

const KIND_ICON = { strength: IconDumbbell, cardio: IconWalk, rest: IconMoon } as const;
const KIND_LABEL: Record<DayKind, string> = { strength: "қувва", cardio: "кардио", rest: "истироҳат" };

function Week({ state, gym }: { state: TrainingState; gym: string | null }) {
  const weeks = STAGE_WEEKS[state.cp.stage];
  const check = state.stageCheck;
  return (
    <section aria-labelledby="week-h" className="space-y-3">
      <h2 id="week-h" className="sec-title">Ин ҳафта</h2>
      <ol className="cascade grid grid-cols-7 gap-1.5">
        {state.week.map((d) => {
          const I = d.mark === "done" ? IconCheck : KIND_ICON[d.kind];
          return (
            <li key={d.date} aria-current={d.date === state.today ? "date" : undefined}
              aria-label={`${WEEKDAYS[d.dow - 1].long}: ${d.kind === "rest" ? KIND_LABEL.rest : `${KIND_LABEL[d.kind]}, ${MARK_LABEL[d.mark]}`}`}
              className={`grid justify-items-center gap-1 rounded-xl py-2 text-xs font-semibold ${MARK_STYLE[d.mark]} ${d.date === state.today && d.mark !== "done" ? "!text-fg ring-2 ring-brand" : ""}`}>
              <span aria-hidden="true">{WEEKDAYS[d.dow - 1].short}</span><I size={20} />
            </li>
          );
        })}
      </ol>
      {state.week.some((d) => d.mark === "missed") && (
        <p className="text-sm text-fg-muted">Тренировкаи гузаронидашуда ҷамъ намешавад: барнома аз рӯзи навбатӣ муқаррарӣ идома меёбад.</p>
      )}
      <div className="card space-y-2 p-4 text-sm">
        <h3 className="font-semibold">Марҳилаи {state.cp.stage} «{STAGE_NAMES[state.cp.stage]}»</h3>
        {weeks ? (
          <>
            <p className="text-fg-muted">
              Ҳафтаи {Math.min(state.stageWeek, weeks)} аз {weeks}
              {check.percent !== null && <>, иҷро: <b className="text-fg">{check.percent}%</b></>}
              {check.daysLeft ? `, то санҷиш ${check.daysLeft} рӯз` : ""}
            </p>
            {check.percent !== null && <div className="progress-track" aria-hidden="true"><div className="progress-fill" style={{ width: `${Math.min(100, check.percent)}%` }} /></div>}
            <p className="text-fg-muted">Барои гузаштан ба марҳилаи навбатӣ {PASS_PERCENT}% тренировкаҳоро иҷро кунед.</p>
          </>
        ) : <p className="text-fg-muted">Марҳилаи охирин: пешрафтро бо вазни гантел пайгирӣ кунед.</p>}
        <p className="text-fg-muted">Сатҳ: <b className="text-fg">{LEVEL_LABEL[state.cp.level]}</b>. {LOCATION_LABEL[state.cp.train_location]}{gym ? `: ${gym}` : ""}</p>
      </div>
    </section>
  );
}

function Goal({ p }: { p: ClientProfile }) {
  const lost = round1(p.startKg - p.currentWeight);
  const left = Math.max(0, round1(p.currentWeight - p.goalKg));
  return (
    <section aria-labelledby="goal-h" className="card card-mint space-y-3 p-4">
      <h2 id="goal-h" className="sec-title">Мақсад: {dec(p.goalKg)} кг</h2>
      <dl className="grid grid-cols-[auto_auto_auto] gap-3 whitespace-nowrap text-sm">
        <div><dt className="text-fg-muted">Кам шуд</dt><dd className="num text-xl font-bold">{dec(Math.max(0, lost))} кг</dd></div>
        {p.keep.since
          ? <div><dt className="text-fg-muted">Доира</dt><dd className="num text-xl font-bold">{dec(p.keep.lo)}–{dec(p.keep.hi)}</dd></div>
          : <div><dt className="text-fg-muted">Монд</dt><dd className="num text-xl font-bold">{dec(left)} кг</dd></div>}
        <div><dt className="text-fg-muted">BMI</dt><dd className="num text-xl font-bold">{dec(p.currentBmi)}</dd></div>
      </dl>
      {p.eta && <p className="text-sm text-fg-muted">Тахминан ба мақсад мерасед: <b className="text-fg">{formatDateTj(p.eta.date)}</b> ({p.eta.weeks} ҳафта, ≈ {dec(p.weeklyKg, 2)} кг дар ҳафта)</p>}
      {p.goalRaised && <p className="text-sm text-warn-ink">Мақсади навишташуда хеле кам буд, бинобар ин онро то {dec(p.goalKg)} кг (BMI 18,5) баланд кардем.</p>}
      <Link href="/progress" className="tap inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink">График ва андозаҳо <IconArrowRight size={16} /></Link>
    </section>
  );
}

function More({ group, telegram, reviews }: { group: string | null; telegram: boolean; reviews: number }) {
  const rows = [
    { href: "/chat", icon: IconChat, title: "Савол диҳед", text: "Дар бораи хӯрок, машқ ва вазн" },
    { href: "/group", icon: IconUsers, title: group ?? "Гурӯҳ ва рейтинг", text: group ? "Рейтинги гурӯҳро бинед" : "Рамзи гурӯҳро аз тренер гиред ва ҳамроҳ шавед" },
    { href: "/exercises", icon: IconBook, title: "Китобхонаи машқҳо", text: "Техника, хатоҳо ва варианти хона" },
    ...(reviews ? [{ href: "/reviews", icon: IconStar, title: "Отзывҳо", text: "Онҳое, ки ба мақсад расиданд, чӣ мегӯянд" }] : []),
    ...(telegram ? [] : [{ href: "/onboarding/telegram", icon: IconBell, title: "Ёдраскуниро фаъол кунед", text: "Дар Telegram ё дар худи телефон" }]),
  ];
  return (
    <ul className="card divide-y divide-line px-4">
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="flex min-h-16 items-center gap-3 py-2.5">
            <span className="coin coin-soft h-10 w-10"><r.icon size={22} /></span>
            <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug [overflow-wrap:anywhere]">{r.title}</b><span className="block text-sm text-fg-muted">{r.text}</span></span>
            <IconChevron size={18} className="shrink-0 text-fg-subtle" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
