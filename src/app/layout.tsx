import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { NavProgress } from "@/components/NavProgress";
import { NetStatus } from "@/components/NetStatus";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { FIGURE_DEFS } from "@/lib/exercise-figure/model";
import { DEFAULT_LOCALE, LOCALE_COOKIE, THEME_STORAGE } from "@/i18n/config";
import { TG_MESSAGES } from "@/i18n/load";
import { RESCUE_SCRIPT } from "@/lib/rescue";
import { BAR_COLOR, SEASON_JS } from "@/lib/season";
import { siteUrl } from "@/lib/site";
import { createT } from "@/i18n/translate";
import "./globals.css";
import "./winter.css";
import "./motion.css";

// Сарлавҳа ва рақам — Geologica, матн — Onest. Ду файли сабук ба ҷои ҳафт: танҳо ҳарфҳои даркорӣ (scripts/fonts.py).
const geologica = localFont({ src: "../fonts/geologica.woff2", weight: "400 800", variable: "--font-geologica", display: "swap" });
const onest = localFont({ src: "../fonts/onest.woff2", weight: "400 800", variable: "--font-onest", display: "swap" });

// Root layout статикӣ аст (cookie намехонад), то саҳифаҳои меҳмон аз CDN фавран кушода шаванд.
// Забон ва корбар дар (app)/layout.tsx хонда мешаванд.
export const metadata: Metadata = {
  title: { default: "VaznOff", template: "%s · VaznOff" },
  description: createT(DEFAULT_LOCALE, TG_MESSAGES, TG_MESSAGES)("meta.description"),
  applicationName: "VaznOff",
  // Линки сайт дар Telegram ва WhatsApp бо расм мебарояд: src/app/opengraph-image.jpg (scripts/og-image.mjs)
  metadataBase: new URL(siteUrl()),
  // Сайт аз ду суроға кушода шавад (….vercel.app ва домени худ), Google домени асосиро нишон медиҳад
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "VaznOff", locale: "tg_TJ" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "VaznOff", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: BAR_COLOR.usual[0],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
};

// Пеш аз CSS: режимро аз localStorage ё аз танзими система мегузорад — бе дурахш.
// Агар забон русӣ ё англисӣ бошад, мундариҷа то тарҷума пинҳон мемонад (на зиёда аз 3 сония).
// data-season: зимистон ва Соли нав (src/lib/season.ts), худаш фаъол ва хомӯш мешавад.
// data-lite: телефони суст (то 2 ГБ хотира, танҳо Android инро мегӯяд), ба ҷои шиша заминаи якранг.
const THEME_SCRIPT = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE}");var d=s==="dark"||(s!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;var l=document.cookie.match(/(?:^|; )${LOCALE_COOKIE}=(ru|en)/);if((navigator.deviceMemory||8)<=2)r.dataset.lite="1";var w=${SEASON_JS}(Date.now());if(w)r.dataset.season=w;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",${JSON.stringify(BAR_COLOR)}[w?"winter":"usual"][d?1:0]);if(l){r.dataset.xl="pending";setTimeout(function(){delete r.dataset.xl},3000)}}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={DEFAULT_LOCALE} data-theme="light" className={`${geologica.variable} ${onest.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script type="module" async dangerouslySetInnerHTML={{ __html: RESCUE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Пайвасти пешакӣ ба Supabase: воридшавӣ ва сабти ном тезтар оғоз мешаванд */}
        {process.env.NEXT_PUBLIC_SUPABASE_URL && <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />}
      </head>
      <body className="flex min-h-dvh flex-col bg-canvas text-fg">
        {/* Филтри стикер ва нуқтаҳои одамчаи машқ — як бор барои ҳамаи расмҳо */}
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: FIGURE_DEFS }} />
        <Suspense fallback={null}><NavProgress /></Suspense>
        <NetStatus />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
