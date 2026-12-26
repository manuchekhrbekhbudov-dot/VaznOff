import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Пайванд дар дохили барнома (дар (app) ба ҷои next/link, eslint инро нигоҳ медорад).
 * Next.js ҳар пайванди намоёнро пешакӣ аз сервер мегирад ва баъди ҳар амал аз нав: як пахши «Аз меню хӯрдам»
 * 11–19 дархост ва 0,4 сонияи процессори сервер мешуд. Саҳифаҳои мо шахсианд: танҳо вақти пахш гирифта мешаванд.
 */
export default function AppLink(p: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...p} />;
}
