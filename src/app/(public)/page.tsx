import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import { Suspense } from "react";
import { QueryNotice } from "@/components/QueryNotice";

const features = [
  { icon: "🏋️", title: "Тренировкаи шахсӣ", text: "Дар зал ё дар хона — аз рӯи сатҳ, синну сол ва асбобҳои шумо." },
  { icon: "🍽️", title: "Таоми дуруст", text: "Менюи рӯзона аз хӯрокҳои тоҷикӣ бо калория ва грамм." },
  { icon: "📉", title: "Пешрафти намоён", text: "Вазн, андозаҳо ва графикҳо — ҳар ҳафта бинед, ки чӣ қадар кам шуд." },
  { icon: "🔔", title: "Ёдраскунӣ дар Telegram", text: "Вақти тренировка, хӯрок ва вазнкашӣ фаромӯш намешавад." },
];

// Статикӣ: корбари воридшуда дар proxy ба /app фиристода мешавад
export default function Home() {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <QueryNotice messages={{ deleted: "Аккаунт ва ҳамаи маълумоти шумо нест карда шуд." }} />
      </Suspense>
      <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-line">
        <LogoMark size={56} />
        <h1 className="mt-4 text-2xl font-extrabold leading-tight">
          Вазни зиёдатиро бо машқ ва таоми дуруст кам кунед
        </h1>
        <p className="mt-2 text-fg-muted">
          Платформа барои ҳамаи мардони Тоҷикистон. Ба ягон зал вобаста нест — ҳар кас худаш сабти ном мекунад.
        </p>
        <div className="mt-5 grid gap-2">
          <Link href="/signup" prefetch className="flex min-h-12 items-center justify-center rounded-2xl px-4 py-2 text-center bg-brand font-bold text-white hover:bg-brand-strong">Сабти ном — ройгон</Link>
          <Link href="/login" prefetch className="flex min-h-12 items-center justify-center rounded-2xl px-4 py-2 text-center bg-surface font-semibold text-fg ring-1 ring-line-strong">Ман аккаунт дорам — ворид шудан</Link>
        </div>
      </section>

      <section className="grid gap-3">
        {features.map((f) => (
          <div key={f.title} className="flex gap-3 rounded-2xl bg-surface p-4 ring-1 ring-line">
            <span className="text-2xl" aria-hidden="true">{f.icon}</span>
            <div>
              <h2 className="font-bold">{f.title}</h2>
              <p className="text-sm text-fg-muted">{f.text}</p>
            </div>
          </div>
        ))}
      </section>

    </div>
  );
}
