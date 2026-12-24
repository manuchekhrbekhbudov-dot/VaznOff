import type { Metadata } from "next";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { WinterSky } from "@/components/Winter";
import { SkipLink } from "@/components/SkipLink";
import { DomTranslator } from "@/components/DomTranslator";
import { I18nProvider } from "@/i18n/client";
import { getLocale, getMessages, getT } from "@/i18n/server";
import { mergeMessages } from "@/i18n/merge";
import { TG_MESSAGES } from "@/i18n/load";
import { getCurrentUserOrNull, isWoman } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Саҳифаҳои корбари воридшуда: забон аз cookie, корбар аз сессия (динамикӣ) */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { description: t("meta.description") };
}

/** Барои русӣ/англисӣ: номи машқу хӯрок аз name_alt («English / Русский») */
async function libraryNames(): Promise<[string, string | null][]> {
  const supabase = await createClient();
  const [ex, fo] = await Promise.all([
    supabase.from("exercises").select("name_tj, name_alt"),
    supabase.from("foods").select("name_tj, name_alt"),
  ]);
  return [...(ex.data ?? []), ...(fo.data ?? [])].map((r) => [r.name_tj, r.name_alt]);
}

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [locale, messages, user] = await Promise.all([getLocale(), getMessages(), getCurrentUserOrNull()]);
  const [names, woman] = await Promise.all([locale !== "tg" && user ? libraryNames() : [], isWoman(user)]);
  const nav = user?.status === "active";
  return (
    <I18nProvider locale={locale} messages={mergeMessages(TG_MESSAGES, messages)}>
      <DomTranslator names={names} />
      <SkipLink />
      <WinterSky />
      <AppHeader />
      <main id="main" className={`mx-auto w-full max-w-xl flex-1 px-4 pt-6 ${woman ? "fig-woman" : ""} ${nav ? "has-tabbar" : "pb-10"}`}>
        {children}
      </main>
      {nav && <BottomNav role={user.role} />}
    </I18nProvider>
  );
}
