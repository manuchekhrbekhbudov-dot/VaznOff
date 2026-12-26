/**
 * Ҷунбиши одамчаҳо. SVG-и ҷунбон (SMIL) дар ҳар кадри экран аз нав ҳисоб ва кашида мешавад ва телефони сустро банд мекунад.
 * Барои ҳамин болои он ҳамон расм рӯи canvas меҷунбад (stage.ts), то 30 кадр дар сония, ва худи SVG дар зераш ором меистад.
 * Берун аз экран ҳеҷ чиз намеҷунбад.
 */
import type { Paint } from "@/lib/exercise-figure/canvas";
import type { FigureOrder } from "./figure-run";
import { stage } from "./stage";

type Live = { send: (m: FigureOrder) => void; canvas: HTMLCanvasElement; ro: ResizeObserver };
const live = new Map<SVGSVGElement, Live>();
const held = new WeakSet<SVGSVGElement>(); // худи одам «Ист» гуфт
const known = new WeakSet<Element>();
/** Дар canvas зиёда аз ин қадар нуқта намекашем: телефон гарм нашавад */
const PIXELS = 700_000;

/** Рангҳои ҳозираи саҳифа (рӯзона, шабона) ва мард ё зан */
function paintOf(svg: SVGSVGElement, text: string): Paint {
  const woman = !!svg.closest(".fig-woman");
  const parts = woman ? document.getElementById("vz-w-torso-n")?.closest("svg")?.outerHTML ?? "" : "";
  const css = getComputedStyle(svg), names = new Set((text + parts).match(/--fc-[\w-]+/g));
  return { woman, parts, colors: Object.fromEntries([...names].map((n) => [n, css.getPropertyValue(n).trim()])) };
}

function open(svg: SVGSVGElement): Live {
  const canvas = document.createElement("canvas"), text = svg.outerHTML;
  const send = stage(canvas, "figure", (ok) => {
    // то кадри аввал худи SVG намоён аст
    if (ok) { svg.style.visibility = "hidden"; return; }
    // ҷараёни алоҳида аз кор монд: canvas-и нав, ки онро худи саҳифа мекашад
    close(svg);
    svg.style.visibility = "";
    if (svg.isConnected) open(svg).send({ run: !held.has(svg) });
  });
  canvas.className = "fig-live";
  canvas.setAttribute("aria-hidden", "true");
  // қуттии canvas = қуттии SVG (дар саҳнаи саҳифаи аввал SVG худаш absolute аст)
  const box = svg.parentElement!;
  if (getComputedStyle(svg).position === "static" && getComputedStyle(box).position === "static") box.style.position = "relative";
  svg.after(canvas);
  const ro = new ResizeObserver(([e]) => {
    const { width: w, height: h } = e.contentRect;
    if (!w || !h) return;
    const k = Math.max(1, Math.min(devicePixelRatio || 1, Math.sqrt(PIXELS / (w * h))));
    send({ size: [Math.round(w * k), Math.round(h * k)] });
  });
  ro.observe(canvas);
  send({ svg: text, paint: paintOf(svg, text), pad: svg.hasAttribute("overflow") ? 3 : 0 });
  const it = { send, canvas, ro };
  live.set(svg, it);
  return it;
}
function close(svg: SVGSVGElement) {
  const it = live.get(svg);
  if (!it) return;
  live.delete(svg);
  it.ro.disconnect();
  it.send({ end: true });
  it.canvas.remove();
}

let io: IntersectionObserver | undefined;
const eye = () => (io ??= new IntersectionObserver((list) => {
  for (const e of list) {
    const svg = e.target as SVGSVGElement;
    if (!e.isIntersecting) live.get(svg)?.send({ run: false });
    else if (svg.isConnected) (live.get(svg) ?? open(svg)).send({ run: !held.has(svg) });
  }
}, { rootMargin: "40px" }));

/** Расмҳое, ки аз саҳифа рафтанд, аз хотира ҳам мераванд */
const sweep = () => { for (const svg of live.keys()) if (!svg.isConnected) { eye().unobserve(svg); close(svg); } };
let theme: MutationObserver | undefined;

/** Ҳамаи одамчаҳои ҷунбони дохили қуттиро ба ҳаракат медарорад. Такроран даъват кардан мумкин аст: танҳо расмҳои навро мегирад */
export function runFigures(box: Element | null): () => void {
  sweep();
  if (!box || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return sweep;
  for (const svg of box.querySelectorAll("svg")) {
    if (known.has(svg) || !svg.querySelector("animate, animateTransform")) continue;
    known.add(svg);
    svg.pauseAnimations();
    eye().observe(svg);
  }
  // рӯзона ↔ шабона: рангҳои ашё иваз мешаванд
  theme ??= new MutationObserver(() => { for (const [svg, it] of live) it.send({ paint: paintOf(svg, svg.outerHTML) }); });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return sweep;
}

/** «Ист» ва «Давом» */
export function holdFigure(svg: SVGSVGElement | null | undefined, on: boolean) {
  if (!svg || held.has(svg) === on) return;
  if (on) held.add(svg); else held.delete(svg);
  live.get(svg)?.send({ run: !on });
}
/** «Аз нав» */
export function rewindFigure(svg: SVGSVGElement | null | undefined) {
  if (svg) live.get(svg)?.send({ at: 0 });
}
