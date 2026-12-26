"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import { runFigures } from "./figure-clock";

/**
 * Одамчаи дохилаш танҳо вақте ҳаракат мекунад, ки дар экран намоён аст, ва на зиёда аз 30 кадр дар сония
 * (figure-clock.ts): телефон гарм намешавад ва батарея сарф намешавад.
 */
export function PauseOffscreen(props: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  // баъди ҳар иваз: дар картаи навбатии машқ расми ором ба ҷунбон мегузарад
  useEffect(() => runFigures(ref.current));
  return <div ref={ref} {...props} />;
}
