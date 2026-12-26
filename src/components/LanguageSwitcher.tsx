"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/config";
import { Flag } from "./Flags";

/** Баландии як сатри чарх (px) — бо .lang-wheel дар globals.css якхела */
const ROW = 52;
const N = LOCALES.length;
const index = (pos: number) => ((Math.round(pos) % N) + N) % N;
/** Масофаи сатр аз мобайн дар чархи давра (-1.5…1.5): -1 боло, 0 мобайн, 1 поён */
const wrap = (x: number) => { const d = ((x % N) + N) % N; return d > N / 2 ? d - N : d; };

/** Ҷойи сатр: аз паси ангушт меравад; дар канор (±1.5) нонамоён мешавад, то гузаштанаш ба тарафи дигар дида нашавад */
function rowStyle(d: number): React.CSSProperties {
  const a = Math.abs(d);
  return {
    transform: `translateY(${d * ROW}px) perspective(260px) rotateX(${-36 * d}deg) scale(${1 - 0.06 * Math.min(a, 1)})`,
    opacity: a <= 1 ? 1 - 0.35 * a : Math.max(0, 1.3 * (1.5 - a)),
    zIndex: a < 0.5 ? 1 : 0,
  };
}

/**
 * Забон чун чархи iPhone: Тоҷикӣ / Русский / English. Чарх аз паси ангушт мегардад;
 * забоне, ки дар мобайн меистад (ё пахш мешавад), интихоб шуда, меню пӯшида мешавад.
 */
export function LanguageSwitcher() {
  const { locale, setLocale, t, switching } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  const frame = useRef(0);
  const pick = useRef(0);
  const drag = useRef({ down: false, moved: false, y: 0, from: 0, at: 0 });
  const move = (v: number) => { posRef.current = v; setPos(v); };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Оҳиста то сатри наздиктарин меистад */
  function spinTo(target: number, done?: () => void) {
    cancelAnimationFrame(frame.current);
    const from = posRef.current;
    let start = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now: number) => {
      start ||= now;
      const k = still ? 1 : Math.min(1, (now - start) / 320);
      move(from + (target - from) * (1 - (1 - k) ** 3));
      if (k < 1) frame.current = requestAnimationFrame(step);
      else done?.();
    };
    frame.current = requestAnimationFrame(step);
  }

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => {
      // меню пӯшида шуд — интихоби интизорӣ бекор
      cancelAnimationFrame(frame.current);
      window.clearTimeout(pick.current);
      document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    cancelAnimationFrame(frame.current);
    move(LOCALES.indexOf(locale));
    setOpen((o) => !o);
  }

  function onPointerDown(e: React.PointerEvent) {
    cancelAnimationFrame(frame.current);
    window.clearTimeout(pick.current);
    drag.current = { down: true, moved: false, y: e.clientY, from: posRef.current, at: e.timeStamp };
  }

  function onPointerMove(e: React.PointerEvent) {
    const g = drag.current;
    if (!g.down || (!g.moved && Math.abs(e.clientY - g.y) < 6)) return;
    if (!g.moved) e.currentTarget.setPointerCapture(e.pointerId);
    g.moved = true;
    move(g.from - (e.clientY - g.y) / ROW);
  }

  /** Ангушт бардошта шуд: чарх меистад, як лаҳза меистад, то дида шавад, баъд забони мобайн интихоб мешавад */
  function onPointerUp(e: React.PointerEvent) {
    const g = drag.current;
    if (!g.down) return;
    g.down = false;
    // пахши оддӣ дар вақти гардиш: танҳо ба ҷояш расонем, боқимонда кори onClick аст
    if (!g.moved) { spinTo(Math.round(posRef.current)); return; }
    // лағжондани кӯтоҳу тез — як сатр; кашидани дароз — ҷое, ки ангушт монд (аз як сатр зиёд намепарад)
    const dist = posRef.current - g.from;
    let target = Math.round(posRef.current);
    if (target === Math.round(g.from) && Math.abs(dist) > 0.15 && e.timeStamp - g.at < 300) target += Math.sign(dist);
    const l = LOCALES[index(target)];
    spinTo(target, () => { if (l !== locale) pick.current = window.setTimeout(() => choose(l), 350); });
  }

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = (i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
    spinTo(posRef.current + wrap(next - posRef.current));
    items[next]?.focus({ preventScroll: true });
  }

  function choose(l: Locale) {
    cancelAnimationFrame(frame.current);
    setOpen(false);
    setLocale(l);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        aria-label={`${t("lang.choose")}: ${LOCALE_NAMES[locale]}`}
        onClick={toggle}
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2.5 max-[359px]:gap-1 max-[359px]:px-1 text-sm font-semibold text-fg-muted transition duration-150 ease-premium hover:bg-muted hover:text-fg active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Flag locale={locale} className={`shrink-0 rounded-[3px] ${switching ? "opacity-60" : ""}`} />
        <span className="hidden whitespace-nowrap uppercase sm:inline md:hidden lg:inline">{locale === "tg" ? "TJ" : locale}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`transition-transform duration-200 ease-premium ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={t("lang.choose")} onKeyDown={onMenuKey}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove}
          onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          className="animate-dropdown bg-elevated absolute right-0 top-full z-50 mt-2 w-52 rounded-lg p-1.5 shadow-3 ring-1 ring-line">
          <div className="lang-wheel">
            <span aria-hidden="true" className="lang-band" />
            {LOCALES.map((l, i) => {
              const d = wrap(i - pos);
              return (
                <button key={l} type="button" role="menuitemradio" aria-checked={l === locale} lang={l}
                  data-at={Math.round(d)} style={rowStyle(d)}
                  // баъди лағжондан ангушт бардоштан интихоб нест (клавиатура: detail = 0)
                  onClick={(e) => { if (!(e.detail && drag.current.moved)) choose(l); }}
                  className="lang-row text-base font-semibold text-fg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
                  <span className="lang-in">
                    <Flag locale={l} className="shrink-0 rounded-[3px]" />
                    <span className="flex-1">{LOCALE_NAMES[l]}</span>
                    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={`text-brand-ink ${l === locale ? "" : "invisible"}`}>
                      <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
