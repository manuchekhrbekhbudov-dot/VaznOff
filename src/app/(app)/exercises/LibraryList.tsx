"use client";

import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FigureZoom } from "@/components/FigureZoom";
import { LazyFigure } from "@/components/LazyFigure";
import { IconArrowRight, IconChevron, IconClose, IconExpand, IconSearch } from "@/components/icons";
import { Input } from "@/components/ui";
import type { Level } from "@/lib/health";
import { GEAR_LABEL, LEVEL_LABEL } from "@/lib/labels";
import { searchByName } from "@/lib/search";
import { SECTIONS, SECTION_KEYS, type Section } from "@/lib/training/sections";
import type { Equipment } from "@/lib/training/plan";

export type Row = { slug: string; name: string; alt: string | null; gear: Equipment; level: Level; section: Section; image: string | null };
export type WarmBlock = { title: string; note: string; moves: { slug: string; title: string; how?: string; steps: string[]; href?: string }[] };

/** Дар «Ҳама» аз ҳар бахш чанд сатр, боқимонда бо як ламс */
const PREVIEW = 4;
const GEARS = Object.keys(GEAR_LABEL) as Equipment[];
const THUMB = "h-[60px] w-[76px] rounded-xl";

/**
 * Рӯйхати ҳамаи машқҳо: бахшҳо, ҷустуҷӯ ва асбоб худи телефон филтр мекунад, бе интизории сервер.
 * Ҳолат дар суроға мемонад (?g=бахш&e=асбоб&q=ҷустуҷӯ): «ба қафо» аз саҳифаи машқ ҳамон ҷоро мекушояд.
 */
export function LibraryList({ rows, warm }: { rows: Row[]; warm: WarmBlock[] }) {
  const sp = useSearchParams();
  const g = SECTION_KEYS.find((k) => k === sp.get("g")) ?? null;
  const gear = GEARS.find((k) => k === sp.get("e")) ?? null;
  const [q, setQ] = useState(sp.get("q") ?? "");
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);
  // чипи фаъол дар охири сатр бошад, худаш ба экран меояд
  const chipRow = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = chipRow.current, on = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 });
  }, [g]);

  const href = (next: { g?: Section | null; e?: Equipment | null; q?: string }) => {
    const p = new URLSearchParams();
    const all = { g, e: gear, q: q.trim(), ...next };
    for (const k of ["g", "e", "q"] as const) if (all[k]) p.set(k, all[k]);
    const s = p.toString();
    return s ? `/exercises?${s}` : "/exercises";
  };
  /** Бахши дигар: ҷустуҷӯ тоза мешавад, саҳифа аз сар */
  const open = (key: Section | null) => (ev: MouseEvent) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; // дар саҳифаи нав кушодан
    ev.preventDefault();
    clearTimeout(typing.current);
    setQ("");
    window.history.pushState(null, "", href({ g: key, q: "" }));
    window.scrollTo({ top: 0 });
  };
  const search = (text: string) => {
    setQ(text);
    clearTimeout(typing.current);
    // Safari аз 100 иваз дар 30 сония зиёдро намегузорад
    typing.current = setTimeout(() => window.history.replaceState(null, "", href({ q: text.trim() })), 400);
  };

  const query = q.trim();
  const found = useMemo(() => (query ? searchByName(rows, query) : rows), [rows, query]);
  const scope = query || !g ? found : found.filter((r) => r.section === g);
  const gears = GEARS.filter((k) => k === gear || scope.some((r) => r.gear === k));
  const list = gear ? scope.filter((r) => r.gear === gear) : scope;
  const chips: [Section | null, string][] = [[null, "Ҳама"], ...SECTION_KEYS.map((k): [Section, string] => [k, SECTIONS[k]])];

  return (
    <div className="space-y-4">
      <div className="relative">
        <IconSearch size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
        <Input value={q} onChange={(e) => search(e.target.value)} aria-label="Ҷустуҷӯи машқ" placeholder="Масалан: планка, пресс, squat"
          inputMode="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={40} className="pl-11 pr-12"
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
        {q && (
          <button type="button" onClick={() => search("")} aria-label="Ҷустуҷӯро тоза кардан" className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-fg-muted">
            <IconClose size={20} />
          </button>
        )}
      </div>

      <nav ref={chipRow} className="scroll-row relative -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1" aria-label="Бахшҳои машқ">
        {chips.map(([key, label]) => (
          <a key={label} href={href({ g: key, q: "" })} onClick={open(key)} aria-current={!query && g === key ? "page" : undefined} className="tab-chip">{label}</a>
        ))}
      </nav>

      {!query && g === "warm" && warm.map((b) => <Warm key={b.title} block={b} />)}

      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="sec-title" aria-live="polite">{!query && g === "warm" ? "Боз кашишҳо" : query ? "Натиҷа" : g ? SECTIONS[g] : "Ҳама"} <span className="font-normal text-fg-subtle">{list.length}</span></p>
        {gears.length > 1 && (
          <span className={`pick-chip ${gear ? "is-on" : ""}`}>
            <select value={gear ?? ""} aria-label="Асбоб" onChange={(e) => window.history.replaceState(null, "", href({ e: (e.target.value || null) as Equipment | null }))}>
              <option value="">Ҳама гуна асбоб</option>
              {gears.map((k) => <option key={k} value={k}>{GEAR_LABEL[k]}</option>)}
            </select>
            <IconChevron size={16} />
          </span>
        )}
      </div>

      {list.length === 0 ? (
        <p className="card p-4 text-fg-muted">{query ? "Ёфт нашуд. Номи дигар нависед: тоҷикӣ, русӣ ё англисӣ." : "Бо ин асбоб дар ин бахш машқ нест."}</p>
      ) : query || g ? <Rows key={g ?? "all"} list={list} /> : SECTION_KEYS.map((k) => {
        const part = list.filter((r) => r.section === k);
        if (!part.length) return null;
        const rest = part.length - PREVIEW;
        return (
          <section key={k} className="space-y-2.5" aria-labelledby={`sec-${k}`}>
            <h2 id={`sec-${k}`} className="sec-title">{SECTIONS[k]} <span className="font-normal text-fg-subtle">{part.length}</span></h2>
            {/* як сатр монад, онро ҳам нишон медиҳем: тугма барои як машқ лозим нест */}
            <Rows list={rest > 1 ? part.slice(0, PREVIEW) : part}>
              {rest > 1 && (
                <li>
                  <a href={href({ g: k })} onClick={open(k)} className="flex min-h-12 items-center justify-center gap-1.5 px-3 font-semibold text-brand-ink">{`Боз ${rest} машқ`} <IconArrowRight size={18} /></a>
                </li>
              )}
            </Rows>
          </section>
        );
      })}
    </div>
  );
}

function Rows({ list, children }: { list: Row[]; children?: ReactNode }) {
  return (
    <ul className="cascade card divide-y divide-line">
      {list.map((r) => (
        <li key={r.slug}>
          <Link href={`/exercises/${r.slug}`} prefetch={false} className="flex items-center gap-3 p-2.5 pr-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.image ? <img src={r.image} alt="" loading="lazy" className={`${THUMB} shrink-0 object-cover`} /> : <LazyFigure slug={r.slug} className={THUMB} />}
            <span className="min-w-0 flex-1">
              <b className="block font-semibold leading-snug">{r.name}</b>
              <span className="block text-sm text-fg-muted">{GEAR_LABEL[r.gear]}, {LEVEL_LABEL[r.level].toLowerCase()}</span>
            </span>
            <IconChevron size={18} className="shrink-0 text-fg-subtle" />
          </Link>
        </li>
      ))}
      {children}
    </ul>
  );
}

/** «Гармкунӣ» ва «Кашиш»: ҳамон қадамҳое, ки мизоҷ дар ҳар тренировка мебинад */
function Warm({ block: b }: { block: WarmBlock }) {
  return (
    <section className="space-y-2.5" aria-labelledby={`wb-${b.title}`}>
      <div>
        <h2 id={`wb-${b.title}`} className="sec-title">{b.title}</h2>
        <p className="text-sm text-fg-muted">{b.note}</p>
      </div>
      <ul className="cascade card divide-y divide-line">
        {b.moves.map((m) => (
          <li key={m.slug}>
            {/* тамоми сатр тугма аст: ангушт занед — одамча калон мешавад */}
            <FigureZoom slug={m.slug} title={m.title} steps={m.steps} href={m.href} hint={false} className="flex items-center gap-3 p-2.5 pr-3.5">
              <LazyFigure slug={m.slug} moving className={THUMB} />
              <span className="min-w-0 flex-1"><b className="block font-semibold leading-snug">{m.title}</b>{m.how && <span className="block text-sm text-fg-muted">{m.how}</span>}</span>
              <IconExpand size={20} className="shrink-0 text-fg-subtle" />
            </FigureZoom>
          </li>
        ))}
      </ul>
    </section>
  );
}
