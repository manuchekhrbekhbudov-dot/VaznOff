import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DishArt } from "@/components/DishArt";
import { ExerciseThumb } from "@/components/ExerciseThumb";
import { HeroStage } from "@/components/HeroStage";
import { NewYear } from "@/components/NewYear";
import { QueryNotice } from "@/components/QueryNotice";
import { RestAway } from "@/components/RestAway";
import { Average, ReviewCard } from "@/components/ReviewCard";
import { WeightChart } from "@/components/WeightChart";
import { Snow } from "@/components/Winter";
import { buttonClass } from "@/components/ui";
import { IconBook, IconChat, IconDoctor, IconLock, IconScale, IconTelegram } from "@/components/icons";
import { publicReviews } from "@/lib/data/reviews";
import { KCAL_FLOOR } from "@/lib/energy";
import { stageSvg } from "@/lib/exercise-figure/stage";
import { dec } from "@/lib/format";
import { LANDING_SAMPLE as S, LANDING_STAGE, SAMPLE_MAN as M } from "@/lib/landing-sample";

export const metadata: Metadata = { title: { absolute: "VaznOff: вазнро бо машқ ва хӯроки оддӣ кам кунед" } };

const MEAL = { breakfast: "Наҳорӣ", lunch: "Нисфирӯзӣ", dinner: "Шом" } as const;
const lost = Math.round((S.weights[0].kg - S.weights[S.weights.length - 1].kg) * 10) / 10;

const STEPS = [
  { title: "Сабти ном", text: "Қад, вазн, мақсад, саломатӣ ва рӯзҳои машқ. Тахминан 3 дақиқа." },
  { title: "Нақшаи худи шумо", text: "Барнома машқ, вазни гантел ва калорияи рӯзро барои бадани шумо ҳисоб мекунад." },
  { title: "Ҳафтае як бор вазн", text: "Рақамро менависед, ва нақша худаш мувофиқи вазни нав иваз мешавад." },
];

const TRUST = [
  { icon: IconScale, title: "Вазн ором кам мешавад", text: `Тахминан ${dec(S.weekly, 2)} кг дар ҳафта. Калорияи рӯз ҳеҷ гоҳ аз ${KCAL_FLOOR.male} ккал (зан ${KCAL_FLOOR.female}) кам намешавад.` },
  { icon: IconDoctor, title: "Аввал саломатӣ", text: "То 18-сола, бемории дил, фишори баланд, диабет, бемории гурда, ҷарроҳии нав, ҳомила ё ширдеҳ: аввал ба духтур, баъд нақша." },
  { icon: IconLock, title: "Маълумоти шумо пинҳон аст", text: "Рақами телефонро танҳо тренери шумо ва админ мебинанд. Аксҳои «пеш ва баъд»-ро танҳо худи шумо." },
  { icon: IconBook, title: "Ҳар рақам манбаъ дорад", text: "Хӯрок аз базаи USDA, машқ аз Compendium 2024, меъёрҳо аз WHO ва CDC.", href: "/sources", link: "Ҳамаи манбаъҳо" },
];

/** Отзывҳои воқеӣ аз база: се баҳои баландтарин ва миёнаи ҳама. То аввалин отзыв ин қисм нест. */
async function Reviews() {
  const { list, count, average } = await publicReviews();
  if (!count) return null;
  const top = [...list].sort((a, b) => b.rating - a.rating).slice(0, 3);
  return (
    <section aria-labelledby="rev-h" className="space-y-5">
      <header className="space-y-2">
        <h2 id="rev-h" className="page-title">Отзывҳои мизоҷон</h2>
        <Average average={average} count={count} />
      </header>
      <ul className="grid gap-4 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">{top.map((r, i) => <li key={i} className="reveal"><ReviewCard r={r} clamp /></li>)}</ul>
      <Link href="/reviews" className="tap link">Ҳамаи отзывҳо</Link>
    </section>
  );
}

// Статикӣ: корбари воридшуда дар proxy ба /app фиристода мешавад. Рақамҳои намуна: src/lib/landing-sample.ts
// Танҳо отзывҳо аз база меоянд: саҳифа бо updateTag("reviews") дарҳол нав мешавад.
export default function Home() {
  const w = S.workout, more = w.moves.length - 3;
  return (
    <div data-wide className="space-y-14 md:space-y-20">
      <Suspense fallback={null}>
        <QueryNotice messages={{ deleted: "Аккаунт ва ҳамаи маълумоти шумо нест карда шуд." }} />
      </Suspense>

      <section className="land-hero on-green max-md:!-mt-6">
        <div className="land-winter" aria-hidden="true"><span className="aurora"><i /><i /><i /></span><Snow count={46} /></div>
        <div className="land-text">
          <h1 className="land-title">Вазнро бо машқ ва хӯроки оддӣ кам кунед</h1>
          <p className="mt-2 text-[15px] text-fg-muted min-[380px]:text-base md:mt-4 lg:text-lg">Барои мардон ва занони Тоҷикистон, дар зал ё хона</p>
        </div>
        <HeroStage first={stageSvg(LANDING_STAGE[0].slug)} still={stageSvg(LANDING_STAGE[0].slug, true)} start={M.startKg} goal={M.goalKg}
          note={`Намуна: ${dec(S.weekly, 2)} кг дар ҳафта, тахминан ${S.weeks} ҳафта`} />
        <div className="land-cta">
          <Link href="/signup" prefetch className={buttonClass("white")}>Сабти ном — ройгон</Link>
          <p className="mt-1 text-center text-sm text-fg-muted">Аккаунт доред? <Link href="/login" prefetch className="tap link">Ворид шудан</Link></p>
        </div>
      </section>

      <NewYear className="reveal" />

      <section aria-labelledby="day-h" className="space-y-5">
        <header className="max-w-xl">
          <h2 id="day-h" className="page-title">Як рӯзи шумо дар VaznOff</h2>
          <p className="mt-2 text-fg-muted">Намуна барои марди {M.age}-сола: {M.heightCm} см, {M.startKg} кг, машқ дар хона бо гантел.</p>
        </header>
        <div className="grid gap-4 md:grid-cols-12 md:gap-5">
          <article className="reveal card flex flex-col p-4 md:col-span-7 md:row-span-2 md:p-6">
            <h3 className="sec-title">Машқи имрӯз</h3>
            <p className="mt-0.5 text-sm text-fg-muted">{w.title}, {w.minutes} дақиқа, <b className="font-semibold text-energy-ink">≈ {w.kcal} ккал</b></p>
            <ul className="mt-2 grid flex-1 divide-y divide-line">
              {w.moves.slice(0, 3).map((m) => (
                <li key={m.slug} className="flex items-center gap-4 py-3">
                  <ExerciseThumb slug={m.slug} className="md:!h-[92px] md:!w-[116px]" />
                  <p className="min-w-0"><b className="block font-semibold leading-tight">{m.name}</b><span className="text-sm text-fg-muted">{m.sets} × {m.reps}{m.kg ? `, гантел ${dec(m.kg)} кг` : ""}</span></p>
                </li>
              ))}
            </ul>
            <p className="border-t border-line pt-3 text-sm text-fg-muted">Баъд боз {more} машқ ва {w.cardio.reps} пиёдагардии тез. Барои ҳар машқ: техника, хатои маъмул, таймер ва варианти осон.</p>
          </article>

          <article className="reveal land-food p-4 md:order-last md:col-span-12 md:p-8">
            <h3 className="sec-title">Хӯроки имрӯз</h3>
            <p className="mt-0.5 text-sm text-fg-muted">Аз бозори худамон, то 30 дақиқа, бо грамм ва қадамҳои пухтан.</p>
            <ul className="mt-4 grid grid-cols-[1fr_1.3fr_1fr] gap-x-3 md:gap-x-8">
              {S.dishes.map((d) => (
                <li key={d.meal} className="row-span-2 grid grid-rows-subgrid">
                  <DishArt slug={d.slug} name={d.name} className="aspect-square w-full self-end" />
                  <p className="pt-2">
                    <span className="block text-xs font-medium text-fg-muted md:text-sm">{MEAL[d.meal]}</span>
                    <b className="block text-[13px] font-semibold leading-tight md:text-base">{d.name}</b>
                    <span className="mt-1 block text-xs text-fg-muted md:text-sm">{d.grams} г<br className="md:hidden" /><span className="hidden md:inline">, </span><b className="font-semibold text-energy-ink">{d.kcal} ккал</b></span>
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-fg-muted">Маъқул нашуд? «Иваз кардан» 3 хӯроки дигарро бо ҳамон калория нишон медиҳад.</p>
            <RestAway />
          </article>

          <article className="reveal card p-4 md:col-span-5">
            <h3 className="sec-title">Вазн ҳар ҳафта</h3>
            <p className="mb-2 mt-0.5 text-sm text-fg-muted">Намуна: {dec(lost)} кг дар 9 ҳафта, ҳисоби формула.</p>
            <WeightChart points={S.weights} goal={M.goalKg} />
          </article>

          <article className="reveal space-y-3 px-1 py-2 md:col-span-5 md:py-0">
            <h3 className="sec-title">Тренер ва ёдраскунӣ</h3>
            <p className="land-msg"><IconChat size={22} /><span><b>Тренер</b>Сабзавот илова кунед</span></p>
            <p className="land-msg is-out"><IconTelegram size={22} /><span><b>Telegram</b>Тренировка баъд аз 30 дақиқа</span></p>
            <p className="text-sm text-fg-muted">Бо тренер ё мустақил, худатон интихоб мекунед.</p>
          </article>
        </div>
      </section>

      <section aria-labelledby="how-h" className="space-y-6">
        <h2 id="how-h" className="page-title">Чӣ тавр оғоз мешавад</h2>
        <ol className="land-steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal">
              <b className="num" aria-hidden="true">{i + 1}</b>
              <h3 className="font-bold">{s.title}</h3>
              <p className="mt-1 max-w-sm text-fg-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Reviews />

      <section aria-labelledby="trust-h" className="space-y-5">
        <h2 id="trust-h" className="page-title">Бе ваъдаи мӯъҷиза</h2>
        <ul className="grid gap-x-10 gap-y-6 md:grid-cols-2">
          {TRUST.map((x) => (
            <li key={x.title} className="reveal flex gap-4">
              <x.icon size={28} className="mt-0.5 shrink-0 text-brand-ink" />
              <div>
                <h3 className="font-bold">{x.title}</h3>
                <p className="mt-0.5 text-fg-muted">{x.text}</p>
                {x.href && <Link href={x.href} className="tap link text-sm">{x.link}</Link>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="reveal land-final grid gap-4 md:grid-cols-[1fr_21rem] md:items-center">
        <div>
          <h2 className="page-title">Имрӯз оғоз кунед</h2>
          <p className="mt-1 text-white/90">Ройгон, бо забони тоҷикӣ, русӣ ва англисӣ.</p>
        </div>
        <div>
          <Link href="/signup" prefetch className={buttonClass("white", "min-h-14 text-lg")}>Сабти ном — ройгон</Link>
          <p className="mt-2 text-center text-sm text-white/90">Тренер ҳастед? <Link href="/signup/trainer" className="tap link !text-white">Гурӯҳи худро кушоед</Link></p>
        </div>
        <RestAway />
      </section>
    </div>
  );
}
