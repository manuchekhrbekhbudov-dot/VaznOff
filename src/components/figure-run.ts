/**
 * Як одамчаи ҷунбон бо вақти худаш рӯи canvas. Ҳам дар ҷараёни алоҳида (stage.worker.ts), ҳам дар худи саҳифа кор мекунад.
 */
import { figurePainter, readFigure, type Drawing, type Paint } from "@/lib/exercise-figure/canvas";
import { blank, type Canvas, type Later } from "./snow";

export type FigureOrder = {
  /** Матни SVG ва рангҳо */
  svg?: string; paint?: Paint;
  /** Ҷойи иловагӣ дар боло ва поён (воҳиди SVG): соя аз қуттии худ мебарояд */
  pad?: number;
  size?: [w: number, h: number]; run?: boolean;
  /** Ба ин сония гузаштан («Аз нав») */
  at?: number; end?: boolean;
};

/** seen — расм аллакай дар экран аст: SVG-и зери онро пинҳон кардан мумкин */
export function runFigure(c: Canvas, later: Later, seen: () => void) {
  const pen = (x: Canvas) => x.getContext("2d") as CanvasRenderingContext2D, mask = blank(1, 1), frame = figurePainter(pen(c), pen(mask));
  let svg = "", paint: Paint | null = null, pad = 0, pic: Drawing | null = null, sized = false;
  let on = false, time = 0, last = 0, cost = 0, count = 0, cancel: (() => void) | null = null;
  const draw = () => {
    if (!pic || !sized) return;
    const t = performance.now();
    frame(pic, time, blank);
    cost = cost * 0.8 + (performance.now() - t) * 0.2;
    // кадри дуюм: якумаш ҳатман ба экран расидааст
    if (++count === 2) seen();
  };
  const tick = () => {
    const t = performance.now();
    time += Math.min(0.1, (t - last) / 1000);
    last = t;
    draw();
    // то 30 кадр дар сония; телефони суст бошад, камтар
    cancel = on ? later(tick, Math.min(80, Math.max(22, cost * 2))) : null;
  };
  return (m: FigureOrder) => {
    if (m.svg) svg = m.svg;
    if (m.paint) paint = m.paint;
    if (m.pad !== undefined) pad = m.pad;
    if ((m.svg || m.paint) && paint) { pic = readFigure(svg, paint); pic.box[1] -= pad; pic.box[3] += pad * 2; }
    if (m.size) { [c.width, c.height] = [mask.width, mask.height] = m.size; sized = true; }
    if (m.at !== undefined) time = m.at;
    if (m.run !== undefined) on = m.run;
    if (m.end) on = false;
    if (!on) { cancel?.(); cancel = null; if (!m.end && count) draw(); }
    else if (!cancel) { last = performance.now(); tick(); }
    else if (m.size || m.paint) draw();
  };
}
