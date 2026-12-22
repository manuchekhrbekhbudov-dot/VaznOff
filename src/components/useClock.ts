"use client";

import { useEffect, useState } from "react";

/**
 * Вақти ҳозира барои таймерҳо. Вақте active аст, ҳар ~¼ сония ва фавран
 * ҳангоми бозгашт ба барнома (экран фурӯзон шуд, аз барномаи дигар баргашт)
 * нав мешавад — барои ҳамин рақам дарҳол дуруст аст.
 */
export function useNow(active: boolean, everyMs = 250): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, everyMs);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("pageshow", tick);
    window.addEventListener("focus", tick);
    return () => {
      clearTimeout(first);
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("pageshow", tick);
      window.removeEventListener("focus", tick);
    };
  }, [active, everyMs]);
  return now;
}

/*
 * Таймер дар хотираи телефон (localStorage) нигоҳ дошта мешавад: агар телефон
 * саҳифаро «кушад» ва баъд аз нав кушояд, таймер аз ҳамон ҷо идома меёбад.
 * Танҳо вақт нигоҳ дошта мешавад — ягон маълумоти шахсӣ не. 12 соат пас худ нест мешавад.
 */
const PREFIX = "vz-timer:";
const TTL_MS = 12 * 60 * 60 * 1000;

export function loadClock(key: string): unknown {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const v = JSON.parse(raw) as { savedAt?: number; data?: unknown };
    if (typeof v?.savedAt !== "number" || Date.now() - v.savedAt > TTL_MS) {
      localStorage.removeItem(PREFIX + key);
      return null;
    }
    return v.data ?? null;
  } catch {
    return null;
  }
}

export function saveClock(key: string, data: unknown) {
  try {
    if (data == null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch { /* хотира пур ё баста аст — таймер бе он ҳам кор мекунад */ }
}

/** Таймерҳои кӯҳнаро (зиёда аз 12 соат) аз хотира тоза мекунад */
export function sweepClocks() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) loadClock(k.slice(PREFIX.length));
    }
  } catch { /* */ }
}
