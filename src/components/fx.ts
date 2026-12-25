/**
 * Барф, мушак ва барфакҳои хурд: ҳамааш дар canvas, бе китобхона. Ҳеҷ кадом ламсро намегирад.
 * Бо «ҳаракати кам» ва дар телефони бо хотираи кам (data-lite) ҳеҷ чиз иҷро намешавад.
 * Агар саҳифа суст равад (data-slow), барфи доимӣ меистад, вале мушаки кӯтоҳ мемонад.
 */
const root = () => document.documentElement;
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || root().dataset.lite === "1";

/** Телефон ба ҳаракатҳо намерасад (< 22 кадр дар сония): барф ва дурахшро хомӯш мекунем. iPhone хотираи худро намегӯяд, пас танҳо чен кардан мумкин аст. */
export function watchSpeed(): () => void {
  let raf = 0;
  const wait = setTimeout(() => {
    let n = 0;
    const t0 = performance.now();
    raf = requestAnimationFrame(function count(t) {
      n++;
      if (t - t0 < 1500) raf = requestAnimationFrame(count);
      // саҳифаи пинҳон кадр намедиҳад: он вақт хулоса намебарорем
      else if (t - t0 < 2500 && n / ((t - t0) / 1000) < 22) root().dataset.slow = "1";
    });
  }, 2000);
  return () => { clearTimeout(wait); cancelAnimationFrame(raf); };
}
const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Барфаки шашпар (арм бо ду шоха) ё доначаи нарм; пешакӣ кашида мешавад, то ҳар кадр арзон бошад */
function sprite(size: number, dpr: number, star: boolean, shade: boolean): HTMLCanvasElement {
  const pad = 3, side = Math.ceil((size + pad * 2) * dpr), c = document.createElement("canvas");
  c.width = c.height = side;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  g.translate(size / 2 + pad, size / 2 + pad);
  // дар заминаи равшан барфи сафед бе соя намоён нест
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

/** Канвасро ба андозаи худаш мувофиқ мекунад */
function fit(c: HTMLCanvasElement) {
  const dpr = Math.min(1.5, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  return { dpr, w, h };
}

/**
 * Барф дар дохили canvas. seconds — баъди ин вақт донаҳои нав намеафтанд ва барф ором тамом мешавад (батарея).
 * Вақте canvas дар экран нест ё `under` онро мепӯшонад, ҳисоб меистад. 30 кадр: барои барфи ором бас аст, телефон сабук мемонад.
 * Бармегардонад: қатъ кардан.
 */
export function snowfall(c: HTMLCanvasElement, o: { count: number; seconds?: number; shade?: boolean; big?: number; under?: Element | null }): () => void {
  const g = c.getContext("2d");
  if (!g || calm() || root().dataset.slow) return () => { /* */ };
  let { dpr, w, h } = fit(c), raf = 0, last = 0, age = 0, seen = true, covered = false;
  const big = o.big ?? 15;
  const kinds = [[2.6, false], [4, false], [6, false], [big * 0.7, true], [big, true]] as const;
  let art = kinds.map(([s, star]) => sprite(s, dpr, star, !!o.shade));
  const make = (first: boolean) => {
    const k = Math.random() < 0.72 ? Math.floor(rnd(0, 3)) : Math.floor(rnd(3, 5)), size = kinds[k][0];
    return { k, x: rnd(0, w), y: first ? rnd(-h * 0.35, h) : rnd(-30, -10), v: 16 + size * 2.6 + rnd(0, 12), sway: rnd(6, 20), ph: rnd(0, TAU), spin: rnd(-0.7, 0.7), a: rnd(0.55, 0.95) };
  };
  let flakes = Array.from({ length: o.count }, () => make(true));
  const frame = (t: number) => {
    if (t - last < 30) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.06, (t - last) / 1000 || 0);
    last = t;
    age += dt;
    if (root().dataset.slow) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); flakes = []; raf = 0; return; }
    const over = o.seconds !== undefined && age > o.seconds;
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
    raf = flakes.length && seen && !covered ? requestAnimationFrame(frame) : 0;
  };
  const go = () => { if (!raf && seen && !covered && flakes.length) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); });
  io.observe(c);
  const lid = new IntersectionObserver(([e]) => { covered = e.isIntersecting; go(); }, { rootMargin: "0px 0px -45% 0px" });
  if (o.under) lid.observe(o.under);
  const ro = new ResizeObserver(() => {
    if (Math.abs(c.clientWidth - w) < 2 && Math.abs(c.clientHeight - h) < 2) return;
    ({ dpr, w, h } = fit(c));
    art = kinds.map(([s, star]) => sprite(s, dpr, star, !!o.shade));
  });
  ro.observe(c);
  go();
  return () => { cancelAnimationFrame(raf); io.disconnect(); lid.disconnect(); ro.disconnect(); };
}

// ---------------------------------------------------------------- мушак ва барфакҳои рӯи саҳифа
type Bit = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; color: string; flake: boolean; rot: number; g: number; trail: boolean };
let sheet: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; dpr: number; bits: Bit[]; raf: number; last: number; timers: number } | null = null;

function open() {
  if (sheet) return sheet;
  const c = document.createElement("canvas");
  c.className = "fx-sheet";
  c.setAttribute("aria-hidden", "true");
  document.body.append(c);
  const g = c.getContext("2d");
  if (!g) { c.remove(); return null; }
  sheet = { c, g, dpr: fit(c).dpr, bits: [], raf: 0, last: performance.now(), timers: 0 };
  return sheet;
}

function draw(t: number) {
  const s = sheet;
  if (!s) return;
  const dt = Math.min(0.04, (t - s.last) / 1000), g = s.g;
  s.last = t;
  g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
  g.clearRect(0, 0, s.c.width, s.c.height);
  s.bits = s.bits.filter((b) => (b.age += dt) < b.life);
  for (const b of s.bits) {
    const drag = Math.exp(-1.9 * dt);
    b.vx *= drag;
    b.vy = b.vy * drag + b.g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    g.globalAlpha = Math.min(1, (1 - b.age / b.life) * 1.8);
    g.strokeStyle = g.fillStyle = b.color;
    if (b.flake) {
      g.lineWidth = Math.max(1, b.size * 0.13);
      g.lineCap = "round";
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = b.rot + b.age * 1.6 + (i * Math.PI) / 3, dx = Math.cos(a) * b.size / 2, dy = Math.sin(a) * b.size / 2;
        g.moveTo(b.x - dx, b.y - dy); g.lineTo(b.x + dx, b.y + dy);
      }
      g.stroke();
    } else if (b.trail) {
      g.lineWidth = b.size;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05); g.lineTo(b.x, b.y); g.stroke();
    } else {
      g.beginPath(); g.arc(b.x, b.y, b.size / 2, 0, TAU); g.fill();
    }
  }
  if (s.bits.length || s.timers) s.raf = requestAnimationFrame(draw);
  else { s.c.remove(); sheet = null; }
}
function wake(s: NonNullable<typeof sheet>) { if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(draw); } }

const PARTY = ["#22c55e", "#4ade80", "#16a34a", "#ffc24d", "#ffffff"];
const isWinter = () => !!root().dataset.season;

/** Аз зери ангушт: барфакҳо (зимистон) ё шарораҳои сабз */
export function sparkle(x: number, y: number, n = 9) {
  if (calm()) return;
  const s = open();
  if (!s) return;
  const winter = isWinter(), dark = root().dataset.theme === "dark";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(-0.3, 0.3), v = rnd(90, 210);
    s.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rnd(0.55, 0.95), age: 0, size: winter ? rnd(8, 14) : rnd(3, 5.5), color: winter ? (dark || i % 2 ? "#d7fbe5" : "#16a34a") : PARTY[i % 4], flake: winter, rot: rnd(0, 3), g: 170, trail: false });
  }
  wake(s);
}

/** Мушакбозӣ болои саҳифа, як бор. shots — чанд мушак */
export function fireworks(shots = 6) {
  if (calm()) return;
  const s = open();
  if (!s) return;
  const W = innerWidth, H = innerHeight;
  for (let k = 0; k < shots; k++) {
    s.timers++;
    setTimeout(() => {
      s.timers--;
      if (sheet !== s) return;
      const x = rnd(W * 0.16, W * 0.84), y = rnd(H * 0.12, H * 0.42), main = PARTY[k % 4], n = 34, power = rnd(190, 290);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rnd(-0.06, 0.06), v = power * (i % 3 === 0 ? 0.55 : 1) * rnd(0.9, 1.08);
        s.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(1, 1.7), age: 0, size: rnd(2, 3.4), color: i % 4 === 0 ? PARTY[(k + 3) % 5] : main, flake: false, rot: 0, g: 120, trail: true });
      }
      if (isWinter()) for (let i = 0; i < 6; i++) s.bits.push({ x, y, vx: rnd(-150, 150), vy: rnd(-150, 60), life: rnd(1.6, 2.4), age: 0, size: rnd(10, 17), color: "#d7fbe5", flake: true, rot: rnd(0, 3), g: 90, trail: false });
      wake(s);
    }, 120 + k * 420 + (k % 2 ? 90 : 0));
  }
  wake(s);
}

/** Мавҷ аз ҷои ангушт дар дохили тугма ё карта. Қабати алоҳида болои саҳифа: худи тугма тағйир намеёбад */
export function wave(el: Element, x: number, y: number) {
  if (calm()) return;
  const r = el.getBoundingClientRect(), box = document.createElement("span"), dot = document.createElement("i");
  if (r.width < 24 || r.height < 24) return;
  const far = Math.hypot(Math.max(x - r.left, r.right - x), Math.max(y - r.top, r.bottom - y));
  box.className = "fx-wave";
  box.setAttribute("aria-hidden", "true");
  box.dataset.on = el.matches(".btn-primary, .btn-danger, .day-on") ? "dark" : "light";
  Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: getComputedStyle(el).borderRadius });
  Object.assign(dot.style, { left: `${x - r.left - far}px`, top: `${y - r.top - far}px`, width: `${far * 2}px`, height: `${far * 2}px` });
  box.append(dot);
  // равзанаи кушода болотар аз саҳифа аст: мавҷ бояд дар дохили он бошад
  (el.closest("dialog[open]") ?? document.body).append(box);
  const gone = () => { box.remove(); removeEventListener("scroll", gone, true); };
  addEventListener("scroll", gone, { capture: true, passive: true });
  dot.addEventListener("animationend", gone);
  setTimeout(gone, 900);
}

/** Барф аз шохаҳои арча мерезад */
export function shedSnow(el: Element, n = 22) {
  if (calm()) return;
  const s = open();
  if (!s) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const k = Math.random(), half = (0.12 + k * 0.36) * r.width;
    s.bits.push({ x: r.left + r.width / 2 + rnd(-half, half), y: r.top + (0.15 + k * 0.7) * r.height, vx: rnd(-70, 70), vy: rnd(-60, 30), life: rnd(0.9, 1.7), age: 0, size: i % 3 ? rnd(3, 6) : rnd(9, 14), color: "#ffffff", flake: i % 3 === 0, rot: rnd(0, 3), g: 260, trail: false });
  }
  wake(s);
}

/** Акси нав мисли Polaroid аз тугма мебарояд, оҳиста равшан мешавад ва ба ҳисоби аксҳо мепарад */
export function polaroid(from: Element, url: string, text: string, onto: string) {
  const done = () => URL.revokeObjectURL(url);
  if (calm()) return done();
  const box = document.createElement("figure"), img = new Image(), cap = document.createElement("figcaption");
  box.className = "fx-polaroid";
  box.setAttribute("aria-hidden", "true");
  img.src = url;
  cap.textContent = text;
  box.append(img, cap);
  document.body.append(box);
  const a = from.getBoundingClientRect(), b = box.getBoundingClientRect(), ease = "cubic-bezier(0.22, 1, 0.36, 1)", rest = "rotate(-3deg)";
  const to = (r: DOMRect, k: number, turn: number) => `translate(${r.left + r.width / 2 - b.left - b.width / 2}px, ${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${k}) rotate(${turn}deg)`;
  box.animate([{ transform: to(a, 0.12, -24), opacity: 0.4 }, { transform: rest, opacity: 1 }], { duration: 620, easing: ease, fill: "forwards" });
  img.animate([{ filter: "brightness(0.2) sepia(1) blur(5px)" }, { filter: "brightness(1.15) sepia(0.5) blur(1px)", offset: 0.6 }, { filter: "none" }], { duration: 1500, delay: 260, fill: "backwards", easing: "ease-out" });
  setTimeout(() => {
    const goal = document.getElementById(onto), g = goal?.getBoundingClientRect();
    const end = box.animate([{ transform: rest, opacity: 1 }, { transform: g ? to(g, 0.1, 12) : "translateY(24px)", opacity: 0 }], { duration: 480, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
    end.onfinish = () => { box.remove(); done(); nudge(goal, true); if (g) sparkle(g.left + g.width / 2, g.top + g.height / 2, 11); };
  }, 2300);
}

/** Рақам дар майдон ба тарафи тағйир меҷаҳад: зиёд ба боло, кам ба поён */
export function nudge(el: Element | null, up: boolean) {
  if (!el || calm()) return;
  el.animate([{ transform: "none" }, { transform: `translateY(${up ? -5 : 5}px)`, offset: 0.35 }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
}

/** Матни кӯтоҳ, ки аз болои элемент мехезад: «−0,6 кг» */
export function floatText(el: Element | null, text: string) {
  if (!el || calm()) return;
  const r = el.getBoundingClientRect(), t = document.createElement("span");
  t.className = "fx-text";
  t.setAttribute("aria-hidden", "true");
  t.textContent = text;
  t.style.left = `${r.left + r.width / 2}px`;
  t.style.top = `${r.top + r.height * 0.3}px`;
  t.addEventListener("animationend", () => t.remove());
  document.body.append(t);
}
