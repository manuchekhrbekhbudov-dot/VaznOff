"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { LOCALES, LOCALE_NAMES, type Locale } from "@/i18n/config";
import { Flag } from "./Flags";

/** Dropdown-и забон: Тоҷикӣ / Русский / English. Бе reload иваз мешавад. */
export function LanguageSwitcher() {
  const { locale, setLocale, t, switching } = useI18n();
  const [open, setOpen] = useState(false);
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

  function onMenuKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
  }

  function choose(l: Locale) {
    setOpen(false);
    setLocale(l);
  }

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId}
        aria-label={`${t("lang.choose")}: ${LOCALE_NAMES[locale]}`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2.5 max-[359px]:gap-1 max-[359px]:px-1 text-sm font-semibold text-fg-muted transition duration-150 ease-premium hover:bg-muted hover:text-fg active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Flag locale={locale} className={`shrink-0 rounded-[3px] ${switching ? "opacity-60" : ""}`} />
        <span className="hidden whitespace-nowrap uppercase sm:inline md:hidden lg:inline">{locale === "tg" ? "TJ" : locale}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`transition-transform duration-200 ease-premium ${open ? "rotate-180" : ""}`}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={t("lang.choose")} onKeyDown={onMenuKey}
          className="glass animate-dropdown absolute right-0 top-full z-50 mt-2 w-48 rounded-md p-1.5 shadow-3 ring-1 ring-line">
          {LOCALES.map((l) => (
            <button key={l} type="button" role="menuitemradio" aria-checked={l === locale} lang={l}
              onClick={() => choose(l)}
              className="flex min-h-11 w-full items-center gap-3 rounded-sm px-3 text-left text-[15px] font-medium text-fg transition duration-150 ease-premium hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
              <Flag locale={l} className="shrink-0 rounded-[3px]" />
              <span className="flex-1">{LOCALE_NAMES[l]}</span>
              {l === locale && (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="text-brand-ink">
                  <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
