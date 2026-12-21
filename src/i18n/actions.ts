"use server";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocale, type Locale } from "./config";
import { loadMessages, TG_MESSAGES } from "./load";
import { mergeMessages } from "./merge";

/** Забонро дар cookie нигоҳ медорад ва луғати онро бармегардонад */
export async function switchLocale(locale: Locale) {
  if (!isLocale(locale)) throw new Error("bad locale");
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return mergeMessages(TG_MESSAGES, await loadMessages(locale));
}
