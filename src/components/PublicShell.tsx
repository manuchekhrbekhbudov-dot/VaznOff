import type { ReactNode } from "react";
import { PublicHeader } from "./AppHeader";
import { SkipLink } from "./SkipLink";
import { WinterFoot } from "./Pine";
import { WinterSky } from "./Winter";
import { DomTranslator } from "./DomTranslator";
import { InfoLinks } from "./InfoPage";
import { StaticI18nProvider } from "@/i18n/client";
import { mergeMessages } from "@/i18n/merge";
import { TG_MESSAGES } from "@/i18n/load";
import type { Messages } from "@/i18n/translate";
import en from "@/i18n/messages/en.json";
import ru from "@/i18n/messages/ru.json";

// Луғатҳо хурданд (~4 KB) — ҳар сеяш бо саҳифа меояд, забон дар браузер интихоб мешавад
const ALL = { tg: TG_MESSAGES, ru: mergeMessages(TG_MESSAGES, ru as Messages), en: mergeMessages(TG_MESSAGES, en as Messages) };

/** Қолаби саҳифаҳои меҳмон: статикӣ, бе cookie ва бе база — аз CDN фавран кушода мешавад */
export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <StaticI18nProvider all={ALL}>
      <DomTranslator />
      <SkipLink />
      <WinterSky />
      <PublicHeader />
      <main id="main" className="mx-auto w-full max-w-xl flex-1 px-4 pb-10 pt-6 has-[[data-wide]]:max-w-5xl">
        {children}
      </main>
      <footer className="mx-auto w-full max-w-5xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"><InfoLinks className="border-t border-line pt-3" /></footer>
      <WinterFoot />
    </StaticI18nProvider>
  );
}
