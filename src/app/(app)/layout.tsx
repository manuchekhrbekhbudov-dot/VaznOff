import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { SkipLink } from "@/components/SkipLink";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages, getT } from "@/i18n/server";
import { mergeMessages } from "@/i18n/merge";
import { TG_MESSAGES } from "@/i18n/load";
import { getCurrentUser } from "@/lib/auth";

/** Саҳифаҳои корбари воридшуда: забон аз cookie, корбар аз сессия (динамикӣ) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { description: t("meta.description") };
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [locale, messages, user] = await Promise.all([getLocale(), getMessages(), getCurrentUser()]);
  return (
    <I18nProvider locale={locale} messages={mergeMessages(TG_MESSAGES, messages)}>
      <SkipLink />
      <AppHeader />
      <main id="main" className={`mx-auto w-full max-w-xl flex-1 px-4 pt-6 ${user ? "pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10" : "pb-10"}`}>
        {children}
      </main>
      {user && <BottomNav role={user.role} />}
    </I18nProvider>
  );
}
