"use client";

import { useState } from "react";
import { deleteReview, saveReview } from "@/app/actions/reviews";
import { Tick } from "@/components/ConsentBox";
import { IconEdit, IconStar, IconTrash } from "@/components/icons";
import { Stars } from "@/components/ReviewCard";
import { Alert, Button, Field, Textarea } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { dec } from "@/lib/format";
import { RATING_LABEL, REVIEW_MAX } from "@/lib/review";

export type OwnReview = { rating: number; body: string; show_name: boolean; lost_kg: number | null; weeks: number | null; status: "shown" | "waiting" | "hidden" };

const STATUS = {
  shown: { tone: "success", text: "Раҳмат! Отзыви шумо дар сайт аст." },
  waiting: { tone: "info", text: "Раҳмат! Аввал админ отзывро мехонад, баъд он дар сайт пайдо мешавад." },
  hidden: { tone: "warn", text: "Админ ин отзывро аз сайт гирифт. Онро иваз карда, аз нав фиристодан мумкин аст." },
} as const;

/** Отзыви худи мизоҷ: навиштан, иваз кардан, нест кардан */
export function MyReview({ name, own, result }: { name: string | null; own: OwnReview | null; result: { lostKg: number; weeks: number } | null }) {
  const a = useAction();
  const [edit, setEdit] = useState(!own);
  const [rating, setRating] = useState(own?.rating ?? 0);
  const [body, setBody] = useState(own?.body ?? "");
  const [showName, setShowName] = useState(own?.show_name ?? false);
  const [showResult, setShowResult] = useState(own?.lost_kg != null);

  if (own && !edit) {
    return (
      <section id="write" aria-labelledby="my-h" className="card scroll-mt-20 space-y-3 p-4">
        <h2 id="my-h" className="sec-title">Отзыви шумо</h2>
        <Alert tone={STATUS[own.status].tone}>{STATUS[own.status].text}</Alert>
        <Stars value={own.rating} />
        <p translate="no" className="whitespace-pre-line [overflow-wrap:anywhere]">{own.body}</p>
        <div className="flex gap-2">
          <Button variant="secondary" className="btn-pair" disabled={a.pending} onClick={() => { a.setMsg(null); setEdit(true); }}><IconEdit size={20} /> Иваз кардан</Button>
          <Button variant="secondary" className="btn-pair !text-danger-ink" loading={a.pending} onClick={() => { if (confirm("Отзывро нест кунем?")) a.run(deleteReview); }}><IconTrash size={20} /> Нест кардан</Button>
        </div>
        {a.msg && !a.msg.ok && <Msg m={a.msg} />}
      </section>
    );
  }
  return (
    <form id="write" noValidate aria-labelledby="my-h" className="card scroll-mt-20 space-y-5 p-4 ring-2 ring-brand"
      onSubmit={(e) => { e.preventDefault(); a.run(() => saveReview({ rating, body, showName, showResult }), () => setEdit(false)); }}>
      <h2 id="my-h" className="sec-title">Лутфан ба мо отзыв монед</h2>
      <fieldset>
        <legend className="text-sm font-semibold">Баҳои шумо{rating > 0 && <span aria-hidden="true">: <span>{RATING_LABEL[rating]}</span></span>}</legend>
        <div className="-ml-2 mt-1 flex items-center">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid h-12 w-12 cursor-pointer place-items-center rounded-xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} аз 5: ${RATING_LABEL[n]}`} className="sr-only" />
              <IconStar size={34} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "text-brand" : "text-fg-subtle"} />
            </label>
          ))}
        </div>
        {a.errors.rating && <p role="alert" className="text-sm font-medium text-danger-ink">{a.errors.rating}</p>}
      </fieldset>
      <Field label="Отзыви шумо" htmlFor="rv-text" error={a.errors.body} hint={`${body.length} аз ${REVIEW_MAX} ҳарф`}>
        <Textarea id="rv-text" value={body} onChange={(e) => setBody(e.target.value)} maxLength={REVIEW_MAX} rows={5} placeholder="Чӣ ба шумо ёрӣ дод? Чӣ душвор буд?" />
      </Field>
      <div className="space-y-2">
        {name && <Tick checked={showName} onChange={setShowName}><span>Номамро нишон диҳед: </span><b translate="no" className="inline-block">{name}</b></Tick>}
        {result && <Tick checked={showResult} onChange={setShowResult}>{`Натиҷаамро нишон диҳед: −${dec(result.lostKg)} кг дар ${result.weeks} ҳафта`}</Tick>}
        <p className="text-sm text-fg-muted">Отзывро ҳама мебинанд. Ном ва натиҷа танҳо бо иҷозати шумо намоён мешаванд.</p>
      </div>
      {a.msg && !a.msg.ok && !Object.keys(a.errors).length && <Msg m={a.msg} />}
      <div className="flex gap-2">
        {own && <Button type="button" variant="secondary" className="btn-pair" onClick={() => setEdit(false)}>Бекор</Button>}
        <Button type="submit" loading={a.pending} className={own ? "btn-pair" : "min-h-14 text-lg"}>{own ? "Нигоҳ доштан" : "Отзыв мондан"}</Button>
      </div>
    </form>
  );
}
