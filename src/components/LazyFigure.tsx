"use client";

import { useEffect, useRef, useState } from "react";
import { runFigures } from "./figure-clock";
import { loadFigures, type Figures } from "./figures-lazy";

const watched = new WeakMap<Element, (near: boolean) => void>();
let io: IntersectionObserver | undefined;

/** Як назоратчӣ барои ҳамаи расмҳо: расм ба экран наздик шуд ё дур рафт */
function watch(el: Element, cb: (near: boolean) => void) {
  io ??= new IntersectionObserver((list) => { for (const e of list) watched.get(e.target)?.(e.isIntersecting); }, { rootMargin: "320px 0px" });
  watched.set(el, cb);
  io.observe(el);
  return () => { io!.unobserve(el); watched.delete(el); };
}

/**
 * Одамчаи рӯйхати дароз: худи браузер онро вақте мекашад, ки сатр ба экран наздик шавад,
 * ва вақте дур рафт, аз саҳифа мегирад. Ҳамин тавр 258 машқ телефонро вазнин намекунад.
 */
export function LazyFigure({ slug, moving = false, className = "" }: { slug: string; moving?: boolean; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(false);
  const [figs, setFigs] = useState<Figures | null>(null);
  useEffect(() => (box.current ? watch(box.current, setNear) : undefined), []);
  useEffect(() => {
    if (!near || figs) return;
    let on = true;
    loadFigures().then((m) => { if (on) setFigs(m); }).catch(() => {});
    return () => { on = false; };
  }, [near, figs]);
  const calm = near && moving && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = near && figs ? (moving && !calm ? figs.movingSvg(slug) : figs.stillSvg(slug)) : null;
  useEffect(() => (svg && moving ? runFigures(box.current) : undefined), [svg, moving]);
  return <span ref={box} aria-hidden="true" className={`fig-comic lazy-fig block shrink-0 overflow-hidden ${className}`} dangerouslySetInnerHTML={{ __html: svg ?? "" }} />;
}
