"use client";

import { useEffect, useRef } from "react";

/** Аниматсияҳои блоке, ки ин нишона дар дохилаш аст, берун аз экран меистанд (data-away, motion.css): барои чизи ноаён телефон кор намекунад */
export function RestAway() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const box = mark.current?.parentElement;
    if (!box || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { box.toggleAttribute("data-away", !e.isIntersecting); });
    io.observe(box);
    return () => io.disconnect();
  }, []);
  return <span ref={mark} hidden />;
}
