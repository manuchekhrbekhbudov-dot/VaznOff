"use client";

import { useEffect, useSyncExternalStore } from "react";
import { reportBrowserError } from "@/app/actions/report";
import { LogoMark } from "@/components/Logo";
import { LOCALE_COOKIE } from "@/i18n/config";

const TEXT = {
  tg: ["Хатое рух дод", "Маълумоти шумо ҷояш аст. Саҳифаро аз нав кушоед.", "Аз нав кушодан"],
  ru: ["Произошла ошибка", "Ваши данные на месте. Откройте страницу заново.", "Открыть заново"],
  en: ["Something went wrong", "Your data is safe. Open the page again.", "Open again"],
};
type Lang = keyof typeof TEXT;
const lang = () => (new RegExp(`(?:^|; )${LOCALE_COOKIE}=(ru|en)`).exec(document.cookie)?.[1] ?? "tg") as Lang;
const never = () => () => {};

/** Хато дар худи қолаби сайт (сарлавҳа, меню): ягон қолаб ва тарҷумон нест, бинобар ин ҳама чиз дар ҳамин ҷост */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  const l = useSyncExternalStore(never, lang, () => "tg" as const);
  const [title, text, again] = TEXT[l];
  useEffect(() => {
    console.error(error);
    if (!error.digest) reportBrowserError({ route: location.pathname, message: `${error.name}: ${error.message}`.slice(0, 500) }).catch(() => {});
  }, [error]);
  return (
    <html lang={l}>
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", background: "#f4f7f3", color: "#101c15", font: "1rem/1.5 system-ui, -apple-system, sans-serif" }}>
        <title>VaznOff</title>
        <main role="alert" style={{ width: "100%", maxWidth: "22rem", boxSizing: "border-box", padding: "1.5rem", textAlign: "center" }}>
          <LogoMark size={64} />
          <h1 style={{ margin: "1.5rem 0 0.5rem", fontSize: "1.625rem", lineHeight: 1.15 }}>{title}</h1>
          <p style={{ margin: 0, color: "#42534a" }}>{text}</p>
          <button type="button" onClick={() => location.reload()}
            style={{ width: "100%", minHeight: "3rem", marginTop: "1.5rem", border: 0, borderRadius: "0.875rem", background: "#15803d", color: "#fff", font: "700 1rem/1 system-ui, -apple-system, sans-serif" }}>
            {again}
          </button>
        </main>
      </body>
    </html>
  );
}
