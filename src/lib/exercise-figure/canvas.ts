/**
 * Одамча дар canvas. Матни SVG-ро, ки model.ts ва gear.ts месозанд, мехонад ва кадри дилхоҳи онро мекашад:
 * ҳамон расм ва ҳамон рангҳо. Ин дар ҷараёни алоҳида (stage.worker.ts) кор мекунад, барои ҳамин ин ҷо
 * `document` ва `window` нест. Танҳо он чизҳоеро мефаҳмад, ки он ду файл менависанд (санҷиш: canvas.test.ts).
 */
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** Қимате, ки бо вақт иваз мешавад (animate, animateTransform) */
type Track = { key: string; type: string; at: number[]; v: number[][]; dur: number; text: string[] };
type Group = { turns: { op: string; n: number[] }[]; tracks: Track[]; sticker: boolean; kids: Item[] };
type Shape = {
  tag: string; a: Record<string, string>; tracks: Track[]; path?: Path2D;
  fill: string; stroke: string; w: number; under: boolean; join: CanvasLineJoin; cap: CanvasLineCap; alpha: number; dash: number[];
};
type Item = Group | Shape;
export type Drawing = { box: number[]; items: Item[] };
export type Paint = { colors: Record<string, string>; woman: boolean; /** FIGURE_DEFS: қисмҳои зан */ parts: string };

const TAG = /<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"]*")*)\s*(\/?)>/g, ATTR = /([\w:-]+)="([^"]*)"/g, NUM = /-?\d*\.?\d+/g;
const nums = (s = "") => (s.match(NUM) ?? []).map(Number);
const DOTS = "dots";
const isGroup = (x: Item): x is Group => "kids" in x;

/** Матни SVG → рӯйхати қисмҳо. Қисми нолозим (зан дар расми мард ва баръакс) гирифта намешавад */
export function readFigure(svg: string, paint: Paint): Drawing {
  const parts = new Map<string, Group>();
  const color = (s: string | undefined, none: string) => (s === undefined ? none : s === "none" ? "" : s.startsWith("url(") ? DOTS : s.replace(/var\((--[\w-]+)\)/, (_, k: string) => paint.colors[k] || "#000"));
  const read = (text: string): Drawing => {
    const root: Group = { turns: [], tracks: [], sticker: false, kids: [] }, stack: Item[] = [root];
    let box: number[] = [], skip = 0;
    for (const [, close, tag, raw, self] of text.matchAll(TAG)) {
      if (skip) { skip += close ? -1 : self ? 0 : 1; continue; }
      if (close) { stack.pop(); continue; }
      const a = Object.fromEntries([...raw.matchAll(ATTR)].map((m) => [m[1], m[2]])), top = stack[stack.length - 1];
      if (a.class === (paint.woman ? "fm" : "fw") || tag === "filter" || tag === "pattern") { if (!self) skip = 1; continue; }
      let item: Item;
      if (tag === "animate" || tag === "animateTransform") {
        const v = a.values.split(";");
        const track: Track = {
          key: a.attributeName, type: a.type ?? "", dur: parseFloat(a.dur), v: v.map(nums),
          at: a.keyTimes ? a.keyTimes.split(";").map(Number) : v.map((_, i) => i / (v.length - 1)),
          text: a.attributeName === "d" ? v[0].split(NUM) : [],
        };
        if (tag === "animateTransform" && !isGroup(top)) {
          // худи шакл меҷунбад (мавҷи об): онро дар гурӯҳ мегузорем
          const { kids } = stack[stack.length - 2] as Group;
          kids[kids.length - 1] = { turns: [], tracks: [track], sticker: false, kids: [top] };
        } else top.tracks.push(track);
        item = top;
      } else {
        const turns = [...(a.transform ?? "").matchAll(/(\w+)\(([^)]*)\)/g)].map((m) => ({ op: m[1], n: nums(m[2]) }));
        const group: Group = { turns, tracks: [], sticker: !!a.filter, kids: [] };
        if (tag === "svg" || tag === "g" || tag === "defs") {
          if (tag === "svg") box = nums(a.viewBox);
          if (a.id) parts.set(a.id, group);
          item = group;
        } else if (tag === "use") item = parts.get(a.href.slice(1)) ?? group;
        else {
          const st = Object.fromEntries((a.style ?? "").split(";").filter(Boolean).map((d) => d.split(":").map((x) => x.trim()) as [string, string]));
          item = {
            tag, a, tracks: [], fill: tag === "line" ? "" : color(st.fill, "#000"), stroke: color(st.stroke, ""), w: Number(st["stroke-width"] ?? 1), under: st["paint-order"] === "stroke",
            join: (st["stroke-linejoin"] ?? "miter") as CanvasLineJoin, cap: (st["stroke-linecap"] ?? a["stroke-linecap"] ?? "butt") as CanvasLineCap,
            alpha: Number(st.opacity ?? a.opacity ?? 1), dash: nums(a["stroke-dasharray"]),
          };
        }
        const wrapped = turns.length && !isGroup(item) ? { ...group, kids: [item] } : item;
        if (isGroup(top)) top.kids.push(wrapped);
      }
      if (!self) stack.push(item);
    }
    return { box, items: root.kids };
  };
  if (paint.woman) read(paint.parts);
  return read(svg);
}

/** Қимат дар ин лаҳза: хати рост байни ду нуқтаи наздик, мисли худи SVG */
function value({ at, v, dur }: Track, t: number): number[] {
  const k = (t % dur) / dur;
  let i = 1;
  while (i < at.length - 1 && at[i] <= k) i++;
  const p = at[i] > at[i - 1] ? (k - at[i - 1]) / (at[i] - at[i - 1]) : 1;
  return v[i - 1].map((x, j) => x + (v[i][j] - x) * p);
}

function pathOf(s: Shape, t: number): Path2D {
  if (s.path) return s.path;
  const live = Object.fromEntries(s.tracks.map((x) => [x.key, x])), n = (k: string) => (live[k] ? value(live[k], t)[0] : Number(s.a[k] ?? 0));
  let p: Path2D;
  if (live.d) { const v = value(live.d, t); p = new Path2D(live.d.text.map((x, i) => x + (v[i] ?? "")).join("")); }
  else if (s.tag === "path") p = new Path2D(s.a.d);
  else {
    p = new Path2D();
    if (s.tag === "line") { p.moveTo(n("x1"), n("y1")); p.lineTo(n("x2"), n("y2")); }
    else if (s.tag === "rect") {
      const x = n("x"), y = n("y"), w = n("width"), h = n("height"), r = Math.min(n("rx"), w / 2, h / 2);
      p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath();
    } else p.ellipse(n("cx"), n("cy"), n(s.tag === "circle" ? "r" : "rx"), n(s.tag === "circle" ? "r" : "ry"), 0, 0, Math.PI * 2);
  }
  if (!s.tracks.some((x) => x.key !== "stroke-dashoffset")) s.path = p;
  return p;
}

const turn = (g: Pen, op: string, n: number[]) => {
  if (op === "translate") g.translate(n[0], n[1] ?? 0);
  else if (op === "scale") g.scale(n[0], n[1] ?? n[0]);
  else {
    const [deg, x = 0, y = 0] = n;
    g.translate(x, y); g.rotate((deg * Math.PI) / 180); g.translate(-x, -y);
  }
};

/** Канори сафеди стикер (model.ts: feMorphology radius ва feOffset) */
const EDGE = 2.4, SHADE = { x: 1.6, y: 2.2, color: "#0f172a", alpha: 0.28 };

/** Кашандаи як расм. mask — canvas-и ёрирасони ҳамон андоза барои канори стикер */
export function figurePainter(g: Pen, mask: Pen) {
  let dots: CanvasPattern | null = null, dotsAt = 0;
  const shape = (p: Pen, s: Shape, t: number, edge: boolean) => {
    if (edge) {
      // нуқтаҳо ва дурахшҳо дар дохили қисмҳои дигаранд: ба канор таъсир надоранд
      if (s.alpha < 1 || s.fill === DOTS) return;
      const path = pathOf(s, t);
      p.lineWidth = (s.stroke ? s.w : 0) + EDGE * 2;
      p.lineJoin = p.lineCap = "round";
      p.stroke(path);
      if (s.fill) p.fill(path);
      return;
    }
    const path = pathOf(s, t);
    p.globalAlpha = s.alpha;
    const ink = () => {
      if (!s.stroke) return;
      p.strokeStyle = s.stroke; p.lineWidth = s.w; p.lineJoin = s.join; p.lineCap = s.cap;
      const move = s.tracks.find((x) => x.key === "stroke-dashoffset");
      if (s.dash.length) { p.setLineDash(s.dash); p.lineDashOffset = move ? value(move, t)[0] : 0; }
      p.stroke(path);
      if (s.dash.length) p.setLineDash([]);
    };
    if (s.under) ink();
    if (s.fill) { p.fillStyle = s.fill === DOTS ? dots! : s.fill; p.fill(path); }
    if (!s.under) ink();
  };
  const walk = (p: Pen, items: Item[], t: number, edge: boolean) => {
    for (const x of items) {
      if (!isGroup(x)) { shape(p, x, t, edge); continue; }
      if (x.sticker && !edge) sticker(p, x, t);
      p.save();
      const move = x.tracks[0];
      if (move) turn(p, move.type, value(move, t)); else for (const { op, n } of x.turns) turn(p, op, n);
      walk(p, x.kids, t, edge);
      p.restore();
    }
  };
  /** Аввал соя, баъд канори сафед, баъд худи одамча */
  const sticker = (p: Pen, x: Group, t: number) => {
    const m = p.getTransform(), { width: w, height: h } = mask.canvas;
    mask.setTransform(1, 0, 0, 1, 0, 0);
    mask.globalCompositeOperation = "source-over";
    mask.clearRect(0, 0, w, h);
    mask.setTransform(m);
    mask.strokeStyle = mask.fillStyle = SHADE.color;
    walk(mask, x.kids, t, true);
    p.save();
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.globalAlpha = SHADE.alpha;
    p.drawImage(mask.canvas, SHADE.x * m.a, SHADE.y * m.a);
    mask.setTransform(1, 0, 0, 1, 0, 0);
    mask.globalCompositeOperation = "source-in";
    mask.fillStyle = "#fff";
    mask.fillRect(0, 0, w, h);
    p.globalAlpha = 1;
    p.drawImage(mask.canvas, 0, 0);
    p.restore();
  };
  /** Як кадр: расм дар миёнаи canvas, пурра ҷой мегирад (мисли SVG) */
  return (d: Drawing, t: number, blank: (w: number, h: number) => OffscreenCanvas | HTMLCanvasElement) => {
    const { width: w, height: h } = g.canvas, [x, y, bw, bh] = d.box, k = Math.min(w / bw, h / bh);
    if (!dots || dotsAt !== k) {
      // нуқтаҳои комикс: як хонаи 2.6 × 2.6
      const side = Math.max(4, Math.round(2.6 * k)), c = blank(side, side), q = c.getContext("2d") as Pen;
      q.fillStyle = "rgb(15 23 42 / 0.32)";
      q.scale(side / 2.6, side / 2.6);
      q.beginPath(); q.arc(1.3, 1.3, 0.62, 0, Math.PI * 2); q.fill();
      dots = g.createPattern(c, "repeat");
      dots?.setTransform({ a: 2.6 / side, d: 2.6 / side });
      dotsAt = k;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(k, 0, 0, k, (w - bw * k) / 2 - x * k, (h - bh * k) / 2 - y * k);
    walk(g, d.items, t, false);
  };
}
