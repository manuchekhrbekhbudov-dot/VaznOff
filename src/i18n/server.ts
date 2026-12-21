import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { loadMessages, TG_MESSAGES } from "./load";
import { createT, type TFunction } from "./translate";

export const getLocale = cache(async (): Promise<Locale> => {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
});

export const getMessages = cache(async () => loadMessages(await getLocale()));

/** Барои Server Components ва server actions */
export const getT = cache(async (): Promise<TFunction> => {
  const locale = await getLocale();
  return createT(locale, await getMessages(), TG_MESSAGES);
});
