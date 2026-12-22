"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Choice } from "@/components/ui";
import { ExerciseFigure, hasExerciseFigure } from "@/components/ExerciseFigure";
import type { PlanItem, PlanSection } from "@/lib/training/plan";
import { weightWarning, WARNING_TEXT } from "@/lib/training/dumbbell";
import { claimTimer, releaseTimer } from "@/components/timer-bus";
import { loadClock, saveClock, sweepClocks, useNow } from "@/components/useClock";
import { countdownIdle, countdownLeftMs, countdownPause, countdownResume, countdownStart, isCountdown, type Countdown } from "@/lib/clock";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { FigureZoom } from "@/components/FigureZoom";
import { STEP_HOW, stepFigure } from "@/lib/training/step-figures";
import { completeExercise, finishWorkout, setExerciseWeight, swapExercise } from "@/app/actions/training";

export type SubOption = { id: number; name: string; pain: string | null };
type Logged = Record<number, { rating: string | null; weight: number | null }>;

function mmss(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Таймер: барои қисм (дақиқа) ё истироҳат (сония) — бо доираи пешрафт.
 * Вақт аз соати телефон ҳисоб мешавад: экран хомӯш шавад ё мизоҷ аз барнома
 * барояд — вақт меравад; баргардад — рақам дуруст аст. Ҳатто агар саҳифа аз нав
 * кушода шавад, таймер аз хотираи телефон идома меёбад.
 */
function Timer({ seconds, label, compact, storeKey }: { seconds: number; label: string; compact?: boolean; storeKey: string }) {
  const totalMs = seconds * 1000;
  const [c, setC] = useState<Countdown>(() => countdownIdle(totalMs));
  const [id] = useState(() => Symbol("timer"));
  const now = useNow(c.endsAt != null);
  const left = Math.ceil(countdownLeftMs(c, totalMs, now) / 1000);
  const done = left === 0;
  const running = c.endsAt != null && !done;
  const finished = c.endsAt != null && done;

  const commit = (next: Countdown) => {
    setC(next);
    saveClock(storeKey, next.endsAt == null && next.leftMs >= totalMs ? null : next);
  };

  // Пас аз аз нав кушодани саҳифа — таймерро аз хотираи телефон бармегардонад
  useEffect(() => {
    const t = setTimeout(() => {
      const saved = loadClock(storeKey);
      if (isCountdown(saved, totalMs)) setC(saved);
    }, 0);
    return () => clearTimeout(t);
  }, [storeKey, totalMs]);

  // Вақт тамом шуд (шояд вақте экран хомӯш буд) — соат меистад
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => {
      const end = { endsAt: null, leftMs: 0 };
      setC(end);
      saveClock(storeKey, end);
    }, 0);
    return () => clearTimeout(t);
  }, [finished, storeKey]);

  // Дар як вақт танҳо як таймер: таймери дигар оғоз шавад — ин меистад (вақташ нигоҳ дошта мешавад)
  useEffect(() => {
    if (!running) return;
    claimTimer(id, () => setC((cur) => {
      const paused = countdownPause(cur, totalMs, Date.now());
      saveClock(storeKey, paused);
      return paused;
    }));
    return () => releaseTimer(id);
  }, [running, id, totalMs, storeKey]);

  const C = 2 * Math.PI * 20;
  return (
    <div className={`wk-timer ${running ? "is-running" : ""} ${done ? "is-done" : ""} ${compact ? "is-compact" : ""}`}>
      <span className="wk-ring" aria-hidden="true">
        <svg viewBox="0 0 48 48">
          <circle className="bg" cx="24" cy="24" r="20" />
          <circle className="fg" cx="24" cy="24" r="20" strokeDasharray={C} strokeDashoffset={C * (1 - left / seconds)} />
        </svg>
      </span>
      <span className="wk-time font-mono" aria-live="polite">{done ? "✓ Тамом" : mmss(left)}</span>
      <button type="button" className="wk-tbtn" onClick={() => {
        const now = Date.now();
        if (done) commit(countdownStart(totalMs, now));
        else if (running) commit(countdownPause(c, totalMs, now));
        else commit(countdownResume(c, now));
      }}>
        <span className="ico" aria-hidden="true">{running ? "❚❚" : done ? "↻" : "▶"}</span>
        {running ? "Ист" : done ? "Аз нав" : label}
      </button>
      {!running && left !== seconds && !done && (
        <button type="button" onClick={() => commit(countdownIdle(totalMs))} className="wk-chip px-3" aria-label="Аз нав">↻</button>
      )}
    </div>
  );
}

const SECTION_ICON: Record<string, string> = { warmup: "🔥", main: "💪", hiit: "⚡", cardio: "🏃", cooldown: "🧘" };

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** Конфетти пас аз «Иҷро кардам» */
function Burst() {
  return (
    <span className="wk-burst" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const d = 60 + (i % 3) * 22;
        return <i key={i} style={{ "--x": `${Math.round(Math.cos(a) * d)}px`, "--y": `${Math.round(Math.sin(a) * d - 20)}px`, "--r": `${(i % 2 ? 1 : -1) * (180 + i * 25)}deg`, animationDelay: `${(i % 4) * 25}ms` } as React.CSSProperties} />;
      })}
    </span>
  );
}

function itemLine(item: PlanItem, section: PlanSection) {
  if (section.key === "cardio") return item.reps;
  const parts = [section.format === "circuit" || section.format === "interval" ? `${section.rounds} давр × ${item.reps}` : `${item.sets} × ${item.reps}`];
  if (item.uses_weight) {
    if (item.weight_kg != null) parts.push(`${item.dumbbell ? "гантел" : "вазн"} ${item.weight_kg} кг`);
    else parts.push("вазнро худатон интихоб кунед");
  }
  if (section.format === "sets") parts.push(`истироҳат ${item.rest_sec === 75 ? "60–90" : item.rest_sec} сония`);
  return parts.join(" — ");
}

function ExerciseCard({ item, index, section, workoutId, logged, subs, testWeek, onMessage, steps }: {
  item: PlanItem; index: number; section: PlanSection; workoutId: number; logged?: Logged[number]; subs: SubOption[]; steps: string[];
  testWeek: boolean; onMessage: (m: { ok: boolean; text: string }) => void;
}) {
  const [pending, start] = useTransition();
  const [weight, setWeight] = useState<number | null>(item.weight_kg);
  const [confirmHeavy, setConfirmHeavy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [failedTest, setFailedTest] = useState(false);
  const [showSubs, setShowSubs] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const isMain = section.key === "main";
  const done = !!logged;
  const warn = weight != null && item.range ? weightWarning(weight, item.range) : null;

  const saveWeight = (w: number) => {
    setWeight(w);
    start(async () => {
      const r = await setExerciseWeight(workoutId, item.exercise_id, w);
      if (!r.ok) onMessage({ ok: false, text: r.error });
    });
  };
  const changeWeight = (w: number) => {
    const next = Math.max(1, Math.min(150, Math.round(w * 2) / 2));
    if (item.range && weightWarning(next, item.range) === "too_heavy" && !confirmHeavy) {
      setWeight(next);
      setConfirmHeavy(true);
      return;
    }
    saveWeight(next);
  };
  const complete = (rating: "easy" | "ok" | "hard" | null) => start(async () => {
    const r = await completeExercise({ workoutId, exerciseId: item.exercise_id, weight, rating, failedTest });
    onMessage(r.ok ? { ok: true, text: `${item.name}: ${r.message}` } : { ok: false, text: r.error });
    if (r.ok) setJustDone(true);
    setAsking(false);
  });

  return (
    <div className={`wk-ex rise-in space-y-3 ${done ? "is-done" : ""}`} style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }} data-exercise={item.slug}>
      {justDone && done && <Burst />}
      <span className="wk-num" aria-hidden="true">{done ? "✓" : index + 1}</span>
      <div className="flex gap-3">
        {!item.image_url && hasExerciseFigure(item.slug) ? (
          <FigureZoom slug={item.slug} title={item.name} steps={steps} href={`/exercises/${item.slug}`}
            className="wk-thumb h-20 w-24 shrink-0 bg-muted">
            <ExerciseFigure slug={item.slug} label={`Намунаи машқ: ${item.name}`} className="fig-comic h-full w-full p-0.5" />
          </FigureZoom>
        ) : (
          <Link href={`/exercises/${item.slug}`} aria-label={`Чӣ тавр иҷро кардан: ${item.name}`}
            className="wk-thumb flex h-20 w-24 shrink-0 items-center justify-center bg-muted text-center text-[11px] leading-tight text-fg-subtle ring-brand focus-visible:ring-2">
            {/* аксҳо аз захираи худи мо, ҳангоми бор кардан фишурда мешаванд */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.image_url ? <img src={item.image_url} alt="" className="h-full w-full object-cover" />
              : hasExerciseFigure(item.slug) ? <ExerciseFigure slug={item.slug} label={`Намунаи машқ: ${item.name}`} className="fig-comic h-full w-full p-0.5" />
              : "Акс ҳоло нест"}
          </Link>
        )}
        <div className="min-w-0 flex-1 self-center">
          <p className="font-bold leading-snug">{item.name}{item.name_alt && <span className="font-normal text-fg-subtle"> ({item.name_alt})</span>}</p>
          <p className="mt-0.5 text-sm text-fg-muted">{itemLine({ ...item, weight_kg: weight }, section)}</p>
          {item.replaced_from && <p className="text-xs text-warn-ink">Ба ҷои «{item.replaced_from}»</p>}
        </div>
      </div>
      {item.video_url && (
        <video src={item.video_url} controls preload="none" playsInline className="w-full rounded-xl bg-black" />
      )}

      {item.uses_weight && !done && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="wk-stepper">
              <button type="button" aria-label="Вазнро кам кардан" disabled={pending}
                onClick={() => changeWeight((weight ?? item.range?.min ?? 10) - 1)}>−</button>
              <input type="number" inputMode="decimal" step="0.5" min={1} max={150} aria-label={`Вазн барои ${item.name}`}
                value={weight ?? ""} placeholder="кг"
                onChange={(e) => setWeight(e.target.value === "" ? null : Number(e.target.value))}
                onBlur={(e) => e.target.value !== "" && changeWeight(Number(e.target.value))} />
              <button type="button" aria-label="Вазнро зиёд кардан" disabled={pending}
                onClick={() => changeWeight((weight ?? item.range?.min ?? 10) + 1)}>+</button>
            </div>
            <span className="text-sm font-semibold text-fg-muted">кг{item.dumbbell ? " (ҳар даст)" : ""}</span>
          </div>
          {item.range && <p className="text-xs text-fg-subtle">Тавсия барои шумо: {item.range.min}–{item.range.max} кг</p>}
          {confirmHeavy && weight != null && (
            <Alert tone="warn" title={WARNING_TEXT.too_heavy}>
              <div className="mt-2 flex gap-2">
                <Button className="w-auto px-4" onClick={() => { setConfirmHeavy(false); saveWeight(weight); }}>Ҳа, боварӣ дорам</Button>
                <Button variant="secondary" className="w-auto px-4" onClick={() => { setConfirmHeavy(false); setWeight(item.weight_kg); }}>Не</Button>
              </div>
            </Alert>
          )}
          {!confirmHeavy && warn === "above_norm" && <p className="text-sm font-semibold text-warn-ink">{WARNING_TEXT.above_norm}</p>}
        </div>
      )}

      {done ? (
        <p className="wk-done-badge"><span className="tick"><CheckIcon /></span>Иҷро шуд{logged?.weight ? ` · ${logged.weight} кг` : ""}</p>
      ) : asking ? (
        <div className="space-y-2">
          <p className="font-semibold">Чӣ хел буд?</p>
          {testWeek && item.dumbbell && (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" checked={failedTest} onChange={(e) => setFailedTest(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--brand)]" />
              12 маротиба бо техникаи дуруст бардошта натавонистам
            </label>
          )}
          <div className="grid grid-cols-3 gap-2">
            {([["easy", "Осон"], ["ok", "Мӯътадил"], ["hard", "Душвор"]] as const).map(([v, l]) => (
              <button key={v} type="button" disabled={pending} onClick={() => complete(v)} className="wk-rate">
                <span className="emo" aria-hidden="true">{{ easy: "😌", ok: "🙂", hard: "🥵" }[v]}</span>{l}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button className="wk-do w-auto min-w-36 flex-1 whitespace-nowrap px-4" loading={pending} disabled={pending} onClick={() => (isMain ? setAsking(true) : complete(null))}>
            <CheckIcon /> Иҷро кардам
          </Button>
          {section.format === "sets" && <Timer seconds={item.rest_sec} label="Истироҳат" compact storeKey={`w${workoutId}:${section.key}:${item.exercise_id}:rest`} />}
        </div>
      )}

      {!done && subs.length > 0 && (
        <div>
          <button type="button" onClick={() => setShowSubs(!showSubs)} className="wk-chip" aria-expanded={showSubs}>
            <span aria-hidden="true">{showSubs ? "✕" : "⇄"}</span>
            {showSubs ? "Пӯшидан" : "Иваз кардан (дард ё асбоб нест)"}
          </button>
          {showSubs && (
            <div className="mt-1 grid gap-2 pt-1">
              {subs.map((s) => (
                <button key={s.id} type="button" disabled={pending}
                  onClick={() => start(async () => {
                    const r = await swapExercise(workoutId, item.exercise_id, s.id);
                    onMessage(r.ok ? { ok: true, text: r.message ?? "" } : { ok: false, text: r.error });
                    setShowSubs(false);
                  })}
                  className="rise-in flex min-h-11 items-center gap-2 rounded-2xl bg-canvas px-3 text-left text-sm ring-1 ring-line transition hover:ring-brand-line active:scale-[0.99]">
                  <span aria-hidden="true" className="text-brand-ink">⇄</span>
                  <span>{s.name}{s.pain && <span className="text-fg-subtle"> · ҳангоми дарди {s.pain}</span>}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function WorkoutView({ workoutId, sections, logged, subs, testWeek, techniques = {} }: {
  workoutId: number; sections: PlanSection[]; logged: Logged; subs: Record<number, SubOption[]>; testWeek: boolean;
  techniques?: Record<number, string[]>;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [fatigue, setFatigue] = useState<"low" | "medium" | "high" | null>(null);
  const [pending, start] = useTransition();
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  const doneCount = Object.keys(logged).length;

  const pct = Math.round((doneCount / Math.max(1, total)) * 100);
  const C = 2 * Math.PI * 16;
  const allDone = total > 0 && doneCount === total;
  useEffect(() => sweepClocks(), []);

  return (
    <div className="space-y-4">
      <div className="glass sticky top-14 z-10 -mx-4 flex items-center gap-3 border-b border-line px-4 py-2.5">
        <span className="wk-pct" aria-hidden="true">
          <svg viewBox="0 0 40 40">
            <circle className="bg" cx="20" cy="20" r="16" />
            <circle className="fg" cx="20" cy="20" r="16" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} />
          </svg>
          <span>{pct}%</span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-sm font-semibold">
            <span>Иҷро шуд: {doneCount} аз {total}</span>
            {allDone && <span className="text-brand-ink">🎉</span>}
          </div>
          <div className="progress-track mt-1.5" role="progressbar" aria-label="Пешрафти тренировка" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      {msg && <div key={msg.text} className="rise-in"><Alert tone={msg.ok ? "success" : "error"}>{msg.text}</Alert></div>}

      {sections.map((s, si) => (
        <Card key={s.key} className="rise-in space-y-4" style={{ animationDelay: `${si * 70}ms` }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className={`wk-sec-ico is-${s.key}`} aria-hidden="true">{SECTION_ICON[s.key] ?? "•"}</span>
              <h2 className="text-lg font-bold leading-tight">{s.title} <span className="block text-sm font-medium text-fg-subtle">{s.minutes} дақиқа</span></h2>
            </div>
            <Timer seconds={s.minutes * 60} label="Оғоз" storeKey={`w${workoutId}:${s.key}`} />
          </div>
          {s.note && <p className="rounded-2xl bg-canvas px-3 py-2 text-sm text-fg-muted">{s.note}</p>}
          {s.steps.length > 0 && (
            <PauseOffscreen>
              <ol className="wk-steps has-fig">
                {s.steps.map((t) => {
                  const fig = stepFigure(t);
                  return (
                    <li key={t}>
                      {fig && hasExerciseFigure(fig) && (
                        <FigureZoom slug={fig} title={t.split(" — ")[0]} steps={[t, ...(STEP_HOW[fig] ?? [])]}
                          href={STEP_HOW[fig] ? undefined : `/exercises/${fig}`} className="h-14 w-[72px] shrink-0 rounded-xl">
                          <ExerciseFigure slug={fig} label="" className="fig-comic h-full w-full rounded-xl ring-1 ring-line" />
                        </FigureZoom>
                      )}
                      <span className="self-center">{t}</span>
                    </li>
                  );
                })}
              </ol>
            </PauseOffscreen>
          )}
          {s.items.map((i, idx) => (
            <ExerciseCard key={i.exercise_id} item={i} index={idx} section={s} workoutId={workoutId} logged={logged[i.exercise_id]}
              subs={subs[i.exercise_id] ?? []} testWeek={testWeek} onMessage={setMsg} steps={techniques[i.exercise_id] ?? []} />
          ))}
        </Card>
      ))}

      <Card className={`space-y-3 ${allDone ? "ring-2 ring-brand" : ""}`}>
        {!finishing ? (
          <Button className={allDone ? "btn-shine btn-pulse" : ""} onClick={() => setFinishing(true)}>
            <span aria-hidden="true">🏁</span> Тренировка тамом шуд
          </Button>
        ) : (
          <div className="rise-in space-y-3">
            <p className="font-bold">Чӣ қадар хаста шудед?</p>
            <Choice name="Хастагӣ" columns={3} value={fatigue} onChange={setFatigue}
              options={[
                { value: "low", label: <><span aria-hidden="true" className="block text-xl">😊</span>Кам</> },
                { value: "medium", label: <><span aria-hidden="true" className="block text-xl">😅</span>Мӯътадил</> },
                { value: "high", label: <><span aria-hidden="true" className="block text-xl">😫</span>Хеле</> },
              ]} />
            <Button loading={pending} disabled={!fatigue || pending} onClick={() => start(async () => {
              const r = await finishWorkout(workoutId, fatigue!);
              if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
              router.push("/home?finished=1");
            })}>Нигоҳ доштан</Button>
          </div>
        )}
      </Card>
    </div>
  );
}
