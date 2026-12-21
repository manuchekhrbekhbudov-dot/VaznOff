import Link from "next/link";
import { requireUser, homePathFor } from "@/lib/auth";
import { Card } from "@/components/ui";
import { TelegramConnect } from "@/components/TelegramConnect";

export const metadata = { title: "Telegram-ро пайваст кунед" };

const BENEFITS = [
  "⏰ Ёдраскунӣ 30 дақиқа пеш аз тренировка",
  "🍽️ Саволҳо дар бораи хӯрок — саҳар, нисфирӯзӣ ва бегоҳ",
  "⚖️ Ёдраскунии вазни ҳафтаина ва андозаҳо",
  "📸 Акси хӯрокро бевосита аз Telegram фиристодан",
  "🔐 Агар паролро фаромӯш кунед — рамз дар Telegram",
  "📊 Ҳисоботи ҳафтаина ҳар якшанбе",
];

export default async function TelegramOnboardingPage() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-green-700">Қадами охирин</p>
      <h1 className="text-2xl font-extrabold">Telegram-ро пайваст кунед</h1>
      <Card className="space-y-3">
        <p className="text-slate-700">Бо Telegram шумо ҳеҷ тренировка ва хӯрокро фаромӯш намекунед:</p>
        <ul className="space-y-2 text-sm">{BENEFITS.map((b) => <li key={b}>{b}</li>)}</ul>
      </Card>
      <TelegramConnect linked={user.telegram_linked} />
      <Link href={homePathFor(user.role)} className="block py-3 text-center font-semibold text-slate-600 underline">
        Ҳоло не, баъдтар
      </Link>
      <p className="text-center text-xs text-slate-500">Бе Telegram ҳамаи хабарҳо дар худи платформа (зангӯлача 🔔) нишон дода мешаванд.</p>
    </div>
  );
}
