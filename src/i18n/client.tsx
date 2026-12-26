"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type {} from "./dom/runtime";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_STORAGE, isLocale, type Locale } from "./config";
import { createT, type Messages, type TFunction } from "./translate";

type Ctx = { locale: Locale; t: TFunction; setLocale: (l: Locale) => void; switching: boolean };
const I18nContext = createContext<Ctx | null>(null);

/** Матнҳое, ки дар код тоҷикӣ мебошанд, скрипти алоҳида тарҷума мекунад (dom/runtime.ts). Одатан он аллакай аз <head> сар шудааст */
function useLocale(locale: Locale) {
  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem(LOCALE_STORAGE, locale); } catch { /* private mode */ }
    window.vzLang?.(locale);
  }, [locale]);
}

/**
 * Забон ва луғат аз layout (сервер) меоянд. Иваз: cookie → router.refresh() — як дархост ба сервер;
 * матнҳои сервер ва клиент якҷоя (дар як transition) иваз мешаванд, бе reload ва бе дурахш.
 */
export function I18nProvider({ locale, messages, children }: {
  locale: Locale; messages: Messages; children: ReactNode;
}) {
  const router = useRouter();
  const [switching, startTransition] = useTransition();
  useLocale(locale);

  const setLocale = useCallback((l: Locale) => {
    if (l === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    // Матни аллакай тарҷумашуда бо refresh барнамегардад — саҳифа аз нав бор мешавад
    if (locale !== "tg") { window.location.reload(); return; }
    startTransition(() => router.refresh());
  }, [locale, router]);

  const value = useMemo<Ctx>(() => ({
    locale, t: createT(locale, messages, messages), setLocale, switching,
  }), [locale, messages, setLocale, switching]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

// ---------------------------------------------------------------
// Барои саҳифаҳои статикӣ (меҳмон): HTML бо тоҷикӣ пешакӣ сохта мешавад,
// забони интихобшуда пас аз кушодан аз cookie хонда мешавад — бе сервер.
// ---------------------------------------------------------------
const listeners = new Set<() => void>();
function readLocaleCookie(): Locale {
  const m = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`));
  return isLocale(m?.[1]) ? m[1] : DEFAULT_LOCALE;
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export function StaticI18nProvider({ all, children }: { all: Record<Locale, Messages>; children: ReactNode }) {
  const locale = useSyncExternalStore(subscribe, readLocaleCookie, () => DEFAULT_LOCALE);
  useLocale(locale);

  const setLocale = useCallback((l: Locale) => {
    const prev = readLocaleCookie();
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    if (prev !== "tg" && prev !== l) { window.location.reload(); return; }
    listeners.forEach((cb) => cb());
  }, []);

  const value = useMemo<Ctx>(() => ({
    locale, t: createT(locale, all[locale], all[DEFAULT_LOCALE]), setLocale, switching: false,
  }), [locale, all, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const c = useContext(I18nContext);
  if (!c) throw new Error("I18nProvider нест");
  return c;
}

export function useT(): TFunction {
  return useI18n().t;
}
