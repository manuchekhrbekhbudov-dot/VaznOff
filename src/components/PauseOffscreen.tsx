"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Аниматсияи SVG-ро танҳо вақте ки дар экран намоён аст, иҷро мекунад —
 * дар рӯйхати дароз телефон гарм намешавад ва батарея сарф намешавад.
 */
export function PauseOffscreen({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const svgs = () => Array.from(el.querySelectorAll("svg")) as SVGSVGElement[];
    const io = new IntersectionObserver(([e]) => {
      for (const s of svgs()) {
        if (e.isIntersecting) s.unpauseAnimations();
        else s.pauseAnimations();
      }
    }, { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
