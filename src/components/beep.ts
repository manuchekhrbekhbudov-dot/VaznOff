"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Beep } from "@/lib/clock";

/**
 * Садои таймер. Садо пешакӣ ба соати аудио гузошта мешавад, на «ҳангоми 0 шудани рақам»:
 * барои ҳамин он ба браузери дар экрани хомӯш суст кардашуда вобаста нест.
 * Web Audio мусиқии мизоҷро намебандад.
 */
const KEY = "vz-sound";
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

let ctx: AudioContext | null = null;
let live = 0;

/** Баъди `ms`: go — се садои баланд («оғоз кунед» ё «тамом»), вагарна як садои паст («истироҳат»). Бармегардонад: бекор кардан. */
function play(ms: number, go: boolean): () => void {
  try {
    ctx ??= new AudioContext();
    const audio = ctx;
    audio.resume().catch(() => { /* то ламси аввал садо манъ аст */ });
    live++;
    const from = audio.currentTime + ms / 1000;
    const notes = go ? [[0, 880], [0.2, 880], [0.4, 1320]] : [[0, 520]];
    const nodes = notes.map(([at, hz]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = from + at;
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + 0.18);
      return o;
    });
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      if (--live === 0) audio.suspend().catch(() => { /* */ }); // садои дигар нест: батареяро сарф намекунем
    };
    nodes[nodes.length - 1].onended = end;
    return () => {
      if (over || audio.currentTime >= from) return; // садо аллакай баромада истодааст
      nodes.forEach((o) => { o.stop(); o.disconnect(); });
      end();
    };
  } catch {
    return () => { /* браузер садо надорад */ };
  }
}

/** Садо фаъол аст? Интихоб дар телефон нигоҳ дошта мешавад. */
export function useSound(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, read, () => true);
  return [on, () => {
    try { localStorage.setItem(KEY, on ? "off" : "on"); } catch { /* */ }
    listeners.forEach((fn) => fn());
    if (!on) play(0, true); // мизоҷ дарҳол мешунавад, ки садо чӣ хел аст
  }];
}

/** Садоҳои таймери равон. at — лаҳзаи ҳисоб (мс аз соати телефон), null — таймер истодааст. */
export function useBeeps(at: number | null, beeps: readonly Beep[]) {
  const [on] = useSound();
  useEffect(() => {
    if (!on || at == null) return;
    const now = Date.now();
    const cancel = beeps.filter((b) => at + b.ms > now).map((b) => play(at + b.ms - now, b.go));
    return () => cancel.forEach((fn) => fn());
  }, [on, at, beeps]);
}
