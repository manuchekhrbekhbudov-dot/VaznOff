/**
 * Ҷараёни алоҳида: барф ва одамчаҳои ҷунбон ин ҷо кашида мешаванд. Саҳифа аз онҳо хабар надорад,
 * барои ҳамин дар телефони суст ҳам лағжонидан ва пахш озод мемонанд.
 */
import { runFigure, type FigureOrder } from "./figure-run";
import { runSnow, type SnowOrder } from "./snow";

/** Фармон аз саҳифа. canvas танҳо бори аввал меояд */
export type Order = { id: number; canvas?: OffscreenCanvas; kind?: "snow" | "figure" } & (SnowOrder | FigureOrder);

/** Мувофиқи кадрҳои экран. ms — чанд вақт озод мондан */
function later(next: () => void, ms = 22) {
  let raf = 0;
  const t = setTimeout(() => { raf = requestAnimationFrame(next); }, ms);
  return () => { clearTimeout(t); cancelAnimationFrame(raf); };
}

const all = new Map<number, (m: SnowOrder & FigureOrder) => void>();
addEventListener("message", ({ data: m }: MessageEvent<Order>) => {
  if (m.canvas) all.set(m.id, m.kind === "snow" ? runSnow(m.canvas, later) : runFigure(m.canvas, later, () => postMessage(m.id)));
  all.get(m.id)?.(m as SnowOrder & FigureOrder);
  if (m.end) all.delete(m.id);
});
