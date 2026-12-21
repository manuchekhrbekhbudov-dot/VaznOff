"use client";

import { useSearchParams } from "next/navigation";
import { Alert } from "./ui";

/**
 * Огоҳии сабз аз рӯи параметри суроға (масалан ?registered=1).
 * Дар браузер хонда мешавад, то саҳифа статикӣ монад. Бояд дар <Suspense> бошад.
 */
export function QueryNotice({ messages }: { messages: Record<string, string> }) {
  const sp = useSearchParams();
  const key = Object.keys(messages).find((k) => sp.has(k));
  return key ? <Alert tone="success">{messages[key]}</Alert> : null;
}
