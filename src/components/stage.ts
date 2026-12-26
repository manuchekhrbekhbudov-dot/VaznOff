import { runFigure, type FigureOrder } from "./figure-run";
import { runSnow, type SnowOrder } from "./snow";
import type { Order } from "./stage.worker";

/**
 * Барф ва одамчаҳои ҷунбон рӯи canvas. Дар Chrome ва браузерҳои Android онҳоро ҷараёни алоҳида мекашад (stage.worker.ts, як барои
 * тамоми сайт): процессори ин телефонҳо аксар суст аст. Дар Safari (iPhone) худи саҳифа мекашад: он ҷо canvas дар ҷараёни
 * алоҳида баъзан тамоми саҳифаро меафтонад (docs/DECISIONS.md, 82), ва iPhone барои ин кор бе он ҳам тез аст.
 */
let pool: Worker | null | undefined, ids = 0;
/** true — расм дар экран аст, false — ҷараён аз кор монд */
const news = new Map<number, (ok: boolean) => void>();

function open(c: HTMLCanvasElement): Worker | null {
  if (navigator.vendor !== "Google Inc." || !("transferControlToOffscreen" in c)) return null;
  try {
    const w = new Worker(new URL("./stage.worker.ts", import.meta.url), { type: "module" });
    w.addEventListener("message", (e: MessageEvent<number>) => news.get(e.data)?.(true));
    // файл бор нашуд (интернет қатъ шуд): аз ин ба баъд худи саҳифа мекашад
    w.addEventListener("error", () => { w.terminate(); pool = null; for (const say of news.values()) say(false); news.clear(); });
    return w;
  } catch { return null; }
}

function later(next: () => void, ms = 22) {
  let raf = 0;
  const t = setTimeout(() => { raf = requestAnimationFrame(next); }, ms);
  return () => { clearTimeout(t); cancelAnimationFrame(raf); };
}

type Send<M> = (m: M) => void;
/** Кашидани расмро дар canvas сар мекунад ва роҳи фармон доданро бармегардонад */
export function stage(c: HTMLCanvasElement, kind: "snow"): Send<SnowOrder>;
export function stage(c: HTMLCanvasElement, kind: "figure", say: (ok: boolean) => void): Send<FigureOrder>;
export function stage(c: HTMLCanvasElement, kind: "snow" | "figure", say?: (ok: boolean) => void): Send<SnowOrder> | Send<FigureOrder> {
  if (pool === undefined) pool = open(c);
  if (!pool) return kind === "snow" ? runSnow(c, later) : runFigure(c, later, () => say?.(true));
  const id = ++ids, canvas = c.transferControlToOffscreen();
  if (say) news.set(id, say);
  pool.postMessage({ id, kind, canvas } satisfies Order, [canvas]);
  return (m: SnowOrder | FigureOrder) => { pool?.postMessage({ id, ...m } satisfies Order); if (m.end) news.delete(id); };
}
