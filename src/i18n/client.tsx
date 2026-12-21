"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_STORAGE, type Locale } from "./config";
import { createT, type Messages, type TFunction } from "./translate";
import { switchLocale } from "./actions";

type Ctx = { locale: Locale; t: TFunction; setLocale: (l: Locale) => void; switching: boolean };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ locale: initial, messages: initialMessages, children }: {
  locale: Locale; messages: Messages; children: ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState({ locale: initial, messages: initialMessages });
  const [switching, startTransition] = useTransition();

  const setLocale = useCallback((l: Locale) => {
    if (l === state.locale) return;
    startTransition(async () => {
      const messages = await switchLocale(l);
      try { localStorage.setItem(LOCALE_STORAGE, l); } catch { /* private mode */ }
      document.documentElement.lang = l;
      // Матнҳои клиент ва сервер якҷоя иваз мешаванд — бе reload ва бе дурахш
      startTransition(() => {
        setState({ locale: l, messages });
        router.refresh();
      });
    });
  }, [router, state.locale]);

  const value = useMemo<Ctx>(() => ({
    locale: state.locale,
    t: createT(state.locale, state.messages, state.messages),
    setLocale,
    switching,
  }), [state, setLocale, switching]);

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
