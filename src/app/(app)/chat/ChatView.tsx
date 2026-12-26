"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { askChat } from "@/app/actions/chat";
import { DishArt } from "@/components/DishArt";
import { Alert, Skeleton, buttonClass } from "@/components/ui";
import { IconArrowRight, IconPhone, IconRepeat, IconSend, IconTelegram } from "@/components/icons";
import { CHAT_EXAMPLES, MAX_QUESTION, type Answer } from "@/lib/chat";
import { fold } from "@/lib/search";
import { EMERGENCY_NUMBER } from "@/lib/safety";

type Item = { id: number; q: string; a: Answer | null; error: string | null };

/** Суҳбат танҳо дар хотираи ҳамин саҳифа аст: баргаштан аз «Хӯрок» онро нест намекунад, баромадан аз сайт нест мекунад */
const memory = new Map<string, Item[]>();
const NO_NET = "Интернет нест ё суст аст. Боз кӯшиш кунед.";

export function ChatView({ userId, adminUrl }: { userId: string; adminUrl: string }) {
  const [items, setItems] = useState<Item[]>(() => memory.get(userId) ?? []);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const last = useRef<HTMLLIElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { memory.set(userId, items); }, [userId, items]);
  // саволи охирин дар болои экран меистад: ҳангоми фиристодан ва вақте ҷавоб омад
  const answered = items.length > 0 && !!(items[items.length - 1].a ?? items[items.length - 1].error);
  useEffect(() => {
    if (!items.length) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    last.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, [items.length, answered]);

  const ask = (question: string, again?: number) => {
    const q = question.trim();
    if (!q || pending) return;
    const id = again ?? (items[items.length - 1]?.id ?? 0) + 1;
    const next: Item = { id, q, a: null, error: null };
    setItems((list) => (again ? list.map((x) => (x.id === id ? next : x)) : [...list, next]));
    if (!again) setText("");
    start(async () => {
      const r = await askChat(q).catch(() => ({ ok: false as const, error: NO_NET }));
      setItems((list) => list.map((x) => (x.id === id ? { ...x, a: r.ok ? r.answer : null, error: r.ok ? null : r.error } : x)));
    });
  };
  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim()) ask(text); else input.current?.focus(); };

  return (
    <>
      {items.length === 0 ? <Examples ask={ask} /> : (
        <ol role="log" aria-live="polite" aria-label="Савол ва ҷавобҳо" className="space-y-8">
          {items.map((x, i) => (
            <li key={x.id} ref={i === items.length - 1 ? last : undefined} className="scroll-mt-20 space-y-3">
              <p translate="no" className="bubble-out ml-auto w-fit max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-soft px-4 py-2.5 font-medium text-brand-ink">{x.q}</p>
              {x.a ? <AnswerView a={x.a} adminUrl={adminUrl} />
                : x.error ? (
                  <div className="space-y-2">
                    <Alert tone="error">{x.error}</Alert>
                    <button type="button" onClick={() => ask(x.q, x.id)} disabled={pending} className={buttonClass("secondary", "w-auto", { small: true })}><IconRepeat size={18} /> Аз нав пурсидан</button>
                  </div>
                ) : <Waiting />}
            </li>
          ))}
        </ol>
      )}
      {items.length > 0 && !pending && <Examples ask={ask} short asked={items.map((x) => x.q)} />}

      <form onSubmit={submit} className="chat-bar">
        <div className="flex items-center gap-2">
          <label htmlFor="chat-q" className="sr-only">Саволи шумо</label>
          <input ref={input} id="chat-q" value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_QUESTION} autoComplete="off" enterKeyHint="send"
            placeholder="Саволро нависед"
            className="min-h-12 w-full min-w-0 rounded-xl border border-field bg-surface px-4 text-base text-fg placeholder:text-fg-subtle focus:border-brand focus:outline-none focus:ring-3 focus:ring-brand/20" />
          <button type="submit" disabled={pending} aria-label="Фиристодан" className={buttonClass("primary", "w-12 shrink-0 px-0")}><IconSend size={22} /></button>
        </div>
      </form>
    </>
  );
}

function Examples({ ask, short = false, asked = [] }: { ask: (q: string) => void; short?: boolean; asked?: string[] }) {
  const list = CHAT_EXAMPLES.filter((q) => !asked.some((x) => fold(x) === fold(q))).slice(0, short ? 3 : undefined);
  if (!list.length) return null;
  return (
    <section aria-labelledby="ex-h" className="space-y-1">
      <h2 id="ex-h" className={short ? "text-sm font-medium text-fg-muted" : "sec-title"}>{short ? "Боз пурсед" : "Масалан"}</h2>
      <ul className="cascade divide-y divide-line">
        {list.map((q) => (
          <li key={q}>
            <button type="button" onClick={() => ask(q)} className="flex min-h-13 w-full items-center justify-between gap-3 py-2 text-left font-semibold">
              {q} <IconArrowRight size={18} className="shrink-0 text-brand-ink" />
            </button>
          </li>
        ))}
      </ul>
      {!short && <p className="pt-3 text-sm text-fg-muted">Саволҳо нигоҳ дошта намешаванд: аз сайт бароед, суҳбат нест мешавад.</p>}
    </section>
  );
}

function Waiting() {
  return (
    <div className="space-y-2.5">
      <p className="sr-only">Ҷавоб меояд</p>
      <Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" />
    </div>
  );
}

function AnswerView({ a, adminUrl }: { a: Answer; adminUrl: string }) {
  // рақамҳо ва хӯрокҳо фавран баъди сатри «…:» меоянд
  const colon = a.text.findIndex((t) => t.endsWith(":"));
  const cut = colon < 0 ? a.text.length : colon + 1;
  const [lead, ...rest] = a.text.slice(0, cut);
  const lost = a.topic === "unknown" || a.topic === "blocked";
  return (
    <div className="cascade space-y-3">
      <p className="text-lg font-semibold leading-snug">{lead}</p>
      {rest.map((t) => <p key={t}>{t}</p>)}
      {a.rows && a.rows.length > 0 && (
        <dl className="divide-y divide-line border-y border-line">
          {a.rows.map((r) => (
            <div key={r.name} className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="min-w-0">{r.name}</dt><dd className="shrink-0 font-bold text-energy-ink">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {a.offers && a.offers.length > 0 && (
        <ul className="space-y-2">
          {a.offers.map((d) => (
            <li key={`${d.meal}-${d.name}`}>
              <Link href={`/food#${d.meal}`} className="card flex items-center gap-3 p-2.5">
                <DishArt slug={d.slug} name={d.name} image={d.image} label="1 табақ" className="h-16 w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  {d.label && <span className="block text-xs font-medium text-fg-muted">{d.label}</span>}
                  <b className="block font-semibold leading-tight">{d.name}</b>
                  <span className="mt-0.5 block text-sm text-fg-muted">{d.grams} г · <b className="font-semibold text-energy-ink">{d.kcal} ккал</b></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {a.text.slice(cut).map((t) => <p key={t}>{t}</p>)}
      {a.call && <a href={`tel:${EMERGENCY_NUMBER}`} className={buttonClass("danger", "min-h-14 text-lg")}><IconPhone size={22} /> Занг ба {EMERGENCY_NUMBER}</a>}
      {(lost || (a.links && a.links.length > 0)) && (
        <div className="flex flex-wrap gap-2">
          {a.links?.map((l) => <Link key={l.href + l.label} href={l.href} className={buttonClass("secondary", "w-auto", { small: true })}>{l.label}</Link>)}
          {lost && <a href={adminUrl} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary", "w-auto", { small: true })}><IconTelegram size={18} /> Ба админ навиштан</a>}
        </div>
      )}
      {a.source && <p className="text-xs text-fg-subtle">Манбаъ: <a href={a.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{a.source.name}</a></p>}
    </div>
  );
}
