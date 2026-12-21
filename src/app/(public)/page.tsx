import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/Logo";
import { QueryNotice } from "@/components/QueryNotice";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { buttonClass } from "@/components/ui";
import { IconArrowRight, IconCheck } from "@/components/icons";

const features = [
  {
    title: "Тренировкаи шахсӣ", text: "Дар зал ё дар хона — аз рӯи сатҳ, синну сол ва асбобҳои шумо.",
    icon: <path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" />,
  },
  {
    title: "Таоми дуруст", text: "Менюи рӯзона аз хӯрокҳои тоҷикӣ бо калория ва грамм.",
    icon: <><path d="M4 13h16a8 8 0 0 1-16 0Z" /><path d="M9 9c0-2 2-2 2-4M14 9c0-2 2-2 2-4" /></>,
  },
  {
    title: "Пешрафти намоён", text: "Вазн, андозаҳо ва графикҳо — ҳар ҳафта бинед, ки чӣ қадар кам шуд.",
    icon: <><path d="M4 5v14h16" /><path d="m7 9 4 4 3-3 5 5" /></>,
  },
  {
    title: "Ёдраскунӣ дар Telegram", text: "Вақти тренировка, хӯрок ва вазнкашӣ фаромӯш намешавад.",
    icon: <path d="M21 4 3 11l6 2.5M21 4l-4 16-8-6.5M21 4 9 13.5V19l3-3" />,
  },
];

const steps = [
  { n: "1", title: "Сабти ном", text: "Телефон, қад, вазн ва мақсад — 3 дақиқа." },
  { n: "2", title: "Нақшаи шахсӣ", text: "Барнома тренировка ва вазни гантелро худаш интихоб мекунад." },
  { n: "3", title: "Натиҷа", text: "Ҳар ҳафта пешрафтро мебинед ва вазн кам мешавад." },
];

// Статикӣ: корбари воридшуда дар proxy ба /app фиристода мешавад
export default function Home() {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <QueryNotice messages={{ deleted: "Аккаунт ва ҳамаи маълумоти шумо нест карда шуд." }} />
      </Suspense>

      <section className="hero-brand rise-in p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[14px] ring-2 ring-white/40"><LogoMark size={36} /></span>
          <span className="chip-on-brand"><IconCheck size={14} /> Ройгон</span>
          <span className="chip-on-brand"><IconCheck size={14} /> Бо забони тоҷикӣ</span>
        </div>
        <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_15rem]">
          <div>
            <h1 className="mt-3 text-[1.85rem] font-black leading-[1.12] tracking-tight sm:text-4xl">
              Вазни зиёдатиро бо машқ ва таоми дуруст кам кунед
            </h1>
            <p className="muted-on-brand mt-3 text-[15px] leading-relaxed">
              Платформа барои ҳамаи мардони Тоҷикистон. Ба ягон зал вобаста нест — ҳар кас худаш сабти ном мекунад.
            </p>
          </div>
          <ExerciseFigure slug="squat_bw" tone="onBrand" label="Намунаи машқ: нишасту хез"
            className="mx-auto h-32 w-48 sm:h-44 sm:w-60" />
        </div>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Link href="/signup" prefetch className={buttonClass("white", "btn-pulse", { shine: true })}>
            Сабти ном — ройгон <IconArrowRight size={20} />
          </Link>
          <Link href="/login" prefetch className={buttonClass("glass")}>Ман аккаунт дорам — ворид шудан</Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 stagger">
        {features.map((f) => (
          <div key={f.title} className="card flex gap-4 p-4 transition duration-300 ease-premium hover:-translate-y-0.5">
            <span className="icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{f.icon}</svg>
            </span>
            <div>
              <h2 className="font-bold">{f.title}</h2>
              <p className="text-sm text-fg-muted">{f.text}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-extrabold">Чӣ тавр кор мекунад</h2>
        <ol className="mt-4 space-y-4">
          {steps.map((s, i) => (
            <li key={s.n} className="relative flex gap-4">
              {i < steps.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-11 h-[calc(100%-1.5rem)] w-0.5 rounded-full bg-brand-line" />}
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-base font-black text-brand-ink ring-1 ring-brand-line">{s.n}</span>
              <div className="pt-1">
                <p className="font-bold">{s.title}</p>
                <p className="text-sm text-fg-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/signup" prefetch className={buttonClass("primary", "mt-5")}>
          Оғоз кардан <IconArrowRight size={20} />
        </Link>
      </section>
    </div>
  );
}
