import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { NavProgress } from "@/components/NavProgress";
import { Suspense } from "react";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { I18nProvider } from "@/i18n/client";
import { THEME_STORAGE } from "@/i18n/config";
import { getLocale, getMessages, getT } from "@/i18n/server";
import { mergeMessages } from "@/i18n/merge";
import { TG_MESSAGES } from "@/i18n/load";
import { getCurrentUser } from "@/lib/auth";
import "./globals.css";

// cyrillic-ext ҳарфҳои тоҷикӣ (ғ ӣ қ ӯ ҳ ҷ)-ро дар бар мегирад
const inter = Inter({
  variable: "--font-inter",
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: "VaznOff", template: "%s · VaznOff" },
    description: t("meta.description"),
    applicationName: "VaznOff",
    appleWebApp: { capable: true, title: "VaznOff", statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#16A34A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
};

// Пеш аз CSS: режимро аз localStorage ё аз танзими система мегузорад — бе дурахш
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE}");var d=s==="dark"||(s!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;if(d){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#0b1220")}}catch(e){}})();`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [locale, messages, user, t] = await Promise.all([getLocale(), getMessages(), getCurrentUser(), getT()]);
  return (
    <html lang={locale} data-theme="light" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Пайвасти пешакӣ ба Supabase: воридшавӣ ва сабти ном тезтар оғоз мешаванд */}
        {process.env.NEXT_PUBLIC_SUPABASE_URL && <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />}
      </head>
      <body className="flex min-h-dvh flex-col bg-canvas text-fg">
        <I18nProvider locale={locale} messages={mergeMessages(TG_MESSAGES, messages)}>
          <Suspense fallback={null}><NavProgress /></Suspense>
          <a href="#main" className="sr-only rounded-sm bg-surface px-4 py-2 font-semibold text-fg shadow-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60]">
            {t("common.skipToContent")}
          </a>
          <AppHeader />
          <main id="main" className={`mx-auto w-full max-w-xl flex-1 px-4 pt-6 ${user ? "pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-10" : "pb-10"}`}>
            {children}
          </main>
          {user && <BottomNav role={user.role} />}
        </I18nProvider>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
