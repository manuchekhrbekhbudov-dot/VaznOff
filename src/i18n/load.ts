import type { Locale } from "./config";
import type { Messages } from "./translate";
import tg from "./messages/tg.json";

export const TG_MESSAGES = tg as Messages;

export async function loadMessages(locale: Locale): Promise<Messages> {
  if (locale === "ru") return (await import("./messages/ru.json")).default as Messages;
  if (locale === "en") return (await import("./messages/en.json")).default as Messages;
  return TG_MESSAGES;
}
