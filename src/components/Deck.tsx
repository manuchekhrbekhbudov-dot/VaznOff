"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { calm } from "./fx";
import { IconArrowRight, IconCheck } from "./icons";

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Ҷои истодани ҳар карта. Картаи охирин ба канори рост мечаспад, барои ҳамин аз max зиёд намешавад. */
function stops(track: HTMLElement): number[] {
  const max = track.scrollWidth - track.clientWidth, pad = parseFloat(getComputedStyle(track).paddingLeft);
  return Array.from(track.children, (c) => Math.min(max, (c as HTMLElement).offsetLeft - pad));
}

function nearest(track: HTMLElement): number {
  return stops(track).reduce((best, x, i, xs) => (Math.abs(x - track.scrollLeft) < Math.abs(xs[best] - track.scrollLeft) ? i : best), 0);
}

/**
 * Картаҳо паҳлӯ ба паҳлӯ. Лағжидан кори худи браузер аст (scroll-snap), мо танҳо мебинем, ки кадом карта
 * дар ҷояш аст. at — картаи ҳозира; go — бурдан ба картаи дигар.
 */
export function useDeck(first: number): { track: RefObject<HTMLUListElement | null>; at: number; go: (i: number, now?: boolean) => void } {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(first);
  /** барнома худаш ба ин карта мебарад: картаҳои байниро ҳисоб намекунем */
  const aim = useRef(false);

  const go = (i: number, now = false) => {
    const el = track.current;
    if (!el || !el.children[i]) return;
    aim.current = true;
    setAt(i);
    el.scrollTo({ left: stops(el)[i], behavior: now || calm() ? "instant" : "smooth" });
  };

  useBeforePaint(() => {
    const el = track.current;
    if (el && first) el.scrollLeft = stops(el)[first];
    // танҳо як бор, ҳангоми кушодани саҳифа
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0, rest: ReturnType<typeof setTimeout> | undefined;
    const settle = () => { aim.current = false; setAt(nearest(el)); };
    const onScroll = () => {
      raf ||= requestAnimationFrame(() => { raf = 0; if (!aim.current) setAt(nearest(el)); });
      clearTimeout(rest);
      rest = setTimeout(settle, 140);
    };
    const byHand = () => { aim.current = false; };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", byHand, { passive: true });
    el.addEventListener("wheel", byHand, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rest);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", byHand);
      el.removeEventListener("wheel", byHand);
    };
  }, []);

  return { track, at, go };
}

/**
 * Зери картаҳо: нуқтаҳо (ҳозира дароз, тамомшуда сабз) ва ду тирча барои онҳое, ки намелағжонанд.
 * note — паёми кӯтоҳ, чанд сония ба ҷои нуқтаҳо: картаро намепӯшад ва ҳамеша дар экран аст.
 */
export function DeckNav({ done, at, go, prev, next, note }: { done: boolean[]; at: number; go: (i: number) => void; prev: string; next: string; note?: string | null }) {
  const status = <p role="status" className={note ? "deck-note" : "sr-only"}>{note && <><IconCheck size={18} strokeWidth={2.6} /> <span>{note}</span></>}</p>;
  if (done.length < 2) return status;
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <button type="button" aria-label={prev} disabled={at === 0} onClick={() => go(at - 1)} className="deck-arrow"><IconArrowRight size={20} className="rotate-180" /></button>
      {status}
      <p aria-hidden="true" hidden={!!note} className="deck-dots">{done.map((d, i) => <i key={i} data-on={i === at || undefined} data-done={d || undefined} />)}</p>
      <button type="button" aria-label={next} disabled={at === done.length - 1} onClick={() => go(at + 1)} className="deck-arrow"><IconArrowRight size={20} /></button>
    </div>
  );
}
