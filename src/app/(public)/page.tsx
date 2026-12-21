"use client";

import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/Logo";
import { QueryNotice } from "@/components/QueryNotice";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { buttonClass } from "@/components/ui";
import { IconArrowRight, IconCheck } from "@/components/icons";
import { useT } from "@/i18n/client";

const features = [
  { key: "f1", icon: <path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" /> },
  { key: "f2", icon: <><path d="M4 13h16a8 8 0 0 1-16 0Z" /><path d="M9 9c0-2 2-2 2-4M14 9c0-2 2-2 2-4" /></> },
  { key: "f3", icon: <><path d="M4 5v14h16" /><path d="m7 9 4 4 3-3 5 5" /></> },
  { key: "f4", icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1.2-3.2 3.6-5 6.5-5s5.3 1.8 6.5 5" /><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 15.3c1.6.8 2.8 2.4 3.5 4.7" /></> },
  { key: "f5", icon: <path d="M21 4 3 11l6 2.5M21 4l-4 16-8-6.5M21 4 9 13.5V19l3-3" /> },
];
const steps = ["s1", "s2", "s3"];

// Статикӣ: корбари воридшуда дар proxy ба /app фиристода мешавад
export default function Home() {
  const t = useT();
  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <QueryNotice messages={{ deleted: t("landing.deleted") }} />
      </Suspense>

      <section className="hero-brand rise-in p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-[14px] ring-2 ring-white/40"><LogoMark size={36} /></span>
          <span className="chip-on-brand"><IconCheck size={14} /> {t("landing.free")}</span>
          <span className="chip-on-brand"><IconCheck size={14} /> {t("landing.tajik")}</span>
        </div>
        <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_15rem]">
          <div>
            <h1 className="mt-3 text-[1.85rem] font-black leading-[1.12] tracking-tight sm:text-4xl">
              {t("landing.title")}
            </h1>
            <p className="muted-on-brand mt-3 text-[15px] leading-relaxed">
              {t("landing.lead")}
            </p>
          </div>
          <ExerciseFigure slug="squat_bw" tone="onBrand" label={t("landing.figureLabel")}
            className="mx-auto h-32 w-48 sm:h-44 sm:w-60" />
        </div>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <Link href="/signup" prefetch className={buttonClass("white", "btn-pulse", { shine: true })}>
            {t("landing.cta")} <IconArrowRight size={20} />
          </Link>
          <Link href="/login" prefetch className={buttonClass("glass")}>{t("landing.haveAccount")}</Link>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 stagger">
        {features.map((f) => (
          <div key={f.key} className="card flex gap-4 p-4 transition duration-300 ease-premium hover:-translate-y-0.5">
            <span className="icon-tile">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{f.icon}</svg>
            </span>
            <div>
              <h2 className="font-bold">{t(`landing.${f.key}t`)}</h2>
              <p className="text-sm text-fg-muted">{t(`landing.${f.key}`)}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card p-5">
        <h2 className="text-lg font-extrabold">{t("landing.how")}</h2>
        <ol className="mt-4 space-y-4">
          {steps.map((s, i) => (
            <li key={s} className="relative flex gap-4">
              {i < steps.length - 1 && <span aria-hidden="true" className="absolute left-[19px] top-11 h-[calc(100%-1.5rem)] w-0.5 rounded-full bg-brand-line" />}
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-base font-black text-brand-ink ring-1 ring-brand-line">{i + 1}</span>
              <div className="pt-1">
                <p className="font-bold">{t(`landing.${s}t`)}</p>
                <p className="text-sm text-fg-muted">{t(`landing.${s}`)}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/signup" prefetch className={buttonClass("primary", "mt-5")}>
          {t("landing.start")} <IconArrowRight size={20} />
        </Link>
      </section>
      <p className="text-center text-xs text-fg-subtle">{t("landing.note")}</p>
    </div>
  );
}
