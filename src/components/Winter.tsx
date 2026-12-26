"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { snowfall, sparkle, watchSpeed, wave } from "./fx";

/** Ҳангоми машқ ҳеҷ чиз набояд диққатро гирад: он ҷо барф нест */
const quiet = (path: string) => path === "/workout" || path.startsWith("/exercises/");

/** Чизҳое, ки аз пахш мавҷ медиҳанд */
const PRESS = ":is(.btn, .tab-chip, .sheet-step, .day-tab, .wk-stepper button):not(:disabled, [aria-disabled=\"true\"]), a.card, button.card, [role=\"radio\"], [role=\"checkbox\"], summary";

/** Паси ҳамаи саҳифаҳо: дурахши шимолӣ ва барф. Танҳо дар зимистон намоён аст (data-season, layout.tsx). nav — менюи поён ҳаст */
export function WinterSky({ nav = false }: { nav?: boolean }) {
  const path = usePathname(), still = quiet(path);
  const canvas = useRef<HTMLCanvasElement>(null);

  // барф баъди кушодани ҳар саҳифа 25 сония меборад, баъд меистад: батарея сарф намешавад
  useEffect(() => {
    const c = canvas.current;
    if (!c || still || !document.documentElement.dataset.season) return;
    return snowfall(c, { count: innerWidth < 700 ? 34 : 70, seconds: 25, under: document.querySelector(".land-hero"), shade: document.documentElement.dataset.theme !== "dark" });
  }, [path, still]);

  useEffect(() => (document.documentElement.dataset.season ? watchSpeed() : undefined), []);

  // пахш: мавҷ аз ҷои ангушт; дар тугмаи асосӣ барфакҳо ҳам (ҳангоми машқ танҳо мавҷ)
  useEffect(() => {
    const tap = (e: PointerEvent) => {
      const at = e.target as Element, b = at.closest?.(PRESS);
      if (b && e.button === 0) wave(b, e.clientX, e.clientY);
      if (!still && at.closest?.(".btn-primary:not(:disabled), .btn-white, .tabbar-glass")) sparkle(e.clientX, e.clientY);
    };
    document.addEventListener("pointerdown", tap, { passive: true });
    return () => document.removeEventListener("pointerdown", tap);
  }, [still]);

  return (
    <div aria-hidden="true" className="winter-sky" data-nav={nav || undefined} data-still={still || undefined}>
      <span key={path} className="aurora"><i /><i /><i /></span>
      {!still && <canvas ref={canvas} />}
    </div>
  );
}

/** Барф дар дохили як блок, то вақте ки он дар экран аст */
export function Snow({ count = 26, big, seconds = 40 }: { count?: number; big?: number; seconds?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c || !document.documentElement.dataset.season) return;
    return snowfall(c, { count, big, seconds });
  }, [count, big, seconds]);
  return <canvas ref={canvas} aria-hidden="true" className="snow-in" />;
}
