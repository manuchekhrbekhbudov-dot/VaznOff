"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Choice } from "@/components/ui";
import { DeckNav, useDeck } from "@/components/Deck";
import type { ExerciseText } from "@/components/ExerciseInfo";
import { FeelBad } from "@/components/FeelBad";
import { calm } from "@/components/fx";
import { IconCheck, IconSmileEasy, IconSmileHard, IconSmileOk } from "@/components/icons";
import { loadClock, saveClock, sweepClocks } from "@/components/useClock";
import { workRest } from "@/lib/clock";
import { ask } from "@/lib/net";
import type { PlanSection } from "@/lib/training/plan";
import { finishWorkout, stopFeelingBad } from "@/app/actions/training";
import { StationCard, type Ctx, type Logged, type Station, type SubOption } from "./StationCard";

export type { SubOption };

function toStations(sections: PlanSection[]): Station[] {
  return sections.flatMap<Station>((section) => {
    if (!section.items.length) return [{ id: section.key, kind: "steps", section, items: [], tag: section.title }];
    if (section.items.every((i) => workRest(i.reps))) return [{ id: section.key, kind: "circuit", section, items: section.items, tag: section.title }];
    const steady = section.format === "steady" || section.key === "cardio";
    return section.items.map((item, n) => ({
      id: `${section.key}-${n}`, kind: steady ? "steady" : "sets", section, items: [item],
      tag: steady ? section.title : null,
    }));
  });
}

type Done = Record<string, true>;
const isDone = (s: Station, logged: Logged, steps: Done) => (s.kind === "steps" ? !!steps[s.id] : s.items.every((i) => logged[i.exercise_id]));

/** Рақами корти навбатӣ: аввалин иҷронашуда. Гармкунӣ пас аз машқи якум талаб карда намешавад. −1: ҳама тамом. */
function firstOpen(list: Station[], logged: Logged, steps: Done, after = -1): number {
  const started = list.some((s) => s.kind !== "steps" && s.items.some((i) => logged[i.exercise_id]));
  const i = list.findIndex((x, n) => n > after && !isDone(x, logged, steps) && !(x.id === "warmup" && started));
  return i >= 0 ? i : list.findIndex((x) => !isDone(x, logged, steps) && x.kind !== "steps");
}

const name = (s: Station) => s.items.map((i) => i.name).join(", ") || s.section.title;

/**
 * Тренировка бо картаҳо (намунаи №5, ки соҳиби сайт интихоб кард): як машқ — як картаи хурд,
 * бо ангушт ба чапу рост мегузаранд. Дар карта танҳо чизи лозимии ҳозир: одамча, чанд бор ва як тугма.
 */
export function WorkoutView({ workoutId, title, sections, logged: saved, subs, testWeek, info }: {
  workoutId: number; title: string; sections: PlanSection[]; logged: Logged; subs: Record<number, SubOption[]>; testWeek: boolean; info: Record<number, ExerciseText>;
}) {
  const router = useRouter();
  const list = useMemo(() => toStations(sections), [sections]);
  const [steps, setSteps] = useState<Done>({});
  /** ҳозир сабт шуд: тик фавран мебарояд, то саҳифа аз сервер нав шавад */
  const [local, setLocal] = useState<Logged>({});
  const logged = useMemo(() => ({ ...local, ...saved }), [local, saved]);
  const [feedback, setFeedback] = useState<Record<number, string>>({});
  const [note, setNote] = useState<string | null>(null);
  const [dock, setDock] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const { track, at, go } = useDeck(Math.max(0, firstOpen(list, saved, {})));

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(t);
  }, [note]);
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const doneCount = Object.keys(logged).length;
  const pct = Math.round((doneCount / Math.max(1, total)) * 100);
  const stepsKey = `w${workoutId}:steps`;

  // Баъди «Оғоз кардан» саҳифа аз боло сар мешавад, на аз ҷое, ки нақшаро мехонданд. Дар экрани паст (iPhone SE)
  // сарлавҳаи сайт аз болои экран берун меистад: одамча, рақам ва тугма дар як экран меғунҷанд.
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const html = document.documentElement, low = window.innerHeight < 640;
    html.toggleAttribute("data-low", low);
    const top = low ? root.current!.getBoundingClientRect().top + window.scrollY : 0;
    if (window.scrollY !== top) window.scrollTo({ top, behavior: "instant" });
    return () => html.removeAttribute("data-low");
  }, []);

  // гармкунии иҷрошуда дар хотираи телефон аст
  const start = useRef({ list, saved, go });
  useEffect(() => {
    const t = setTimeout(() => {
      sweepClocks();
      const v = loadClock(stepsKey) as Done | null;
      if (!v || typeof v !== "object") return;
      setSteps(v);
      const i = firstOpen(start.current.list, start.current.saved, v);
      if (i >= 0) start.current.go(i, true);
    }, 0);
    return () => clearTimeout(t);
  }, [stepsKey]);

  /** Ба корти i; −1 — ба «Тренировка тамом шуд» */
  const focus = useRef(false);
  const goTo = (i: number) => {
    if (i < 0) { document.getElementById("finish")?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "center" }); return; }
    focus.current = true;
    go(i);
    box.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
  };
  // тугмаи пахшшуда бо карта рафт: фокусро ба карти нав мегузорем (клавиатура ва экранхон)
  useEffect(() => {
    if (!focus.current) return;
    focus.current = false;
    track.current?.children[at]?.querySelector("article")?.focus({ preventScroll: true });
  }, [at, track]);

  // карта тамом шуд: як лаҳза тик, баъд картаи навбатӣ. Агар мизоҷ худаш гузашта бошад, халал намерасонем.
  const [leave, setLeave] = useState<{ from: number; to: number } | null>(null);
  const latest = useRef({ at, goTo });
  useEffect(() => { latest.current = { at, goTo }; });
  useEffect(() => {
    if (!leave) return;
    const t = setTimeout(() => {
      setLeave(null);
      if (latest.current.at === leave.from) latest.current.goTo(leave.to);
    }, calm() ? 250 : 900);
    return () => clearTimeout(t);
  }, [leave]);

  const mark = (next: Done) => { setSteps(next); saveClock(stepsKey, Object.keys(next).length ? next : null); };
  const ctx: Ctx = {
    workoutId, testWeek, subs, info, feedback, dock,
    onDone: (s, log, texts) => {
      // дар зери картаҳо танҳо ҷумлаи якум («Дафъаи навбатӣ: 11 кг»), пурра дар картаи тамомшуда
      if (texts) { setFeedback((f) => ({ ...f, ...texts })); setNote(Object.values(texts)[0]?.split(". ")[0] || null); }
      const nextSteps: Done = s.kind === "steps" ? { ...steps, [s.id]: true } : steps;
      if (s.kind === "steps") mark(nextSteps);
      setLocal((l) => ({ ...l, ...log }));
      const from = list.indexOf(s);
      setLeave({ from, to: firstOpen(list, { ...logged, ...log }, nextSteps, from) });
    },
    onRedo: (s) => mark(Object.fromEntries(Object.entries(steps).filter(([id]) => id !== s.id)) as Done),
    onNext: () => goTo(firstOpen(list, logged, steps, at)),
  };
  const over = firstOpen(list, logged, steps) < 0;

  return (
    <div ref={root} className="-mt-6 space-y-4">
      {/* болотар аз .main-action (20): тугмаи «Ҳолам бад шуд» ҳеҷ гоҳ пӯшида намешавад */}
      <div className="wk-bar sticky z-25 -mx-4 border-b border-line bg-canvas px-4 py-2">
        <h1 className="sr-only">{title}</h1>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Иҷро шуд: {doneCount} аз {total}</p>
            <div className="progress-track mt-1.5" role="progressbar" aria-label="Пешрафти тренировка" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <FeelBad onStop={async () => {
            const r = await ask(() => stopFeelingBad(workoutId));
            if (!r.ok) return r.error;
            router.push("/home");
            return null;
          }} />
        </div>
      </div>

      <div ref={box} className="wk-deck space-y-2">
        <ul ref={track} className="deck">
          {list.map((s, i) => (
            <li key={s.id} id={`st-${s.id}`} data-side={i < at ? "before" : undefined}>
              <StationCard s={s} ctx={ctx} live={i === at} logged={logged} done={isDone(s, logged, steps)} />
              {i !== at && <button type="button" onClick={() => go(i)} aria-label={`Кушодан: ${name(s)}`} className="absolute inset-0 rounded-[22px]" />}
            </li>
          ))}
        </ul>
        <DeckNav done={list.map((s) => isDone(s, logged, steps))} at={at} go={go} prev="Машқи қаблӣ" next="Машқи баъдӣ" note={note} />
      </div>
      <div ref={setDock} />
      <Finish workoutId={workoutId} all={total > 0 && doneCount >= total} open={over} />
    </div>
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
            const r = await ask(() => finishWorkout(workoutId, fatigue!));
            if (!r.ok) { setError(r.error); return; }
            router.push("/home?finished=1");
          })}>Нигоҳ доштан</Button>
        </div>
      )}
    </section>
  );
}
