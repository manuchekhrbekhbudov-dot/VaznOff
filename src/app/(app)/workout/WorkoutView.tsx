"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Choice, buttonClass } from "@/components/ui";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { ExerciseInfo, type ExerciseText } from "@/components/ExerciseInfo";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { FeelBad } from "@/components/FeelBad";
import { FigureZoom } from "@/components/FigureZoom";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { SectionIcon } from "@/components/SectionIcon";
import { BigNumber, SetBars } from "@/components/SetProgress";
import { TimeScale } from "@/components/TimeScale";
import { WeightStepper } from "@/components/WeightStepper";
import {
  IconArrowRight, IconBook, IconCheck, IconChevron, IconPause, IconPlay, IconRepeat, IconSmileEasy, IconSmileHard,
  IconSmileOk, IconSwap,
} from "@/components/icons";
import { useCountdown, useIntervals, useSets } from "@/components/timers";
import { loadClock, saveClock, sweepClocks } from "@/components/useClock";
import { intervalSegments, mmss, workRest } from "@/lib/clock";
import { dec } from "@/lib/format";
import type { PlanItem, PlanSection } from "@/lib/training/plan";
import { RATING_HINT, RIR_RULE, type Rating } from "@/lib/training/dumbbell";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { itemLine, itemLoad } from "@/lib/training/text";
import { completeCircuit, completeExercise, finishWorkout, setExerciseWeight, stopFeelingBad, swapExercise } from "@/app/actions/training";

export type SubOption = { id: number; name: string; pain: string | null };
type Logged = Record<number, { rating: string | null; weight: number | null }>;

/** Як истгоҳи тренировка: гармкунӣ, як машқ, тамоми давра ё кардио. Дар як вақт танҳо яктоаш кушода аст. */
type Station = { id: string; kind: "steps" | "sets" | "circuit" | "steady"; section: PlanSection; items: PlanItem[] };

function toStations(sections: PlanSection[]): Station[] {
  return sections.flatMap<Station>((section) => {
    if (!section.items.length) return [{ id: section.key, kind: "steps", section, items: [] }];
    if (section.items.every((i) => workRest(i.reps))) return [{ id: section.key, kind: "circuit", section, items: section.items }];
    return section.items.map((item, n) => ({
      id: `${section.key}-${n}`, kind: section.format === "steady" || section.key === "cardio" ? "steady" : "sets", section, items: [item],
    }));
  });
}

type Done = Record<string, true>;
const isDone = (s: Station, logged: Logged, steps: Done) => (s.kind === "steps" ? !!steps[s.id] : s.items.every((i) => logged[i.exercise_id]));

/** Кори навбатӣ: аввалин истгоҳи иҷронашуда. Гармкунӣ пас аз машқи якум талаб карда намешавад. */
function firstOpen(list: Station[], logged: Logged, steps: Done, after = -1): string | null {
  const started = list.some((s) => s.kind !== "steps" && s.items.some((i) => logged[i.exercise_id]));
  const s = list.find((x, i) => i > after && !isDone(x, logged, steps) && !(x.id === "warmup" && started))
    ?? list.find((x) => !isDone(x, logged, steps) && x.kind !== "steps");
  return s?.id ?? null;
}

type Ctx = {
  workoutId: number; testWeek: boolean; subs: Record<number, SubOption[]>; info: Record<number, ExerciseText>; feedback: Record<number, string>;
  /** истгоҳ тамом шуд: паёмҳо нигоҳ дошта, навбатӣ кушода мешавад */
  onDone: (s: Station, texts?: Record<number, string>) => void;
};

export function WorkoutView({ workoutId, sections, logged, subs, testWeek, info }: {
  workoutId: number; sections: PlanSection[]; logged: Logged; subs: Record<number, SubOption[]>; testWeek: boolean; info: Record<number, ExerciseText>;
}) {
  const router = useRouter();
  const list = useMemo(() => toStations(sections), [sections]);
  const [steps, setSteps] = useState<Done>({});
  const [open, setOpen] = useState<string | null>(() => firstOpen(list, logged, {}));
  const [feedback, setFeedback] = useState<Record<number, string>>({});
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 7000);
    return () => clearTimeout(t);
  }, [note]);
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const doneCount = Object.keys(logged).length;
  const pct = Math.round((doneCount / Math.max(1, total)) * 100);
  const stepsKey = `w${workoutId}:steps`;

  // гармкунии иҷрошуда дар хотираи телефон аст
  const start = useRef({ list, logged });
  useEffect(() => {
    const t = setTimeout(() => {
      sweepClocks();
      const v = loadClock(stepsKey) as Done | null;
      if (!v || typeof v !== "object") return;
      setSteps(v);
      setOpen(firstOpen(start.current.list, start.current.logged, v));
    }, 0);
    return () => clearTimeout(t);
  }, [stepsKey]);

  // истгоҳи навбатӣ кушода шуд: ба болои экран меояд
  const jump = useRef(false);
  useEffect(() => {
    if (!jump.current) return;
    jump.current = false;
    const el = document.getElementById(open ? `st-${open}` : "finish");
    el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [open]);

  const onDone: Ctx["onDone"] = (s, texts) => {
    if (texts) { setFeedback((f) => ({ ...f, ...texts })); setNote(Object.values(texts)[0] || null); }
    const nextSteps: Done = s.kind === "steps" ? { ...steps, [s.id]: true } : steps;
    if (s.kind === "steps") { setSteps(nextSteps); saveClock(stepsKey, nextSteps); }
    const nextLogged = { ...logged };
    for (const i of s.items) nextLogged[i.exercise_id] ??= { rating: null, weight: null };
    jump.current = true;
    setOpen(firstOpen(list, nextLogged, nextSteps, list.indexOf(s)));
  };
  const ctx: Ctx = { workoutId, testWeek, subs, info, feedback, onDone };

  return (
    <div className="space-y-5">
      {/* болотар аз .main-action (20): тугмаи «Ҳолам бад шуд» ҳеҷ гоҳ пӯшида намешавад */}
      <div className="sticky top-16 z-25 -mx-4 border-b border-line bg-canvas px-4 py-2">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Иҷро шуд: {doneCount} аз {total}</p>
            <div className="progress-track mt-1.5" role="progressbar" aria-label="Пешрафти тренировка" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <FeelBad onStop={async () => {
            const r = await stopFeelingBad(workoutId);
            if (!r.ok) return r.error;
            router.push("/home");
            return null;
          }} />
        </div>
        <p role="status" className={note ? "rise-in mt-1.5 flex items-start gap-1.5 text-sm font-semibold text-brand-ink" : "sr-only"}>
          {note && <><IconCheck size={18} strokeWidth={2.6} className="mt-px shrink-0" /> {note}</>}
        </p>
      </div>

      {sections.map((s) => (
        <section key={s.key} aria-labelledby={`sec-${s.key}`} className="space-y-2.5">
          <h2 id={`sec-${s.key}`} className="flex items-center gap-2 text-sm font-semibold text-fg-muted">
            <SectionIcon section={s.key} /> <span>{s.title} · {s.minutes} дақиқа</span>
          </h2>
          {list.filter((x) => x.section === s).map((x) => (
            <div key={x.id} id={`st-${x.id}`} className="scroll-mt-40">
              {open === x.id ? <OpenStation s={x} ctx={ctx} /> : <ClosedStation s={x} ctx={ctx} logged={logged} done={isDone(x, logged, steps)} onOpen={() => setOpen(x.id)} />}
            </div>
          ))}
        </section>
      ))}
      <Finish workoutId={workoutId} all={total > 0 && doneCount >= total} open={open === null} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Истгоҳи пӯшида: як сатр                                               */
/* ------------------------------------------------------------------ */

function ClosedStation({ s, ctx, logged, done, onOpen }: { s: Station; ctx: Ctx; logged: Logged; done: boolean; onOpen: () => void }) {
  if (s.kind === "steps") {
    return (
      <button type="button" onClick={onOpen} className="card flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left">
        <span className="min-w-0 flex-1 text-sm text-fg-muted">{s.section.steps.length} ҳаракат</span>
        {done ? <DoneMark /> : <IconChevron size={18} className="shrink-0 text-fg-subtle" />}
      </button>
    );
  }
  return (
    <div className="card relative">
      {s.items.map((item, n) => {
        const log = logged[item.exercise_id];
        return (
          <div key={item.exercise_id} data-exercise={item.slug} className={`flex items-center gap-3 p-2.5 pr-3.5 ${n ? "border-t border-line" : ""}`}>
            <ExerciseThumb slug={item.slug} image={item.image_url} label={`Намунаи машқ: ${item.name}`} className={log ? "opacity-60" : ""} />
            <span className="min-w-0 flex-1">
              <b className="ex-name block font-semibold leading-snug">{item.name}</b>
              {log
                ? <span className="block text-sm font-semibold text-brand-ink">Иҷро шуд{log.weight ? `, ${dec(log.weight)} кг` : ""}</span>
                : <span className="block text-sm text-fg-muted">{itemLine(item, s.section)}</span>}
              {ctx.feedback[item.exercise_id] && ctx.feedback[item.exercise_id] !== "Қайд шуд" && (
                <span role="status" className="rise-in mt-0.5 block text-sm text-fg-muted">{ctx.feedback[item.exercise_id]}</span>
              )}
            </span>
            {log ? <DoneMark /> : <IconChevron size={18} className="shrink-0 text-fg-subtle" />}
          </div>
        );
      })}
      {!done && <button type="button" onClick={onOpen} aria-label={`Кушодан: ${s.items.map((i) => i.name).join(", ")}`} className="absolute inset-0 rounded-[20px]" />}
    </div>
  );
}

const DoneMark = () => (
  <span className="medal-pop grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-strong text-white"><IconCheck size={18} strokeWidth={2.8} /></span>
);

/* ------------------------------------------------------------------ */
/* Истгоҳи кушода                                                        */
/* ------------------------------------------------------------------ */

function OpenStation({ s, ctx }: { s: Station; ctx: Ctx }) {
  if (s.kind === "steps") return <StepsStation s={s} ctx={ctx} />;
  if (s.kind === "circuit") return <CircuitStation s={s} ctx={ctx} />;
  // калид бо id: пас аз «Иваз кардан» таймери машқи нав аз аввал
  return s.kind === "steady" ? <SteadyStation key={s.items[0].exercise_id} s={s} ctx={ctx} /> : <SetsStation key={s.items[0].exercise_id} s={s} ctx={ctx} />;
}

/** Саҳна: одамчаи калон аз ҳолати аввал то охир, акс ё видеои админ */
function Stage({ item, info }: { item: PlanItem; info?: ExerciseText }) {
  if (item.video_url) return <video src={item.video_url} controls preload="none" playsInline poster={item.image_url ?? undefined} className="aspect-[4/3] w-full rounded-t-[20px] bg-black" />;
  // eslint-disable-next-line @next/next/no-img-element
  if (item.image_url) return <img src={item.image_url} alt={`Намунаи машқ: ${item.name}`} className="aspect-[4/3] w-full rounded-t-[20px] object-cover" />;
  if (!hasExerciseFigure(item.slug)) return null;
  return (
    <FigureZoom slug={item.slug} title={item.name} steps={info?.steps ?? []} href={`/exercises/${item.slug}`} className="overflow-hidden rounded-t-[20px]">
      <PauseOffscreen>
        <ExerciseFigure slug={item.slug} label={`Намунаи машқ: ${item.name}`} className="fig-comic aspect-[16/10] w-full p-1.5" />
      </PauseOffscreen>
    </FigureZoom>
  );
}

function Title({ item, info }: { item: PlanItem; info?: ExerciseText }) {
  const muscles = item.muscles ?? info?.muscles;
  return (
    <div>
      <h3 className="ex-name font-display text-xl font-bold leading-tight">{item.name}</h3>
      {muscles && <p className="mt-0.5 text-sm text-fg-muted">{muscles}</p>}
      {item.replaced_from && <p className="mt-0.5 text-sm text-warn-ink">Ба ҷои «{item.replaced_from}»</p>}
    </div>
  );
}

/** Сатри рақамҳо: сет × такрор, истироҳат, ≈ ккал */
function Facts({ rows }: { rows: (ReactNode | null)[] }) {
  return <p className="flex flex-wrap gap-1.5">{rows.filter(Boolean).map((r, i) => <span key={i}>{r}</span>)}</p>;
}
const Kcal = ({ n }: { n?: number | null }) => (n ? <span className="chip chip-energy">≈ {n} ккал</span> : null);

function More({ item, ctx, children, brief = false }: { item: PlanItem; ctx: Ctx; children?: ReactNode; brief?: boolean }) {
  const info = ctx.info[item.exercise_id];
  const [showSubs, setShowSubs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const subs = ctx.subs[item.exercise_id] ?? [];
  return (
    <div className="space-y-2">
      {!brief && info && info.steps.length > 0 && (
        <details className="group rounded-2xl ring-1 ring-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-3.5 font-semibold [&::-webkit-details-marker]:hidden">
            <IconBook size={20} className="text-brand-ink" /> <span className="flex-1">Чӣ тавр иҷро кардан</span>
            <IconChevron size={18} className="rotate-90 text-fg-subtle transition-transform group-open:-rotate-90" />
          </summary>
          <div className="px-3.5 pb-4 pt-1"><ExerciseInfo info={info} /></div>
        </details>
      )}
      <div className="flex flex-wrap gap-2">
        {!brief && subs.length > 0 && (
          <button type="button" onClick={() => setShowSubs(!showSubs)} aria-expanded={showSubs} className="btn btn-secondary btn-sm px-3"><IconSwap size={18} /> Иваз кардан</button>
        )}
        {children}
      </div>
      {showSubs && (
        <div className="rise-in space-y-2">
          <p className="text-sm text-fg-muted">Агар дард кунад ё асбоб набошад, яктоашро интихоб кунед:</p>
          <ul className="grid gap-2">
            {subs.map((x) => (
              <li key={x.id}>
                <button type="button" data-sub={x.id} disabled={pending} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-[15px] ring-1 ring-line-strong"
                  onClick={() => start(async () => {
                    const r = await swapExercise(ctx.workoutId, item.exercise_id, x.id);
                    if (r.ok) setShowSubs(false); else setError(r.error);
                  })}>
                  <IconSwap size={18} className="shrink-0 text-brand-ink" />
                  <span><b className="font-semibold">{x.name}</b>{x.pain && <span className="text-fg-muted">, ҳангоми дарди {x.pain}</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}

const RATES = [["easy", "Осон", IconSmileEasy], ["ok", "Мӯътадил", IconSmileOk], ["hard", "Душвор", IconSmileHard]] as const;

/** «Чӣ хел буд?»: се тугмаи калон дар минтақаи ангушт */
function Rate({ pending, hint, onRate, children }: { pending: boolean; hint: boolean; onRate: (r: Rating) => void; children?: ReactNode }) {
  return (
    <div className="rise-in space-y-2.5">
      <p className="sec-title text-center">Чӣ хел буд?</p>
      {children}
      <div className="grid grid-cols-3 gap-2">
        {RATES.map(([v, label, Icon]) => (
          <button key={v} type="button" disabled={pending} onClick={() => onRate(v)} className="wk-rate" aria-label={label}>
            <Icon size={28} className="text-brand-ink" /> <span>{label}</span>
            {hint && <small aria-hidden="true">{RATING_HINT[v]}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

function SetsStation({ s, ctx }: { s: Station; ctx: Ctx }) {
  const item = s.items[0];
  const info = ctx.info[item.exercise_id];
  const hold = /\dс|\d с$/.test(item.reps);
  const t = useSets(item.sets, item.rest_sec, `w${ctx.workoutId}:${s.section.key}:${item.exercise_id}:sets`);
  const [weight, setWeight] = useState<number | null>(item.weight_kg);
  const [failedTest, setFailedTest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isMain = s.section.key === "main";

  const save = (rating: Rating | null) => start(async () => {
    const r = await completeExercise({ workoutId: ctx.workoutId, exerciseId: item.exercise_id, weight: item.uses_weight ? weight : null, rating, failedTest });
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, { [item.exercise_id]: r.message ?? "" });
  });

  const resting = t.phase === "rest", over = t.phase === "done";
  const repsNow = hold && t.phase === "work" && (t.running || t.sec > 0) ? <BigNumber text={mmss(t.sec)} unit={`аз ${item.reps}`} />
    : <BigNumber text={item.reps.replace(/ с$/, "")} unit={hold ? "сония" : item.each_side ? "ҳар тараф" : "такрор"} />;
  return (
    <article data-exercise={item.slug} data-open="" className="card">
      <Stage item={item} info={info} />
      <div className="space-y-4 p-4">
        <Title item={item} info={info} />
        <SetBars set={t.set} total={t.total} resting={resting} done={over} />
        {resting ? (
          <div className="space-y-1">
            <p className="flex items-baseline justify-between gap-2 text-sm font-semibold"><span>Истироҳат</span><span className="text-fg-muted">Баъд: давраи {t.set + 1} аз {t.total}</span></p>
            <TimeScale total={item.rest_sec} leftMs={t.restLeftMs} running={t.running} tone="rest" />
          </div>
        ) : !over && (
          <div>
            <p className="text-sm font-semibold">Давраи {t.set} аз {t.total}</p>
            {repsNow}
          </div>
        )}
        {item.uses_weight && !over && (
          <WeightStepper name={item.name} value={weight} range={item.range} perHand={item.dumbbell} onChange={(w) => {
            setWeight(w);
            start(async () => { const r = await setExerciseWeight(ctx.workoutId, item.exercise_id, w); setError(r.ok ? null : r.error); });
          }} />
        )}
        {item.uses_weight && !over && (item.weight_kg == null || ctx.testWeek) && (
          <p className="text-sm text-fg-muted">{RIR_RULE}{ctx.testWeek && item.dumbbell ? " Ин ҳафта вазнро месанҷем: набардоштед, дар охир қайд кунед." : ""}</p>
        )}
        {!over && <Facts rows={[
          <span key="v" className="chip">{item.sets} × {item.reps}{item.each_side ? " ҳар тараф" : ""}</span>,
          <span key="r" className="chip">истироҳат {item.rest_sec === 75 ? "60–90" : item.rest_sec} сония</span>,
          <Kcal key="k" n={item.kcal} />,
        ]} />}
        <More item={item} ctx={ctx} brief={over}>
          {!over && <button type="button" onClick={() => (isMain ? t.finishAll() : save(null))} disabled={pending} className="btn btn-secondary btn-sm px-3"><IconCheck size={18} /> Иҷро кардам</button>}
          {t.phase !== "idle" && <button type="button" onClick={t.reset} className="btn btn-secondary btn-sm px-3"><IconRepeat size={18} /> Аз нав</button>}
        </More>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="main-action on-card">
          {over ? (isMain ? (
            <Rate pending={pending} hint={!hold} onRate={save}>
              {ctx.testWeek && item.dumbbell && (
                <label className="flex min-h-11 items-center gap-2.5 text-sm">
                  <input type="checkbox" checked={failedTest} onChange={(e) => setFailedTest(e.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--brand-strong)]" />
                  12 маротиба бо техникаи дуруст бардошта натавонистам
                </label>
              )}
            </Rate>
          ) : <Button className="min-h-14 text-lg" loading={pending} onClick={() => save(null)}><IconCheck size={24} /> Иҷро кардам</Button>)
            : resting ? (
              <div className="grid grid-cols-[3.5rem_1fr] gap-2">
                <PauseButton running={t.running} onPause={t.pause} onResume={t.resume} />
                <button type="button" onClick={t.skipRest} className={buttonClass("secondary", "min-h-14 text-lg")}>Гузаштан <IconArrowRight size={22} /></button>
              </div>
            ) : hold && !t.running ? <Button className="min-h-14 text-lg" onClick={t.phase === "idle" ? t.start : t.resume}><IconPlay size={20} fill="currentColor" /> {t.sec > 0 ? "Давом" : "Оғоз"}</Button>
              : <Button className="min-h-14 text-lg" onClick={t.finishSet}><IconCheck size={24} /> {t.set >= t.total ? "Давраи охирин тамом" : `Давраи ${t.set} тамом`}</Button>}
        </div>
      </div>
    </article>
  );
}

function PauseButton({ running, onPause, onResume }: { running: boolean; onPause: () => void; onResume: () => void }) {
  return (
    <button type="button" onClick={running ? onPause : onResume} aria-label={running ? "Ист" : "Давом"} className="btn btn-secondary min-h-14 px-0">
      {running ? <IconPause size={24} /> : <IconPlay size={22} fill="currentColor" />}
    </button>
  );
}

/** Тугмаҳои таймер: Оғоз → Ист → Давом; вақт тамом шуд → next */
function TimerAction({ t, next, nextLabel, pending = false }: {
  t: { over: boolean; running: boolean; started: boolean; start: () => void; pause: () => void }; next: () => void; nextLabel: string; pending?: boolean;
}) {
  if (t.over) return <Button className="min-h-14 text-lg" loading={pending} onClick={next}><IconCheck size={24} /> {nextLabel}</Button>;
  if (t.running) return <Button variant="secondary" className="min-h-14 text-lg" onClick={t.pause}><IconPause size={22} /> Ист</Button>;
  return <Button className="min-h-14 text-lg" onClick={t.start}><IconPlay size={20} fill="currentColor" /> {t.started ? "Давом" : "Оғоз"}</Button>;
}

/** Кардио бо як суръат: 20 ё 45 дақиқа */
function SteadyStation({ s, ctx }: { s: Station; ctx: Ctx }) {
  const item = s.items[0];
  const info = ctx.info[item.exercise_id];
  const seconds = s.section.minutes * 60;
  const t = useCountdown(seconds, `w${ctx.workoutId}:${s.id}:${item.exercise_id}`);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const r = await completeExercise({ workoutId: ctx.workoutId, exerciseId: item.exercise_id, weight: null, rating: null });
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, { [item.exercise_id]: r.message ?? "" });
  });
  return (
    <article data-exercise={item.slug} data-open="" className="card">
      <Stage item={item} info={info} />
      <div className="space-y-4 p-4">
        <Title item={item} info={info} />
        <TimeScale total={seconds} leftMs={t.leftMs} running={t.running} />
        <Facts rows={[<Kcal key="k" n={item.kcal} />]} />
        {s.section.note && <p className="text-[15px] text-fg-muted">{s.section.note}</p>}
        <More item={item} ctx={ctx}>
          {!t.over && <button type="button" onClick={save} disabled={pending} className="btn btn-secondary btn-sm px-3"><IconCheck size={18} /> Иҷро кардам</button>}
          {t.started && <button type="button" onClick={t.reset} className="btn btn-secondary btn-sm px-3"><IconRepeat size={18} /> Аз нав</button>}
        </More>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="main-action on-card"><TimerAction t={t} next={save} nextLabel="Иҷро кардам" pending={pending} /></div>
      </div>
    </article>
  );
}

/** Давра (circuit) ё HIIT: як таймер ҳамаи машқҳоро пай дар пай мебарад */
function CircuitStation({ s, ctx }: { s: Station; ctx: Ctx }) {
  const { items, section } = s;
  const wr = workRest(items[0].reps)!;
  const rounds = section.rounds ?? items[0].sets;
  const main = section.key === "main";
  const segs = useMemo(() => intervalSegments(items.length, rounds, wr.work, wr.rest, main ? 90 : wr.rest), [items.length, rounds, wr.work, wr.rest, main]);
  const t = useIntervals(segs, `w${ctx.workoutId}:${s.id}:run`);
  const [asked, setAsked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const seg = t.segment;
  const work = seg?.phase !== "rest";
  // дар истироҳат машқи навбатӣ нишон дода мешавад, то мизоҷ тайёр шавад
  const shown = items[(work ? seg?.item : t.next?.item) ?? 0];
  const over = t.over || asked;
  const save = (rating: Rating | null) => start(async () => {
    const r = await completeCircuit({ workoutId: ctx.workoutId, section: section.key as "main" | "hiit", rating });
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, { [items[items.length - 1].exercise_id]: r.message ?? "" });
  });
  return (
    <article data-open="" className="card">
      <Stage key={shown.slug} item={shown} info={ctx.info[shown.exercise_id]} />
      <div className="space-y-4 p-4">
        <Title item={shown} />
        {!over && (
          <div className="space-y-1">
            <p className="flex items-baseline justify-between gap-2 text-sm font-semibold">
              <span className={work ? "" : "text-fg-muted"}>{!t.started ? "Тайёред?" : work ? "Кор" : "Истироҳат"}</span>
              <span className="text-fg-muted">{seg ? `Давраи ${seg.round} аз ${rounds}, машқи ${(work ? seg.item : t.next?.item ?? 0) + 1} аз ${items.length}` : ""}</span>
            </p>
            <TimeScale total={(seg?.ms ?? wr.work * 1000) / 1000} leftMs={t.leftMs} running={t.running} tone={work ? "work" : "rest"} />
            {t.started && t.next && work && <p className="text-sm text-fg-muted">Баъд: <b className="font-semibold text-fg">{items[t.next.item].name}</b></p>}
          </div>
        )}
        <Facts rows={[<span key="v" className="chip">{rounds} давр × {items.length} машқ</span>, <span key="w" className="chip">{wr.work} сония кор, {wr.rest} истироҳат</span>, <Kcal key="k" n={section.kcal} />]} />
        {section.note && !t.started && <p className="text-[15px] text-fg-muted">{section.note}</p>}
        <ol className="space-y-2">
          {items.map((i, n) => (
            <li key={i.exercise_id} data-exercise={i.slug}>
              <details className={`group rounded-2xl ring-1 ${t.started && !over && seg?.item === n && work ? "ring-2 ring-brand" : "ring-line"}`}>
                <summary className="flex cursor-pointer list-none items-center gap-3 p-2 pr-3 [&::-webkit-details-marker]:hidden">
                  <ExerciseThumb slug={i.slug} image={i.image_url} label={`Намунаи машқ: ${i.name}`} />
                  <span className="min-w-0 flex-1"><b className="ex-name block text-[15px] font-semibold leading-snug">{i.name}</b>{itemLoad(i) && <span className="block text-sm text-fg-muted">{itemLoad(i)}</span>}</span>
                  <IconChevron size={18} className="shrink-0 rotate-90 text-fg-subtle transition-transform group-open:-rotate-90" />
                </summary>
                <div className="space-y-3 p-3 pt-1">
                  {i.uses_weight && <WeightStepper key={i.exercise_id} name={i.name} value={i.weight_kg} range={i.range} perHand={i.dumbbell}
                    onChange={(w) => start(async () => { const r = await setExerciseWeight(ctx.workoutId, i.exercise_id, w); setError(r.ok ? null : r.error); })} />}
                  <More item={i} ctx={ctx} />
                </div>
              </details>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          {!over && <button type="button" onClick={() => { t.pause(); if (main) setAsked(true); else save(null); }} disabled={pending} className="btn btn-secondary btn-sm px-3"><IconCheck size={18} /> Иҷро кардам</button>}
          {(t.started || over) && <button type="button" onClick={() => { t.reset(); setAsked(false); }} className="btn btn-secondary btn-sm px-3"><IconRepeat size={18} /> Аз нав</button>}
        </div>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="main-action on-card">
          {over && main ? <Rate pending={pending} hint={false} onRate={save} /> : t.running ? (
            <div className="grid grid-cols-[1fr_3.5rem] gap-2">
              <Button variant="secondary" className="min-h-14 text-lg" onClick={t.pause}><IconPause size={22} /> Ист</Button>
              <button type="button" onClick={t.skip} aria-label="Гузаштан" className="btn btn-secondary min-h-14 px-0"><IconArrowRight size={24} /></button>
            </div>
          ) : <TimerAction t={{ ...t, over }} next={() => save(null)} nextLabel="Иҷро кардам" pending={pending} />}
        </div>
      </div>
    </article>
  );
}

/** Гармкунӣ ва кашиш: ҳаракатҳо бо одамча ва як таймер */
function StepsStation({ s, ctx }: { s: Station; ctx: Ctx }) {
  const { section } = s;
  const seconds = section.minutes * 60;
  const t = useCountdown(seconds, `w${ctx.workoutId}:${s.id}`);
  const next = () => { t.reset(); ctx.onDone(s); };
  const last = section.key === "cooldown";
  return (
    <article data-open="" className="card space-y-4 p-4">
      <TimeScale total={seconds} leftMs={t.leftMs} running={t.running} />
      <PauseOffscreen>
        <ol className="space-y-2">
          {section.steps.map((line) => {
            const fig = stepFigure(line);
            const [name, how] = line.split(" — ");
            return (
              <li key={line} className="flex items-center gap-3">
                {fig && hasExerciseFigure(fig) && (
                  <FigureZoom slug={fig} title={name} steps={[line, ...(STEP_HOW[fig] ?? [])]} href={STEP_HOW[fig] ? undefined : `/exercises/${fig}`} hint={false} className="h-[60px] w-[76px] shrink-0 rounded-xl">
                    <ExerciseFigure slug={fig} label="" className="fig-comic h-full w-full overflow-hidden rounded-xl" />
                  </FigureZoom>
                )}
                <span className="min-w-0"><b className="block text-[15px] font-semibold leading-snug">{name}</b>{how && <span className="block text-sm text-fg-muted">{how}</span>}</span>
              </li>
            );
          })}
        </ol>
      </PauseOffscreen>
      <div className="main-action on-card">
        {t.over ? <TimerAction t={t} next={next} nextLabel={last ? "Тамом" : "Ба машқҳо"} /> : (
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <TimerAction t={t} next={next} nextLabel="" />
            <button type="button" onClick={next} className="btn btn-secondary min-h-14">Гузаштан <IconArrowRight size={20} /></button>
          </div>
        )}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Анҷом                                                                */
/* ------------------------------------------------------------------ */

function Finish({ workoutId, all, open }: { workoutId: number; all: boolean; open: boolean }) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [fatigue, setFatigue] = useState<"low" | "medium" | "high" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const box = useRef<HTMLElement>(null);
  useEffect(() => { if (asking) box.current?.scrollIntoView({ block: "center" }); }, [asking]);
  return (
    <section ref={box} id="finish" className={`card scroll-mt-40 space-y-3 p-4 ${all || open ? "ring-2 ring-brand" : ""}`}>
      {!asking ? (
        <Button variant={all || open ? "primary" : "secondary"} className="min-h-14 text-lg" onClick={() => setAsking(true)}><IconCheck size={24} /> Тренировка тамом шуд</Button>
      ) : (
        <div className="rise-in space-y-3">
          <p className="sec-title">Чӣ қадар хаста шудед?</p>
          <Choice name="Хастагӣ" columns={3} value={fatigue} onChange={setFatigue} options={[
            { value: "low", label: <span className="grid justify-items-center gap-1 py-1"><IconSmileEasy size={28} />Кам</span> },
            { value: "medium", label: <span className="grid justify-items-center gap-1 py-1"><IconSmileOk size={28} />Мӯътадил</span> },
            { value: "high", label: <span className="grid justify-items-center gap-1 py-1"><IconSmileHard size={28} />Хеле</span> },
          ]} />
          {fatigue === "high" && <p className="text-sm text-fg-muted">Хуб, тренировкаи навбатиро 20% кӯтоҳтар мекунем.</p>}
          {error && <Alert tone="error">{error}</Alert>}
          <Button loading={pending} disabled={!fatigue || pending} className="min-h-14 text-lg" onClick={() => start(async () => {
            const r = await finishWorkout(workoutId, fatigue!);
            if (!r.ok) { setError(r.error); return; }
            router.push("/home?finished=1");
          })}>Нигоҳ доштан</Button>
        </div>
      )}
    </section>
  );
}
