"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, LOCALE_STORAGE, type Locale } from "./config";
import { createT, type Messages, type TFunction } from "./translate";

type Ctx = { locale: Locale; t: TFunction; setLocale: (l: Locale) => void; switching: boolean };
const I18nContext = createContext<Ctx | null>(null);

/**
 * Забон ва луғат аз layout (сервер) меоянд. Иваз: cookie → router.refresh() — як дархост ба сервер;
 * матнҳои сервер ва клиент якҷоя (дар як transition) иваз мешаванд, бе reload ва бе дурахш.
 */
export function I18nProvider({ locale, messages, children }: {
  locale: Locale; messages: Messages; children: ReactNode;
}) {
  const router = useRouter();
  const [switching, startTransition] = useTransition();

  useEffect(() => {
    document.documentElement.lang = locale;
    try { localStorage.setItem(LOCALE_STORAGE, locale); } catch { /* private mode */ }
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    if (l === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }, [locale, router]);

  const value = useMemo<Ctx>(() => ({
    locale, t: createT(locale, messages, messages), setLocale, switching,
  }), [locale, messages, setLocale, switching]);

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
