/**
 * Худи барф: донаҳо ва кашидани онҳо. Ҳам дар ҷараёни алоҳида (stage.worker.ts), ҳам дар худи саҳифа кор мекунад,
 * барои ҳамин ин ҷо `document` ва `window` нест.
 */
export type SnowOptions = {
  count: number;
  /** Баъди ин вақт донаҳои нав намеафтанд ва барф ором тамом мешавад (батарея) */
  seconds?: number;
  /** Сояи нарм: дар заминаи равшан барфи сафед бе соя намоён нест */
  shade?: boolean;
  big?: number;
};
export type Canvas = HTMLCanvasElement | OffscreenCanvas;
/** Кадри навбатиро баъди ms нишон медиҳад; бармегардонад: бекор кардан */
export type Later = (next: () => void, ms?: number) => () => void;
type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export function blank(w: number, h: number): Canvas {
  if (typeof document === "undefined") return new OffscreenCanvas(w, h);
  return Object.assign(document.createElement("canvas"), { width: w, height: h });
}

/** Барфаки шашпар (арм бо ду шоха) ё доначаи нарм; пешакӣ кашида мешавад, то ҳар кадр арзон бошад */
function sprite(size: number, dpr: number, star: boolean, shade: boolean): Canvas {
  const pad = 3, side = Math.ceil((size + pad * 2) * dpr), c = blank(side, side);
  const g = c.getContext("2d") as Pen;
  g.scale(dpr, dpr);
  g.translate(size / 2 + pad, size / 2 + pad);
  if (shade) { g.shadowColor = "rgb(20 83 45 / 0.5)"; g.shadowBlur = 2.5 * dpr; }
  g.fillStyle = g.strokeStyle = "#fff";
  const r = size / 2;
  if (star) {
    g.lineWidth = Math.max(1, size * 0.09);
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      g.moveTo(0, 0); g.lineTo(0, -r);
      g.moveTo(-r * 0.3, -r * 0.86); g.lineTo(0, -r * 0.58); g.lineTo(r * 0.3, -r * 0.86);
    }
    g.stroke();
  } else {
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  }
  return c;
}

export function makeSnow(c: Canvas) {
  const g = c.getContext("2d") as Pen | null;
  let w = 0, h = 0, dpr = 1, age = 0, end = Infinity, o: SnowOptions = { count: 0 }, art: Canvas[] = [];
  const sizes = () => { const big = o.big ?? 15; return [2.6, 4, 6, big * 0.7, big]; };
  const draw = () => { art = sizes().map((s, i) => sprite(s, dpr, i > 2, !!o.shade)); };
  const make = (first: boolean) => {
    const k = Math.random() < 0.72 ? Math.floor(rnd(0, 3)) : Math.floor(rnd(3, 5)), size = sizes()[k];
    return { k, x: rnd(0, w), y: first ? rnd(-h * 0.35, h) : rnd(-30, -10), v: 16 + size * 2.6 + rnd(0, 12), sway: rnd(6, 20), ph: rnd(0, TAU), spin: rnd(-0.7, 0.7), a: rnd(0.55, 0.95) };
  };
  let flakes: ReturnType<typeof make>[] = [];
  const fresh = () => { flakes = Array.from({ length: o.count }, () => make(true)); };
  const wipe = () => { g?.setTransform(1, 0, 0, 1, 0, 0); g?.clearRect(0, 0, c.width, c.height); };
  return {
    size(width: number, height: number, scale: number) {
      const hidden = !w;
      [w, h, dpr] = [width, height, scale];
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      if (o.count) { draw(); if (hidden) fresh(); }
    },
    /** Саҳифаи нав: барфе, ки меборад, аз ҳамон ҷо давом мекунад. Агар тамом шуда бошад, донаҳои нав оҳиста пайдо мешаванд */
    start(options: SnowOptions) {
      o = options;
      draw();
      if (flakes.length) while (flakes.length < o.count) flakes.push(make(false));
      else { age = 0; fresh(); }
      end = age + (o.seconds ?? Infinity);
    },
    stop() { flakes = []; wipe(); },
    /** Як кадр. false — барф тамом шуд */
    step(dt: number): boolean {
      if (!g || !flakes.length) return false;
      age += dt;
      const over = age > end;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const come = Math.min(1, age / 1.2);
      flakes = flakes.filter((f) => {
        f.y += f.v * dt;
        if (f.y < h + 16) return true;
        if (!over) Object.assign(f, make(false));
        return !over;
      });
      for (const f of flakes) {
        const s = art[f.k].width / dpr, x = f.x + Math.sin(age * 0.8 + f.ph) * f.sway;
        g.globalAlpha = f.a * come * Math.min(1, Math.max(0, (h - f.y) / 40));
        if (f.k < 3) { g.drawImage(art[f.k], x - s / 2, f.y - s / 2, s, s); continue; }
        g.save();
        g.translate(x, f.y);
        g.rotate(f.ph + age * f.spin);
        g.drawImage(art[f.k], -s / 2, -s / 2, s, s);
        g.restore();
      }
      return flakes.length > 0;
    },
  };
}
export type Snow = ReturnType<typeof makeSnow>;

/** Фармон аз саҳифа ба барф */
export type SnowOrder = { size?: [w: number, h: number, dpr: number]; start?: SnowOptions; run?: boolean; end?: boolean };

/**
 * Як canvas бо вақти худаш: 30 кадр дар сония, барои барфи ором бас аст. later — кадри навбатиро кай кашидан.
 * Баъди кушодани саҳифа барф 400 мс интизор мешавад: он лаҳза телефон бо худи саҳифа банд аст.
 */
export function runSnow(c: Canvas, later: Later) {
  const snow = makeSnow(c);
  let last = 0, cancel: (() => void) | null = null, on = false, wait = false;
  const tick = () => {
    const t = performance.now(), more = snow.step(Math.min(0.06, (t - last) / 1000));
    last = t;
    cancel = more && on ? later(tick) : null;
  };
  return (m: SnowOrder) => {
    if (m.size) snow.size(...m.size);
    if (m.start) { snow.start(m.start); wait = true; }
    if (m.run !== undefined) on = m.run;
    if (m.end) { on = false; snow.stop(); }
    if (!on) { cancel?.(); cancel = null; }
    else if (!cancel) { last = performance.now(); cancel = later(tick, wait ? 400 : undefined); wait = false; }
  };
}
