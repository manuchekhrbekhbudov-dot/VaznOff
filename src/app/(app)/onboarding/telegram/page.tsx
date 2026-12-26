import Link from "@/components/AppLink";
import { requireUser, homePathFor } from "@/lib/auth";
import { PushToggle } from "@/components/PushToggle";
import { TelegramConnect } from "@/components/TelegramConnect";
import { IconCalendar, IconChat, IconClock, IconGroup, IconKey, IconScale, IconTelegram } from "@/components/icons";

export const metadata = { title: "Ёдраскунӣ" };

// Танҳо он чи бот ҳоло воқеан мекунад
const CLIENT = [
  { icon: IconClock, text: "Ёдраскунӣ 30 дақиқа пеш аз тренировка" },
  { icon: IconChat, text: "Хӯрок ва хабар аз тренер" },
  { icon: IconCalendar, text: "Рӯзи вазнкашӣ ва ҷамъбасти ҳафта" },
  { icon: IconScale, text: "Огоҳӣ, агар вазн хеле тез кам шавад" },
];
const TRAINER = [
  { icon: IconGroup, text: "Хабар, агар мизоҷ се тренировкаро гузаронад" },
  { icon: IconScale, text: "Огоҳӣ, агар мизоҷ хеле тез вазн кам кунад ё ҳолаш бад шавад" },
];
const ALL = [
  { icon: IconKey, text: "Рамз, агар паролро фаромӯш кунед" },
  { icon: IconTelegram, text: "Навиштан ба админ" },
];

export default async function TelegramOnboardingPage() {
  const user = await requireUser();
  const items = [...(user.role === "client" ? CLIENT : user.role === "trainer" ? TRAINER : []), ...ALL];
  return (
    <div className="space-y-6">
      <header>
        <p className="on-sky mb-1.5 text-sm font-semibold text-brand-ink">Қадами охирин</p>
        <h1 className="page-title">Ёдраскуниро фаъол кунед</h1>
      </header>
      <ul className="card divide-y divide-line px-4">
        {items.map(({ icon: I, text }) => (
          <li key={text} className="flex items-center gap-3.5 py-3"><span className="icon-tile shrink-0"><I /></span><span className="min-w-0 font-medium">{text}</span></li>
        ))}
      </ul>
      <TelegramConnect linked={user.telegram_linked} />
      <section aria-labelledby="push-h" className="space-y-3">
        <h2 id="push-h" className="sec-title">Ё хабарро ба худи телефон гиред</h2>
        <PushToggle />
      </section>
      <Link href={homePathFor(user.role)} className="block py-3 text-center font-semibold text-fg-muted underline underline-offset-4">
        {user.telegram_linked ? "Давом" : "Ҳоло не, баъдтар"}
      </Link>
    </div>
  );
}
