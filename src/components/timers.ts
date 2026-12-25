"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useBeeps } from "./beep";
import { claimTimer, releaseTimer } from "./timer-bus";
import { loadClock, saveClock, useNow } from "./useClock";
import {
  END_BEEP, coachAdvance, coachIdle, coachPause, coachResume, coachSeconds, countdownIdle, countdownLeftMs, countdownPause, countdownResume,
  isCoachState, isCountdown, isRunState, runIdle, runMs, runPause, runResume, runSkip, segmentAt, segmentBeeps,
  type CoachState, type Countdown, type RunState, type Segment,
} from "@/lib/clock";

/**
 * Таймерҳои тренировка. Вақт аз соати телефон ҳисоб мешавад (ниг. lib/clock.ts) ва дар хотираи
 * телефон мемонад: экран хомӯш шавад ё саҳифа аз нав кушода шавад, рақам дуруст аст.
 */

/** То таймер меравад, экран худ хомӯш намешавад (агар браузер иҷозат диҳад) */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const get = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }, () => { /* батарея кам ё манъ аст */ });
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", get);
      lock?.release().catch(() => { /* */ });
    };
  }, [active]);
}

function buzz(pattern: number[]) {
  try { navigator.vibrate?.(pattern); } catch { /* */ }
}

/** Дар як вақт танҳо як таймер: таймери дигар оғоз шавад, ин меистад */
function useSingle(running: boolean, pause: () => void) {
  const [id] = useState(() => Symbol("timer"));
  const fn = useRef(pause);
  useEffect(() => { fn.current = pause; });
  useEffect(() => {
    if (!running) return;
    claimTimer(id, () => fn.current());
    return () => releaseTimer(id);
  }, [running, id]);
}

/** Таймери баръакс (гармкунӣ, кашиш, кардио) */
export function useCountdown(seconds: number, storeKey: string) {
  const totalMs = seconds * 1000;
  const [c, setC] = useState<Countdown>(() => countdownIdle(totalMs));
  const now = useNow(c.endsAt != null);
  const leftMs = countdownLeftMs(c, totalMs, now);
  const over = leftMs <= 0;
  const running = c.endsAt != null && !over;
  const commit = (next: Countdown) => { setC(next); saveClock(storeKey, next.endsAt == null && next.leftMs >= totalMs ? null : next); };

  useEffect(() => {
    const t = setTimeout(() => { const v = loadClock(storeKey); if (isCountdown(v, totalMs)) setC(v); }, 0);
    return () => clearTimeout(t);
  }, [storeKey, totalMs]);

  // вақт тамом шуд (шояд вақте экран хомӯш буд): соат меистад
  const finished = c.endsAt != null && over;
  const endsAt = c.endsAt;
  useEffect(() => {
    if (!finished) return;
    if (endsAt != null && Date.now() - endsAt < 3000) buzz([200, 80, 200, 80, 200]);
    const t = setTimeout(() => { const end = { endsAt: null, leftMs: 0 }; setC(end); saveClock(storeKey, end); }, 0);
    return () => clearTimeout(t);
  }, [finished, endsAt, storeKey]);

  useBeeps(c.endsAt, END_BEEP);
  useSingle(running, () => commit(countdownPause(c, totalMs, Date.now())));
  useWakeLock(running);
  return {
    leftMs, over, running, started: leftMs < totalMs,
    start: () => commit(over ? { endsAt: Date.now() + totalMs, leftMs: totalMs } : countdownResume(c, Date.now())),
    pause: () => commit(countdownPause(c, totalMs, Date.now())),
    reset: () => commit(countdownIdle(totalMs)),
  };
}

/** Сетҳо: давр → истироҳат (таймер худ сар мешавад) → давр */
export function useSets(planSets: number, restSec: number, storeKey: string) {
  const [st, setSt] = useState<CoachState>(() => coachIdle(planSets));
  const now = useNow(st.at != null);
  const view = coachAdvance(st, now);
  const running = view.at != null;
  const commit = (next: CoachState) => { setSt(next); saveClock(storeKey, next.phase === "idle" ? null : next); };

  useEffect(() => {
    const t = setTimeout(() => { const v = loadClock(storeKey); if (isCoachState(v)) setSt(v); }, 0);
    return () => clearTimeout(t);
  }, [storeKey]);

  // истироҳат ҳозир тамом шуд (на вақте ки мизоҷ баъдтар баргашт): ларзиш
  const prev = useRef(view.phase);
  const { phase } = view;
  useEffect(() => {
    const end = st.phase === "rest" && st.at != null ? st.at + st.base : null;
    if (prev.current === "rest" && phase === "work" && end != null && now - end < 3000) buzz([180, 80, 180]);
    prev.current = phase;
  }, [phase, st, now]);

  useBeeps(st.phase === "rest" && st.at != null ? st.at + st.base : null, END_BEEP);
  useSingle(running, () => commit(coachPause(st, Date.now())));
  useWakeLock(running);
  return {
    phase, set: view.set, total: view.total, running, sec: coachSeconds(view, now),
    /** мс-и боқимондаи истироҳат, барои ақрабаки равон */
    restLeftMs: phase === "rest" ? Math.max(0, view.base - (view.at == null ? 0 : Math.max(0, now - view.at))) : 0,
    setTotal: (n: number) => setSt((cur) => ({ ...cur, total: n })),
    start: () => commit({ ...view, phase: "work", base: 0, at: Date.now() }),
    pause: () => commit(coachPause(st, Date.now())),
    resume: () => commit(coachResume(st, Date.now())),
    reset: () => commit(coachIdle(planSets)),
    /** «Давр тамом шуд»: охирин бошад — тамом, вагарна истироҳат */
    finishSet: () => {
      const t = Date.now(), cur = coachAdvance(st, t);
      if (cur.set >= cur.total) commit({ ...cur, phase: "done", base: 0, at: null });
      else commit({ ...cur, phase: "rest", base: restSec * 1000, at: t });
    },
    finishAll: () => { const cur = coachAdvance(st, Date.now()); commit({ ...cur, set: cur.total, phase: "done", base: 0, at: null }); },
    skipRest: () => { const t = Date.now(), cur = coachAdvance(st, t); if (cur.phase === "rest") commit({ ...cur, phase: "work", set: cur.set + 1, base: 0, at: t }); },
    extra: () => { const cur = coachAdvance(st, Date.now()); commit({ ...cur, total: cur.total + 1, set: cur.set + 1, phase: "work", base: 0, at: Date.now() }); },
  };
}

/** Давра ва HIIT: кор ва истироҳати ҳамаи машқҳо бо як таймер */
export function useIntervals(segs: readonly Segment[], storeKey: string) {
  const totalMs = useMemo(() => segs.reduce((n, s) => n + s.ms, 0), [segs]);
  const [st, setSt] = useState<RunState>(runIdle);
  const now = useNow(st.at != null, 200);
  const ms = runMs(st, now);
  const cur = segmentAt(segs, ms);
  const over = cur == null;
  const running = st.at != null && !over;
  const commit = (next: RunState) => { setSt(next); saveClock(storeKey, next.at == null && next.base === 0 ? null : next); };

  useEffect(() => {
    const t = setTimeout(() => { const v = loadClock(storeKey); if (isRunState(v, totalMs)) setSt(v); }, 0);
    return () => clearTimeout(t);
  }, [storeKey, totalMs]);

  // ҳар иваз (кор ↔ истироҳат) бо ларзиш
  const index = cur?.index ?? segs.length;
  const prev = useRef(index);
  useEffect(() => {
    if (running && prev.current !== index && index > 0) buzz(segs[index]?.phase === "work" ? [220] : [80, 60, 80]);
    prev.current = index;
  }, [index, running, segs]);
  const finished = st.at != null && over;
  useEffect(() => {
    if (!finished) return;
    const t = setTimeout(() => { const end = { base: totalMs, at: null }; setSt(end); saveClock(storeKey, end); }, 0);
    return () => clearTimeout(t);
  }, [finished, totalMs, storeKey]);

  const beeps = useMemo(() => segmentBeeps(segs), [segs]);
  useBeeps(st.at == null ? null : st.at - st.base, beeps);
  useSingle(running, () => commit(runPause(st, Date.now())));
  useWakeLock(running);
  return {
    over, running, started: ms > 0, index, leftMs: cur?.leftMs ?? 0,
    segment: cur ? segs[cur.index] : null,
    next: cur ? segs.slice(cur.index + 1).find((s) => s.phase === "work") ?? null : null,
    start: () => commit(over ? { base: 0, at: Date.now() } : runResume(st, Date.now())),
    pause: () => commit(runPause(st, Date.now())),
    reset: () => commit(runIdle),
    skip: () => { const t = Date.now(); const n = runSkip(segs, st, t); commit(n.base >= totalMs ? { base: totalMs, at: null } : n); },
    /** Ба аввали порчаи i (масалан ҳаракати навбатии гармкунӣ); равон бошад, равон мемонад */
    go: (i: number) => commit({ base: segs.slice(0, i).reduce((n, s) => n + s.ms, 0), at: running ? Date.now() : null }),
  };
}
