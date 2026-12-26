"use client";

import { useMemo, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Alert, Button, buttonClass } from "@/components/ui";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import { ExerciseInfo, type ExerciseText } from "@/components/ExerciseInfo";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { FigureZoom } from "@/components/FigureZoom";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { SectionIcon } from "@/components/SectionIcon";
import { SoundButton } from "@/components/TimeScale";
import { WeightStepper } from "@/components/WeightStepper";
import {
  IconArrowRight, IconBook, IconCheck, IconChevron, IconPause, IconPlay, IconRepeat, IconSmileEasy, IconSmileHard,
  IconSmileOk, IconSwap,
} from "@/components/icons";
import { useCountdown, useIntervals, useSets } from "@/components/timers";
import { intervalSegments, mmss, workRest } from "@/lib/clock";
import { dec } from "@/lib/format";
import type { PlanItem, PlanSection } from "@/lib/training/plan";
import { RATING_HINT, RIR_RULE, type Rating } from "@/lib/training/dumbbell";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { stepSegments } from "@/lib/training/step-times";
import { itemLoad } from "@/lib/training/text";
import { completeCircuit, completeExercise, setExerciseWeight, swapExercise } from "@/app/actions/training";
import { ask } from "@/lib/net";

export type SubOption = { id: number; name: string; pain: string | null };
export type Logged = Record<number, { rating: string | null; weight: number | null }>;

/** Як картаи тренировка: гармкунӣ, як машқ, тамоми давра ё кардио. tag — номи қисм дар болои расм (машқҳои асосӣ бе он). */
export type Station = { id: string; kind: "steps" | "sets" | "circuit" | "steady"; section: PlanSection; items: PlanItem[]; tag: string | null };

export type Ctx = {
  workoutId: number; testWeek: boolean; subs: Record<number, SubOption[]>; info: Record<number, ExerciseText>; feedback: Record<number, string>;
  /** ҷои зери картаҳо: тугмаҳои дуюмдараҷа (иваз, ҳамаашро кардам, садо), то худи карта хурд монад */
  dock: HTMLElement | null;
  /** карта тамом шуд */
  onDone: (s: Station, log: Logged, texts?: Record<number, string>) => void;
  /** гармкунӣ ё кашишро аз нав */
  onRedo: (s: Station) => void;
  /** ба корти навбатии иҷронашуда */
  onNext: () => void;
};
type CardProps = { s: Station; ctx: Ctx; live: boolean };

/** live — карта дар миёна аст: одамчааш ҳаракат мекунад ва тугмаҳояш кор мекунанд. Дигарон танҳо намоишанд. */
export function StationCard({ s, ctx, live, logged, done }: CardProps & { logged: Logged; done: boolean }) {
  if (done) return <DoneCard s={s} ctx={ctx} live={live} logged={logged} />;
  if (s.kind === "steps") return <StepsCard s={s} ctx={ctx} live={live} />;
  if (s.kind === "circuit") return <CircuitCard s={s} ctx={ctx} live={live} />;
  // калид бо id: пас аз «Иваз кардан» таймери машқи нав аз аввал
  const key = s.items[0].exercise_id;
  return s.kind === "steady" ? <SteadyCard key={key} s={s} ctx={ctx} live={live} /> : <SetsCard key={key} s={s} ctx={ctx} live={live} />;
}

/* ------------------------------------------------------------------ */
/* Қисмҳои карта                                                         */
/* ------------------------------------------------------------------ */

function Frame({ s, live, slug, pic, mark, children }: { s: Station; live: boolean; slug?: string; pic: ReactNode; mark?: ReactNode; children: ReactNode }) {
  return (
    <article data-exercise={slug} data-open={live ? "" : undefined} inert={!live} tabIndex={-1} className="card wk-card">
      <div data-tag={s.tag ? "" : undefined} className="wk-pic">
        {pic}
        {s.tag && <span className="wk-tag"><SectionIcon section={s.section.key} size={15} className="" /> {s.tag}</span>}
        {mark}
      </div>
      <div className="wk-body">{children}</div>
    </article>
  );
}

/** Дар ин машқҳо сар дар кунҷи рости боло аст: «Чӣ тавр?» ба чап мегузарад, то рӯйро напӯшад */
const HEAD_RIGHT = new Set(["db_row_one_arm", "db_row_bent", "triceps_kickback", "pushup_incline", "burpee"]);

/** Одамча, акс ё видеои админ. Зеркунӣ ба одамча: калон, оҳиста ва «Чӣ тавр иҷро кардан». */
function Pic({ slug, name, live, item, info, steps = [], href }: {
  slug: string; name: string; live: boolean; item?: PlanItem; info?: ExerciseText; steps?: string[]; href?: string;
}) {
  if (item?.video_url) return <video src={item.video_url} controls preload="none" playsInline poster={item.image_url ?? undefined} className="bg-black object-contain" />;
  // eslint-disable-next-line @next/next/no-img-element
  if (item?.image_url) return <img src={item.image_url} alt={`Намунаи машқ: ${name}`} className="object-cover" />;
  if (!hasExerciseFigure(slug)) return <ExerciseThumb slug={slug} className="!h-full !w-full !rounded-none" />;
  return (
    <FigureZoom slug={slug} title={name} steps={steps} info={info} href={href} className="wk-fig"
      hint={live && <span className={`wk-how ${HEAD_RIGHT.has(slug) ? "is-left" : ""}`}><IconBook size={16} /> Чӣ тавр?</span>}>
      <PauseOffscreen className="h-full">
        <ExerciseFigure slug={slug} label={`Намунаи машқ: ${name}`} still={!live} className="fig-comic h-full w-full p-1.5" />
      </PauseOffscreen>
    </FigureZoom>
  );
}
const itemPic = (item: PlanItem, ctx: Ctx, live: boolean) => (
  <Pic slug={item.slug} name={item.name} live={live} item={item} info={ctx.info[item.exercise_id]} href={`/exercises/${item.slug}`} />
);

function Name({ children, item }: { children: ReactNode; item?: PlanItem }) {
  return (
    <div>
      <h2 className="ex-name font-display text-lg font-bold leading-tight">{children}</h2>
      {item?.replaced_from && <p className="mt-0.5 text-sm text-warn-ink">Ба ҷои «{item.replaced_from}»</p>}
    </div>
  );
}

/** Сатри асосӣ: рақами калон ва дар паҳлӯяш як ҷумла. id иваз шавад, рақам аз поён мебарояд. */
function Now({ id, big, unit, side, left }: { id: string; big?: string; unit?: string; side: ReactNode; left?: number }) {
  const time = left == null ? null : mmss(Math.ceil(left / 1000));
  return (
    <div key={id} className="wk-now">
      {time ? <p role="timer" aria-label={`Вақти боқимонда ${time}`} className="wk-num"><span aria-hidden="true">{time}</span></p>
        : <p className="wk-num">{big}{unit && <small> {unit}</small>}</p>}
      <p className="wk-side">{side}</p>
    </div>
  );
}

/** Ранги тугма аз рост ба чап холӣ мешавад: чанд вақт монд (1 → 0) */
const Drain = ({ left }: { left: number }) => <span aria-hidden="true" className="wk-drain" style={{ "--left": Math.max(0, Math.min(1, left)) } as CSSProperties} />;

const Side = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" onClick={onClick} aria-label={label} className="btn btn-secondary wk-small">{children}</button>
);

/** Тугмаҳои таймер: Оғоз → Ист (ранг холӣ мешавад) → Давом; вақт тамом шуд → next. onSkip — «Гузаштан» дар паҳлӯ. */
function TimerButtons({ t, left, next, nextLabel, pending = false, onSkip }: {
  t: { over: boolean; running: boolean; started: boolean; start: () => void; pause: () => void }; left: number;
  next: () => void; nextLabel: string; pending?: boolean; onSkip?: () => void;
}) {
  if (t.over) return <Button className="wk-go" loading={pending} onClick={next}><IconCheck size={24} /> {nextLabel}</Button>;
  return (
    <div className="flex gap-2">
      {t.running
        ? <button type="button" onClick={t.pause} className={buttonClass("secondary", "wk-go")}><Drain left={left} /> <IconPause size={22} /> <span>Ист</span></button>
        : <Button className="wk-go" onClick={t.start}><IconPlay size={20} fill="currentColor" /> {t.started ? "Давом" : "Оғоз"}</Button>}
      {onSkip && <button type="button" onClick={onSkip} className="btn btn-secondary wk-small wk-skip">Гузаштан</button>}
    </div>
  );
}

const RATES = [["easy", "Осон", IconSmileEasy], ["ok", "Мӯътадил", IconSmileOk], ["hard", "Душвор", IconSmileHard]] as const;

/** «Чӣ хел буд?»: се тугма ба ҷои тугмаи асосӣ */
function Rate({ pending, hint, onRate }: { pending: boolean; hint: boolean; onRate: (r: Rating) => void }) {
  return (
    <div className="wk-rates" role="group" aria-label="Чӣ хел буд?">
      {RATES.map(([v, label, Icon]) => (
        <button key={v} type="button" disabled={pending} onClick={() => onRate(v)} className="wk-rate" aria-label={label}>
          <Icon size={28} className="text-brand-ink" /> <span>{label}</span>
          {hint && <small aria-hidden="true">{RATING_HINT[v]}</small>}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Зери карта: он чизҳое, ки на ҳар дафъа лозиманд                        */
/* ------------------------------------------------------------------ */

function Dock({ ctx, live, children }: { ctx: Ctx; live: boolean; children: ReactNode }) {
  return live && ctx.dock ? createPortal(<div className="wk-dock">{children}</div>, ctx.dock) : null;
}

/** Рақамҳои машқ, баъд мушакҳо (ё шарҳи кӯтоҳ) ва тугмаи садо дар як сатр */
const Facts = ({ rows = [], text }: { rows?: (string | null)[]; text?: string | null }) => (
  <div>
    {rows.length > 0 && <p className="flex flex-wrap gap-1.5">{rows.filter(Boolean).map((r) => <span key={r} className="chip">{r}</span>)}</p>}
    <div className="flex items-center gap-2"><p className="flex-1 text-sm text-fg-muted">{text}</p><SoundButton className="shrink-0" /></div>
  </div>
);
const kcal = (n?: number | null) => (n ? `≈ ${n} ккал` : null);

/** «Чӣ тавр иҷро кардан» (агар ба ҷои одамча акс ё видео бошад), «Иваз кардан» ва тугмаҳои хурди дигар */
function More({ item, ctx, brief = false, children }: { item: PlanItem; ctx: Ctx; brief?: boolean; children?: ReactNode }) {
  const info = ctx.info[item.exercise_id];
  const [showSubs, setShowSubs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const subs = ctx.subs[item.exercise_id] ?? [];
  const explain = info && info.steps.length > 0 && (item.video_url || item.image_url || !hasExerciseFigure(item.slug));
  return (
    <div className="space-y-2">
      {!brief && explain && (
        <details className="group rounded-2xl bg-surface ring-1 ring-line">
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
                <button type="button" data-sub={x.id} disabled={pending} className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-surface px-3 text-left text-[15px] ring-1 ring-line-strong"
                  onClick={() => start(async () => {
                    const r = await ask(() => swapExercise(ctx.workoutId, item.exercise_id, x.id));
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

const Small = ({ onClick, disabled, icon, children }: { onClick: () => void; disabled?: boolean; icon: ReactNode; children: ReactNode }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="btn btn-secondary btn-sm px-3">{icon} {children}</button>
);

/* ------------------------------------------------------------------ */
/* Картаҳо                                                               */
/* ------------------------------------------------------------------ */

/** Як машқ: давр → истироҳат (таймер худ сар мешавад) → давр → баҳо */
function SetsCard({ s, ctx, live }: CardProps) {
  const item = s.items[0];
  const info = ctx.info[item.exercise_id];
  const hold = /\dс|\d с$/.test(item.reps);
  const t = useSets(item.sets, item.rest_sec, `w${ctx.workoutId}:${s.section.key}:${item.exercise_id}:sets`);
  const [weight, setWeight] = useState<number | null>(item.weight_kg);
  const [failedTest, setFailedTest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isMain = s.section.key === "main";
  const muscles = item.muscles ?? info?.muscles;

  const save = (rating: Rating | null) => start(async () => {
    const kg = item.uses_weight ? weight : null;
    const r = await ask(() => completeExercise({ workoutId: ctx.workoutId, exerciseId: item.exercise_id, weight: kg, rating, failedTest }));
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, { [item.exercise_id]: { rating, weight: kg } }, { [item.exercise_id]: r.message ?? "" });
  });

  const resting = t.phase === "rest", over = t.phase === "done";
  const counting = hold && t.phase === "work" && (t.running || t.sec > 0);
  const set = `давраи ${t.set} аз ${t.total}`;
  return (
    <Frame s={s} live={live} slug={item.slug} pic={itemPic(item, ctx, live)}>
      <Name item={item}>{item.name}</Name>
      {over ? <Now id="over" big="Офарин" side={isMain ? "чӣ хел буд?" : ""} />
        : resting ? <Now id={`r${t.set}`} left={t.restLeftMs} side="истироҳат" />
          : counting ? <Now id={`s${t.set}`} big={mmss(t.sec)} unit={`аз ${item.reps}`} side={set} />
            : <Now id={`w${t.set}`} big={item.reps.replace(/ с$/, "")} unit={hold ? "сония" : "бор"} side={<>{set}{item.each_side && <span className="block">ҳар тараф</span>}</>} />}
      {item.uses_weight && !over && (
        <WeightStepper compact name={item.name} value={weight} range={item.range} perHand={item.dumbbell} onChange={(w) => {
          setWeight(w);
          start(async () => { const r = await ask(() => setExerciseWeight(ctx.workoutId, item.exercise_id, w)); setError(r.ok ? null : r.error); });
        }} />
      )}
      {over && isMain && ctx.testWeek && item.dumbbell && (
        <label className="flex min-h-11 items-center gap-2.5 text-sm leading-snug">
          <input type="checkbox" checked={failedTest} onChange={(e) => setFailedTest(e.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--brand-strong)]" />
          12 маротиба бо техникаи дуруст бардошта натавонистам
        </label>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      {over ? (isMain ? <Rate pending={pending} hint={!hold} onRate={save} />
        : <Button className="wk-go" loading={pending} onClick={() => save(null)}><IconCheck size={24} /> Иҷро кардам</Button>)
        : resting ? (
          <div className="flex gap-2">
            <Side label={t.running ? "Ист" : "Давом"} onClick={t.running ? t.pause : t.resume}>{t.running ? <IconPause size={24} /> : <IconPlay size={22} fill="currentColor" />}</Side>
            <Button className="wk-go" onClick={t.skipRest}><Drain left={t.restLeftMs / (item.rest_sec * 1000)} /> <span>Гузаштан</span> <IconArrowRight size={22} /></Button>
          </div>
        ) : hold && !t.running ? <Button className="wk-go" onClick={t.phase === "idle" ? t.start : t.resume}><IconPlay size={20} fill="currentColor" /> {t.sec > 0 ? "Давом" : "Оғоз"}</Button>
          : <Button className="wk-go" onClick={t.finishSet}><IconCheck size={24} /> Кардам</Button>}

      <Dock ctx={ctx} live={live}>
        <Facts rows={[`${item.sets} × ${item.reps}${item.each_side ? " ҳар тараф" : ""}`, `истироҳат ${item.rest_sec === 75 ? "60–90" : item.rest_sec} сония`, kcal(item.kcal)]} text={muscles} />
        {item.uses_weight && !over && (item.weight_kg == null || ctx.testWeek) && (
          <p className="text-sm text-fg-muted">{RIR_RULE}{ctx.testWeek && item.dumbbell ? " Ин ҳафта вазнро месанҷем: набардоштед, дар охир қайд кунед." : ""}</p>
        )}
        <More item={item} ctx={ctx} brief={over}>
          {!over && <Small onClick={() => (isMain ? t.finishAll() : save(null))} disabled={pending} icon={<IconCheck size={18} />}>Ҳамаашро кардам</Small>}
          {t.phase !== "idle" && <Small onClick={t.reset} icon={<IconRepeat size={18} />}>Аз нав</Small>}
        </More>
      </Dock>
    </Frame>
  );
}

/** Кардио бо як суръат: 20 ё 45 дақиқа */
function SteadyCard({ s, ctx, live }: CardProps) {
  const item = s.items[0];
  const seconds = s.section.minutes * 60;
  const t = useCountdown(seconds, `w${ctx.workoutId}:${s.id}:${item.exercise_id}`);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const muscles = item.muscles ?? ctx.info[item.exercise_id]?.muscles;
  const save = () => start(async () => {
    const r = await ask(() => completeExercise({ workoutId: ctx.workoutId, exerciseId: item.exercise_id, weight: null, rating: null }));
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, { [item.exercise_id]: { rating: null, weight: null } }, { [item.exercise_id]: r.message ?? "" });
  });
  return (
    <Frame s={s} live={live} slug={item.slug} pic={itemPic(item, ctx, live)}>
      <Name item={item}>{item.name}</Name>
      {s.section.note && <p className="text-sm leading-snug text-fg-muted">{s.section.note}</p>}
      {t.over ? <Now id="over" big="Офарин" side="" /> : <Now id="run" left={t.leftMs} side={kcal(item.kcal)} />}
      {error && <Alert tone="error">{error}</Alert>}
      <TimerButtons t={t} left={t.leftMs / (seconds * 1000)} next={save} nextLabel="Иҷро кардам" pending={pending} />

      <Dock ctx={ctx} live={live}>
        <Facts text={muscles} />
        <More item={item} ctx={ctx}>
          {!t.over && <Small onClick={save} disabled={pending} icon={<IconCheck size={18} />}>Иҷро кардам</Small>}
          {t.started && <Small onClick={t.reset} icon={<IconRepeat size={18} />}>Аз нав</Small>}
        </More>
      </Dock>
    </Frame>
  );
}

/** Давра (circuit) ё HIIT: як таймер ҳамаи машқҳоро пай дар пай мебарад, расм ва ном худ иваз мешаванд */
function CircuitCard({ s, ctx, live }: CardProps) {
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
  const n = (work ? seg?.item : t.next?.item) ?? 0, shown = items[n];
  const over = t.over || asked;
  const save = (rating: Rating | null) => start(async () => {
    const r = await ask(() => completeCircuit({ workoutId: ctx.workoutId, section: section.key as "main" | "hiit", rating }));
    if (!r.ok) { setError(r.error); return; }
    t.reset();
    ctx.onDone(s, Object.fromEntries(items.map((i) => [i.exercise_id, { rating, weight: i.weight_kg }])), { [items[items.length - 1].exercise_id]: r.message ?? "" });
  });
  return (
    <Frame s={s} live={live} pic={<div key={shown.slug} className="wk-turn">{itemPic(shown, ctx, live)}</div>}>
      <Name>{shown.name}</Name>
      {over ? <Now id="over" big="Офарин" side={main ? "чӣ хел буд?" : ""} />
        : <Now id={`${t.index}`} left={seg ? t.leftMs : wr.work * 1000} side={<>
          {t.started && <b className={work ? "text-brand-ink" : ""}>{work ? "Кор" : "Истироҳат"}</b>}
          <span>{`давр ${seg?.round ?? 1} аз ${rounds}`}</span>
          <span>{`машқи ${n + 1} аз ${items.length}`}</span>
        </>} />}
      {error && <Alert tone="error">{error}</Alert>}
      {over && main ? <Rate pending={pending} hint={false} onRate={save} />
        : <TimerButtons t={{ ...t, over }} left={t.leftMs / (seg?.ms ?? 1)} next={() => save(null)} nextLabel="Иҷро кардам" pending={pending} onSkip={t.started ? t.skip : undefined} />}

      <Dock ctx={ctx} live={live}>
        <Facts rows={[`${rounds} давр × ${items.length} машқ`, `${wr.work} сония кор, ${wr.rest} истироҳат`, kcal(section.kcal)]} text={section.note} />
        <div className="flex flex-wrap gap-2">
          {!over && <Small onClick={() => { t.pause(); if (main) setAsked(true); else save(null); }} disabled={pending} icon={<IconCheck size={18} />}>Ҳамаашро кардам</Small>}
          {(t.started || over) && <Small onClick={() => { t.reset(); setAsked(false); }} icon={<IconRepeat size={18} />}>Аз нав</Small>}
        </div>
        <ol className="space-y-2">
          {items.map((i, k) => (
            <li key={i.exercise_id} data-exercise={i.slug}>
              <details className={`group rounded-2xl bg-surface ${t.started && !over && work && n === k ? "ring-2 ring-brand" : "ring-1 ring-line"}`}>
                <summary className="flex cursor-pointer list-none items-center gap-3 p-2 pr-3 [&::-webkit-details-marker]:hidden">
                  <ExerciseThumb slug={i.slug} image={i.image_url} label={`Намунаи машқ: ${i.name}`} />
                  <span className="min-w-0 flex-1"><b className="ex-name block text-[15px] font-semibold leading-snug">{i.name}</b>{itemLoad(i) && <span className="block text-sm text-fg-muted">{itemLoad(i)}</span>}</span>
                  <IconChevron size={18} className="shrink-0 rotate-90 text-fg-subtle transition-transform group-open:-rotate-90" />
                </summary>
                <div className="space-y-3 p-3 pt-1">
                  {i.uses_weight && <WeightStepper name={i.name} value={i.weight_kg} range={i.range} perHand={i.dumbbell}
                    onChange={(w) => start(async () => { const r = await ask(() => setExerciseWeight(ctx.workoutId, i.exercise_id, w)); setError(r.ok ? null : r.error); })} />}
                  <More item={i} ctx={ctx} />
                </div>
              </details>
            </li>
          ))}
        </ol>
      </Dock>
    </Frame>
  );
}

/** Гармкунӣ ва кашиш: як ҳаракат дар як вақт, таймер худ ба навбатӣ мегузарад */
function StepsCard({ s, ctx, live }: CardProps) {
  const { steps, minutes, key } = s.section;
  const segs = useMemo(() => stepSegments(steps, minutes * 60), [steps, minutes]);
  const t = useIntervals(segs, `w${ctx.workoutId}:${s.id}:moves`);
  const seg = t.segment ?? segs[segs.length - 1];
  const rows = useMemo(() => steps.map((line) => { const [name, how] = line.split(" — "); return { line, name, how, fig: stepFigure(line) }; }), [steps]);
  const cur = rows[seg.item];
  const next = () => { t.reset(); ctx.onDone(s, {}); };
  const skip = () => { const i = segs.findIndex((x, k) => k > t.index && x.item > seg.item); if (i < 0) next(); else t.go(i); };
  const pic = (r: (typeof rows)[number], on: boolean) => r.fig && (
    <Pic slug={r.fig} name={r.name} live={on} steps={[r.line, ...(STEP_HOW[r.fig] ?? [])]} href={STEP_HOW[r.fig] ? undefined : `/exercises/${r.fig}`} />
  );
  return (
    <Frame s={s} live={live} pic={<div key={seg.item} className="wk-turn">{pic(cur, live)}</div>}>
      <Name>{cur.name}</Name>
      {t.over ? <Now id="over" big="Офарин" side="" />
        : <Now id={`${t.index}`} left={t.leftMs} side={<><b>{`ҳаракати ${seg.item + 1} аз ${rows.length}`}</b><span>{seg.round > 1 ? "акнун тарафи дигар" : cur.how}</span></>} />}
      <TimerButtons t={t} left={t.leftMs / seg.ms} next={next} nextLabel={key === "cooldown" ? "Тамом" : "Ба машқҳо"} onSkip={skip} />

      <Dock ctx={ctx} live={live}>
        <details className="group rounded-2xl bg-surface ring-1 ring-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 px-3.5 font-semibold [&::-webkit-details-marker]:hidden">
            <span className="flex-1">{`Ҳамаи ${rows.length} ҳаракат, ${minutes} дақиқа`}</span>
            <IconChevron size={18} className="rotate-90 text-fg-subtle transition-transform group-open:-rotate-90" />
          </summary>
          <ol className="space-y-2 px-2.5 pb-3">
            {rows.map((r, k) => (
              <li key={r.line} className={`flex items-center gap-3 rounded-2xl p-1 ${k === seg.item ? "bg-brand-soft" : ""}`}>
                {r.fig && hasExerciseFigure(r.fig) && (
                  <FigureZoom slug={r.fig} title={r.name} steps={[r.line, ...(STEP_HOW[r.fig] ?? [])]} href={STEP_HOW[r.fig] ? undefined : `/exercises/${r.fig}`} hint={false} className="h-[60px] w-[76px] shrink-0 rounded-xl">
                    <ExerciseFigure slug={r.fig} label="" still className="fig-comic h-full w-full overflow-hidden rounded-xl" />
                  </FigureZoom>
                )}
                <span className="min-w-0"><b className="block text-[15px] font-semibold leading-snug">{r.name}</b>{r.how && <span className="block text-sm text-fg-muted">{r.how}</span>}</span>
              </li>
            ))}
          </ol>
        </details>
        <div className="flex flex-wrap gap-2">
          <Small onClick={next} icon={<IconCheck size={18} />}>Ҳамаашро кардам</Small>
          {t.started && <Small onClick={t.reset} icon={<IconRepeat size={18} />}>Аз нав</Small>}
          <SoundButton className="ml-auto" />
        </div>
      </Dock>
    </Frame>
  );
}

/** Картаи тамомшуда: тик, вазн ва маслиҳат барои дафъаи оянда */
function DoneCard({ s, ctx, live, logged }: CardProps & { logged: Logged }) {
  const one = s.items.length === 1 ? s.items[0] : undefined;
  const slug = one?.slug ?? s.items[0]?.slug ?? stepFigure(s.section.steps[0] ?? "");
  const weight = one && logged[one.exercise_id]?.weight;
  const text = s.items.map((i) => ctx.feedback[i.exercise_id]).find((x) => x && x !== "Қайд шуд");
  return (
    <Frame s={s} live={live} slug={one?.slug} pic={slug && (one?.image_url
      // eslint-disable-next-line @next/next/no-img-element
      ? <img src={one.image_url} alt={`Намунаи машқ: ${one.name}`} className="object-cover" />
      : hasExerciseFigure(slug) && <ExerciseFigure slug={slug} label={one ? `Намунаи машқ: ${one.name}` : ""} still className="fig-comic wk-fig p-1.5" />)}
      mark={<span className="wk-medal"><IconCheck size={40} strokeWidth={2.8} /></span>}>
      <Name item={one}>{one?.name ?? s.section.title}</Name>
      {s.items.length > 1 && <ul className="text-sm leading-snug text-fg-muted">{s.items.map((i) => <li key={i.exercise_id} data-exercise={i.slug}>{i.name}</li>)}</ul>}
      <p className="font-semibold text-brand-ink">Иҷро шуд{weight ? `, ${dec(weight)} кг` : ""}</p>
      {/* ҳар ҷумла матни алоҳида: луғати русӣ ва англисӣ ҷумла ба ҷумла тарҷума мекунад */}
      {text && <p className="text-sm text-fg-muted">{text.split(". ").map((x, i, all) => <span key={x}>{x}{i < all.length - 1 ? ". " : ""}</span>)}</p>}
      <div className="flex gap-2 self-end">
        {s.kind === "steps" && <Side label="Аз нав" onClick={() => ctx.onRedo(s)}><IconRepeat size={22} /></Side>}
        <button type="button" onClick={ctx.onNext} className={buttonClass("secondary", "wk-go")}>Давом <IconArrowRight size={22} /></button>
      </div>
    </Frame>
  );
}
