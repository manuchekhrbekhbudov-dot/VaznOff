"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/config";
import { Flag } from "./Flags";

/** Баландии як сатри чарх (px) — бо .lang-wheel дар globals.css якхела */
const ROW = 52;
/** Ҷойи сатр нисбат ба мобайн: -1 боло, 0 мобайн, 1 поён (чарх давр мезанад) */
const place = (i: number, center: number) => ((i - center + 4) % 3) - 1;

/**
 * Забон чун чархи iPhone: Тоҷикӣ / Русский / English. Лағжондан чархро мегардонад,
 * пахш интихоб мекунад. Бе reload иваз мешавад.
 */
export function LanguageSwitcher() {
  const { locale, setLocale, t, switching } = useI18n();
  const [open, setOpen] = useState(false);
  // center — сатри мобайн; prev — пеш аз гардиш (сатре, ки аз боло ба поён мегузарад, бе ҳаракат мегузарад)
  const [{ center, prev }, setWheel] = useState({ center: 0, prev: 0 });
  const swipe = useRef({ y: 0, down: false, moved: false });
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const turn = (step: number) => setWheel((w) => ({ center: (w.center + step + 3) % 3, prev: w.center }));

  function toggle() {
    const i = LOCALES.indexOf(locale);
    setWheel({ center: i, prev: i });
    setOpen((o) => !o);
  }

  function onPointerMove(e: React.PointerEvent) {
    const s = swipe.current;
    if (!s.down || Math.abs(e.clientY - s.y) < ROW / 2) return;
    turn(e.clientY < s.y ? 1 : -1);
    swipe.current = { y: e.clientY, down: true, moved: true };
  }

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = (i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
    setWheel((w) => ({ center: next, prev: w.center }));
    items[next]?.focus({ preventScroll: true });
  }

  function choose(l: Locale) {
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
          onPointerDown={(e) => { swipe.current = { y: e.clientY, down: true, moved: false }; }}
          onPointerUp={() => { swipe.current.down = false; }} onPointerCancel={() => { swipe.current.down = false; }}
          onPointerLeave={() => { swipe.current.down = false; }}
          onPointerMove={onPointerMove}
          className="animate-dropdown bg-elevated absolute right-0 top-full z-50 mt-2 w-52 rounded-lg p-1.5 shadow-3 ring-1 ring-line">
          <div className="lang-wheel">
            <span aria-hidden="true" className="lang-band" />
            {LOCALES.map((l, i) => {
              const at = place(i, center);
              return (
                <button key={l} type="button" role="menuitemradio" aria-checked={l === locale} lang={l}
                  data-at={at}
                  // баъди лағжондан ангушт бардоштан интихоб нест (клавиатура: detail = 0)
                  onClick={(e) => { if (!(e.detail && swipe.current.moved)) choose(l); }}
                  style={Math.abs(at - place(i, prev)) > 1 ? { transition: "none" } : undefined}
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
