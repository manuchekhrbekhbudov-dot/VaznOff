/**
 * Расми хӯрок (агар акси воқеӣ набошад): табақ аз боло, нур аз чапу боло, хатти сиёҳ — ҳамон
 * услуби одамчаи «Комикс». Расм аз ТАРКИБИ хӯрок ва граммаш кашида мешавад: қисми калонтар ҷои
 * бештар мегирад. Ягон расм аз интернет гирифта нашудааст.
 */
export type ArtPart = { slug: string; grams: number };
export type ArtInput = { slug: string; label?: string | null; parts: readonly ArtPart[] };

const INK = "#111827";
const f = (x: number) => String(Math.round(x * 10) / 10);
const ink = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const at = (x: number, y: number, rot: number, body: string, scale = 1) =>
  `<g transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${f(rot)})` : ""}${scale !== 1 ? ` scale(${Math.round(scale * 100) / 100})` : ""}">${body}</g>`;
const circle = (r: number, fill: string, extra = "", cx = 0, cy = 0) =>
  `<circle${cx ? ` cx="${f(cx)}"` : ""}${cy ? ` cy="${f(cy)}"` : ""} r="${f(r)}" fill="${fill}"${extra ? ` ${extra}` : ""}/>`;
const path = (d: string, fill: string, extra = "") => `<path d="${d}" fill="${fill}"${extra ? ` ${extra}` : ""}/>`;
/** Дурахши нур: ҳамеша аз чапу боло, бо гардиши порча иваз намешавад */
const shine = (r: number, rot = 0) => {
  const a = (d: number) => ((d - rot) * Math.PI) / 180;
  const p = (d: number) => `${f(Math.cos(a(d)) * r)} ${f(Math.sin(a(d)) * r)}`;
  return `<path d="M${p(188)}A${f(r)} ${f(r)} 0 0 1 ${p(252)}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`;
};

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- порчаҳо (марказ 0,0, радиус ≈ 10)
type Piece = (rot: number) => string;
type PieceName = keyof typeof PIECES;

const around = (k: number, r: number, body: (deg: number) => string) =>
  Array.from({ length: k }, (_, i) => { const d = (360 / k) * i, a = (d * Math.PI) / 180; return at(Math.cos(a) * r, Math.sin(a) * r, d, body(d)); }).join("");

const PIECES = {
  tomato: (rot) => circle(11.5, "#e23b2e", ink()) + circle(8.6, "#f4705d")
    + `<g transform="rotate(${f(rot)})">${around(3, 4.4, () => `<ellipse rx="2.9" ry="2.2" fill="#ffd9b8"/>`)}</g>` + shine(9.6),
  cucumber: (rot) => circle(11, "#2f8a3c", ink()) + circle(8.4, "#dcf2b8")
    + `<g transform="rotate(${f(rot)})">${around(5, 4.2, () => `<ellipse rx="1.9" ry=".9" fill="#93c46d"/>`)}</g>` + shine(9.2),
  carrot: (rot) => circle(8, "#ee7a1a", ink(2.2)) + circle(5, "#ff9d42")
    + `<g transform="rotate(${f(rot)})">${around(5, 2.6, () => `<path d="M-1.3 0H1.3" stroke="#e06a10" stroke-width="1"/>`)}</g>` + shine(6.4),
  potato_boiled: () => path("M-12 -3C-10 -11 4 -12 9 -8 14 -3 13 7 7 10 0 13 -10 11 -12.5 4Z", "#f7d774", ink())
    + path("M8 9.5C0 12 -8 10.5 -11 5 -5 9 3 8.5 9.5 4 9.8 6.5 9 8.5 8 9.5Z", "#e2b44b") + path("M-8 -4C-6 -8 0 -9 3 -8 -1 -6.5 -5 -5 -8 -4Z", "#fff3c4"),
  pumpkin: () => path("M-11 -7 6 -10.5 11.5 5 -5 10.5Z", "#f58a1f", `${ink()} `) + path("M-10 -6.5 6 -9.7 7.3 -6 -8.8 -2.7Z", "#ffb869") + path("M10.7 5 -5 10 -6 7 9.7 2.2Z", "#c9610f"),
  beans_cooked: () => path("M-8 -2C-8 -8 0 -8 2 -4.5 5 -8 10 -5 8.5 1 7 7 -7 8 -8 -2Z", "#93302b", ink(2)) + path("M-5 -4C-3.5 -6 -1.5 -6 0 -4.7", "none", 'stroke="#e08a80" stroke-width="1.8" stroke-linecap="round"'),
  chickpeas_cooked: () => circle(6.8, "#ecc677", ink(2)) + path("M3 -5.5C5 -6.5 7 -5 6.5 -3", "#d9a94e") + shine(4.4),
  cabbage: () => ["M-15 4C-8 -9 5 9 15 -4", "M-12 -7C-4 6 5 -9 13 7", "M-10 11C-3 1 6 13 12 1"]
    .map((d) => path(d, "none", ink(6)) + path(d, "none", 'stroke="#c3e691" stroke-width="3.6" stroke-linecap="round"') + path(d, "none", 'stroke="#f2fbdd" stroke-width="1.2" stroke-linecap="round"')).join(""),
  apple: () => path("M-14 -4C-6 -8.5 6 -8.5 14 -4 12 7 5 11 0 11S-12 7 -14 -4Z", "#d8382e", ink()) + path("M-11 -3.5C-5 -6.5 5 -6.5 11 -3.5 9 4 4 7 0 7S-9 4 -11 -3.5Z", "#fff4d6")
    + `<ellipse cy="-.5" rx="1.4" ry="2.2" fill="#7a4a26"/>`,
  onion: () => circle(6.5, "none", ink(5)) + circle(6.5, "none", 'stroke="#f2e4f7" stroke-width="2.4"'),
  beef_lean_cooked: () => path("M-12 -4C-9 -11 5 -11 10 -7 14 -2 11 8 5 10 -3 12 -12 8 -12 -4Z", "#8d4a33", ink()) + path("M8 8C0 12 -9 8 -11 1 -5 6 3 6.5 11 1 10.5 4 9.5 6.5 8 8Z", "#6b3322") + path("M-7 -5C-4 -8 1 -8.5 4 -7.5 0 -6 -4 -4.5 -7 -5Z", "#c98468"),
  meatball: () => circle(12.5, "#8d4a33", ink()) + path("M10 6.5A12 12 0 0 1 -8 8.5C-2 10 6 9 10 6.5Z", "#6b3322") + shine(9) + circle(1.2, "#6b3322", "", 3, -2) + circle(1.1, "#6b3322", "", -3, 2.5),
  chicken_chunk: () => path("M-11 -5C-7 -10 6 -10 10 -5 13 2 9 9 2 9.5 -6 10 -13 5 -11 -5Z", "#f8dfb4", ink()) + path("M-10.5 -4C-7 -9 6 -9 9.5 -4.5 4 -6 -4 -6 -10.5 -4Z", "#c98a4b"),
  egg_boiled: () => `<ellipse rx="11.5" ry="14" fill="#fff" ${ink()}/>` + path("M9.5 6C6 12.5 -3 14 -7.5 8.5 -2 11 5 10 9.5 6Z", "#dfe6ea") + circle(6.8, "#ffb224", "", 0, 1) + circle(1.7, "#fff3c4", "", -2.3, -1.5),
  egg_fried: () => path("M-19 2C-22 -11 -7 -18 3 -15 15 -16 21 -4 17 5 15 14 3 18 -6 14 -14 14 -19 9 -19 2Z", "#fff", ink()) + path("M16 6C13 13 2 16.5 -6 13 -11 13 -15 10.5 -17 7 -8 12 8 12 16 6Z", "#dfe6ea") + circle(7.5, "#ffb224", ink(1.6)) + circle(1.9, "#fff3c4", "", -2.5, -2.5),
} satisfies Record<string, Piece>;

/** «Герой»-и табақ: порчаи калони сафеда, дар мобайн */
const chickenBreast = () => [-22, -11, 0, 11, 22].map((x, i) => at(x, Math.abs(i - 2) * 1.5, (i - 2) * 5,
  `<rect x="-7" y="-17" width="14" height="34" rx="6.5" fill="#f8dfb4" ${ink()}/><path d="M-5.8 -11C-5 -16.5 5 -16.5 5.8 -11 2 -13 -2 -13 -5.8 -11Z" fill="#c98a4b"/><path d="M-4 -1.5 4 -4M-4 5.5 4 3" stroke="#d9a868" stroke-width="1.8" stroke-linecap="round"/>`)).join("");
const fish = (body: string, dark: string) => path("M-38 1C-26 -17 8 -18 24 -4L39 -14 36 1 39 16 24 5C8 19 -26 18 -38 1Z", body, ink(2.6))
  + path("M23 5C8 17 -22 16 -34 4 -18 11 8 10 24 2Z", dark) + circle(2.3, INK, "", -27, -2.5) + circle(.8, "#fff", "", -27.7, -3.3)
  + path("M-18 -10C-14 -3 -14 5 -18 11M-6 -8C-3 -3 -3 4 -6 9M6 -7C9 -3 9 3 6 7", "none", `stroke="${dark}" stroke-width="2.2" stroke-linecap="round"`)
  + path("M-28 -8C-18 -14 -4 -14.5 6 -11.5", "none", 'stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"');
const omelet = () => path("M-42 10C-42 -20 -18 -30 0 -30S42 -20 42 10C24 20 -24 20 -42 10Z", "#ffd257", ink(2.6)) + path("M40 9C24 18 -24 18 -40 9 -22 12 22 12 40 9Z", "#e6a52f")
  + path("M-31 -8C-26 -19 -14 -24 -4 -25", "none", 'stroke="#fff4c4" stroke-width="3" stroke-linecap="round"')
  + [[-20, -6], [4, -15], [20, -4], [-4, 1], [28, 6], [-30, 4]].map(([x, y], i) => at(x, y, i * 50, `<ellipse rx="3.2" ry="1.5" fill="${i % 2 ? "#2fa24a" : "#ee9f2c"}"/>`)).join("");
/** Чанд доира бо як контури умумӣ (творог, кӯпруки мурғ) */
const cluster = (pts: [number, number, number][], fill: string, shade: string) =>
  pts.map(([x, y, r]) => circle(r, fill, ink(4.6), x, y)).join("") + pts.map(([x, y, r]) => circle(r, fill, "", x, y)).join("")
  + pts.map(([x, y, r]) => `<path d="M${f(x + r * 0.7)} ${f(y + r * 0.2)}A${f(r * 0.75)} ${f(r * 0.75)} 0 0 1 ${f(x)} ${f(y + r * 0.72)}" fill="none" stroke="${shade}" stroke-width="1.8" stroke-linecap="round"/>`).join("");
const tvorog = () => cluster([[-15, 3, 8], [-5, -8, 8.5], [8, -8, 8], [17, 2, 8], [7, 9, 8.5], [-6, 10, 8], [1, 1, 9]], "#fffdf4", "#e3dcc2");
const dollop = () => path("M-16 2C-17 -10 -5 -16 5 -14 16 -13 20 0 14 9 8 17 -7 16 -12 11 -15 9 -16 6 -16 2Z", "#fff", ink()) + path("M-8 3C-8 -6 6 -8 8 0 9 6 0 8 -1 3", "none", 'stroke="#ccd8cc" stroke-width="2.4" stroke-linecap="round"');
const breadSlice = () => path("M-19 -9C-19 -16 19 -16 19 -9L17 12C6 16 -6 16 -17 12Z", "#7d4b2a", ink(2.6)) + path("M-14.5 -7C-14 -11.5 14 -11.5 14.5 -7L13 8.5C5 11.5 -5 11.5 -13 8.5Z", "#b98153")
  + [[-7, -3], [3, -5], [8, 2], [-2, 4], [-9, 4]].map(([x, y]) => circle(1.3, "#7d4b2a", "", x, y)).join("");
const leaf = () => [[0, -5, 0], [-5.5, 1, -60], [5.5, 1, 60]].map(([x, y, r]) => at(x, y, r, `<ellipse rx="3" ry="4.8" fill="#2fa24a" ${ink(1.5)}/>`)).join("");

// ---------------------------------------------------------------- замина: ғалла ва лӯбиёгӣ
const PADS: Record<string, { fill: string; dots: [string, string]; size: [number, number]; n: number }> = {
  buckwheat_cooked: { fill: "#8b5a35", dots: ["#c08c5b", "#5c381d"], size: [2.6, 1.9], n: 1 },
  lentils_cooked: { fill: "#dd9440", dots: ["#f6c07a", "#ab6420"], size: [2.8, 2], n: 1 },
  mung_cooked: { fill: "#7c983e", dots: ["#b3cc6c", "#526b28"], size: [2.7, 2], n: 1 },
  oats_cooked: { fill: "#f3e4c4", dots: ["#fffaf0", "#d6bd8b"], size: [3.6, 1.9], n: 0.7 },
  yogurt_plain: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  chakka: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  bake: { fill: "#fbd98a", dots: ["#fff1c2", "#e09a35"], size: [4, 2.4], n: 0.45 },
  tomato_sauce: { fill: "#e4552f", dots: ["#f58a63", "#b83a1c"], size: [4.2, 2.6], n: 0.45 },
};
const C = 100;
const polar = (r: number, deg: number): [number, number] => [C + Math.cos((deg * Math.PI) / 180) * r, C + Math.sin((deg * Math.PI) / 180) * r];

/** Донаҳои хурд: ҳар дона — хатчаи кӯтоҳ бо нӯги мудаввар (файл сабук мемонад) */
function dots(pad: string, a0: number, a1: number, r0: number, r1: number, rnd: () => number): string {
  const p = PADS[pad];
  const area = ((a1 - a0) / 360) * Math.PI * (r1 * r1 - r0 * r0);
  const k = Math.min(90, Math.round((area / 90) * p.n));
  const group = ["", ""];
  for (let i = 0; i < k; i++) {
    const r = Math.sqrt(r0 * r0 + (r1 * r1 - r0 * r0) * ((i + 0.5) / k));
    const [x, y] = polar(r, a0 + (a1 - a0) * ((i * 0.618034 + rnd() * 0.06) % 1));
    const turn = rnd() * Math.PI, len = p.size[0] - p.size[1] + 0.2;
    group[i % 3 === 0 ? 1 : 0] += `M${f(x)} ${f(y)}l${f(Math.cos(turn) * len)} ${f(Math.sin(turn) * len)}`;
  }
  return group.map((d, i) => (d ? `<path d="${d}" fill="none" stroke="${p.dots[i]}" stroke-width="${f(p.size[1] * 2)}" stroke-linecap="round"/>` : "")).join("");
}

/** Ҷурғот ва чакка: мавҷҳои нарм, то сафедӣ холӣ нанамояд */
const swirl = (x: number, y: number, s = 1) => at(x, y, 0,
  path("M-20 4C-20 -14 8 -20 16 -6 22 8 2 18 -6 8 -10 0 2 -6 6 0M-30 16C-18 30 14 30 28 14M-28 -14C-20 -28 4 -32 18 -24", "none", 'stroke="#d3e0d3" stroke-width="2.6" stroke-linecap="round"'), s);

function padSector(pad: string, a0: number, a1: number, r: number, rnd: () => number): string {
  const p = PADS[pad];
  const white = pad === "yogurt_plain" || pad === "chakka";
  if (a1 - a0 > 355) return circle(r, p.fill, ink(2.6), C, C) + dots(pad, 0, 360, 0, r - 5, rnd) + (white ? swirl(C, C, 1.3) : "");
  const e = 7;
  const [x0, y0] = polar(r - e, a0 + 7), [x1, y1] = polar(r - e, a1 - 7), [cx, cy] = polar(9, (a0 + a1) / 2);
  const d = `M${f(cx)} ${f(cy)}L${f(x0)} ${f(y0)}A${r - e} ${r - e} 0 ${a1 - a0 - 14 > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}Z`;
  return path(d, INK, `stroke="${INK}" stroke-width="${e * 2 + 4.8}" stroke-linejoin="round"`) + path(d, p.fill, `stroke="${p.fill}" stroke-width="${e * 2}" stroke-linejoin="round"`)
    + (white ? swirl(...polar(42, (a0 + a1) / 2), 0.72) : dots(pad, a0 + 5, a1 - 5, 12, r - 4, rnd));
}

// ---------------------------------------------------------------- ҷойгиркунӣ
const HERO = new Set(["chicken_breast_cooked", "beef_lean_cooked", "carp_cooked", "pollock_cooked", "egg_boiled", "egg_raw", "tvorog"]);
const HIDDEN = new Set(["water", "salt", "vegetable_oil", "oats_dry"]);
const isPiece = (slug: string): slug is PieceName => slug in PIECES;

/** Ҳар шакл як бор дар <defs> навишта мешавад, баъд бо <use> такрор */
function sheet(prefix: string) {
  const ids = new Map<string, string>();
  let defs = "";
  const add = (key: string, body: () => string) => {
    let id = ids.get(key);
    if (!id) { id = `${prefix}${ids.size.toString(36)}`; ids.set(key, id); defs += `<g id="${id}">${body()}</g>`; }
    return id;
  };
  const put = (id: string, x: number, y: number, rot = 0, scale = 1) => (rot || scale !== 1
    ? `<use href="#${id}" transform="translate(${f(x)} ${f(y)})${rot ? ` rotate(${f(rot)})` : ""}${scale !== 1 ? ` scale(${Math.round(scale * 100) / 100})` : ""}"/>`
    : `<use href="#${id}" x="${f(x)}" y="${f(y)}"/>`);
  return {
    /** порча; `turn` — намуди гардиш (0–2), то ҳама якхела нанамоянд */
    piece: (name: PieceName, x: number, y: number, o: { turn?: number; rot?: number; scale?: number } = {}) =>
      put(add(`${name}${o.turn ?? 0}`, () => PIECES[name]((o.turn ?? 0) * 50)), x, y, o.rot, o.scale),
    leaf: (x: number, y: number, rot: number) => put(add("leaf", leaf), x, y, rot, 0.95),
    defs: () => (defs ? `<defs>${defs}</defs>` : ""),
  };
}
type Sheet = ReturnType<typeof sheet>;

/** Порчаҳо дар қисми табақ: қаторҳои камонӣ */
function fillSector(s: Sheet, name: PieceName, a0: number, a1: number, rings: [number, number][], rnd: () => number, scale = 1): string {
  let out = "";
  for (const [r, gap] of rings) {
    const k = Math.max(1, Math.round(((a1 - a0) * Math.PI * r) / 180 / gap));
    for (let i = 0; i < k; i++) {
      const [x, y] = polar(r + (rnd() - 0.5) * 3, a0 + ((a1 - a0) * (i + 0.5)) / k);
      out += s.piece(name, x, y, { turn: Math.floor(rnd() * 3), scale });
    }
  }
  return out;
}

function heroes(s: Sheet, slug: string, main: readonly ArtPart[]): string {
  const has = (x: string) => main.find((p) => p.slug === x);
  const group = (name: PieceName, spots: [number, number, number?][], scale = 1) =>
    spots.map(([x, y, rot]) => s.piece(name, C + x, C + y, { rot, scale })).join("");
  const chicken = has("chicken_breast_cooked"), beef = has("beef_lean_cooked"), eggs = has("egg_boiled"), raw = has("egg_raw");
  let out = "";
  if (has("tvorog") && !raw) out += at(C, C, 0, tvorog(), 1.15);
  if (raw && /omelet/.test(slug)) out += at(C, C - 6, -14, omelet(), 1.12);
  if (has("carp_cooked")) out += at(C + 2, C - 4, -18, fish("#e8ad62", "#c07f38"), 1.12);
  if (has("pollock_cooked")) out += at(C + 2, C - 4, -18, fish("#e6ebee", "#b4c2cb"), 1.12);
  if (chicken) {
    out += /mince/.test(slug) ? group("chicken_chunk", [[-16, -4], [0, -14], [15, -3], [-6, 8], [9, 11]], 0.8)
      : at(C, C - 2, -16, chickenBreast(), chicken.grams < 60 ? 0.88 : 1.05);
  }
  if (beef) {
    out += /balls|kofta/.test(slug) ? group("meatball", [[-15, -8], [12, -13], [-3, 11], [20, 8]])
      : group("beef_lean_cooked", [[-17, -7], [2, -15], [18, -3], [-7, 9], [11, 12]], 0.95);
  }
  if (eggs) out += eggs.grams >= 90 ? group("egg_boiled", [[-17, -9, -20], [11, -15, 14], [-7, 15, 30], [21, 10, -28]]) : group("egg_boiled", [[-12, -4, -18], [13, 4, 22]], 1.1);
  return out;
}

const herbs = (s: Sheet, parts: readonly ArtPart[], spots: [number, number, number][]) =>
  parts.some((p) => p.slug === "herbs") ? spots.map(([x, y, r]) => s.leaf(x, y, r)).join("") : "";

function plateBase(bowl: boolean, base: string): string {
  // нақши канор: баргчаҳои сабзи бренд, мисли табақҳои маҳаллӣ
  const petals = Array.from({ length: 24 }, (_, i) => {
    const long = i % 2 ? 0.1 : 4.6;
    const [x, y] = polar(bowl ? 82.5 : 81, i * 15);
    const a = ((i * 15 + 90) * Math.PI) / 180;
    return `M${f(x - (Math.cos(a) * long) / 2)} ${f(y - (Math.sin(a) * long) / 2)}l${f(Math.cos(a) * long)} ${f(Math.sin(a) * long)}`;
  }).join("");
  return `<ellipse cx="105" cy="108" rx="91" ry="89" opacity=".16"/>` + circle(91, "#fff", ink(3), C, C)
    + `<path d="${petals}" stroke="#16a34a" stroke-width="3.2" stroke-linecap="round"/>`
    + circle(bowl ? 74 : 72, base, bowl ? ink(2.6) : 'stroke="#d5ddd3" stroke-width="2"', C, C);
}

const broth = (parts: readonly ArtPart[]) => {
  const has = (x: string) => parts.some((p) => p.slug === x);
  return has("mung_cooked") ? "#b9a24c" : has("lentils_cooked") ? "#e7a141" : has("beef_lean_cooked") ? "#e79a4a" : "#f5cf6b";
};

const SOUP_PIECES: Partial<Record<string, [PieceName, max: number]>> = {
  potato_boiled: ["potato_boiled", 7], carrot: ["carrot", 6], tomato: ["tomato", 3], cabbage: ["cabbage", 5],
  chicken_breast_cooked: ["chicken_chunk", 5], beef_lean_cooked: ["beef_lean_cooked", 5], onion: ["onion", 2],
};

function soup(s: Sheet, o: ArtInput, rnd: () => number): string {
  const main = o.parts.filter((p) => !HIDDEN.has(p.slug));
  const has = (x: string) => main.some((p) => p.slug === x);
  let out = plateBase(true, broth(o.parts));
  for (const pad of ["mung_cooked", "lentils_cooked"]) if (has(pad)) out += dots(pad, 0, 360, 0, 68, rnd);
  const list = main.flatMap((p) => {
    const c = SOUP_PIECES[p.slug];
    return c ? Array.from({ length: Math.min(c[1], Math.max(2, Math.round(p.grams / 16))) }, () => c[0]) : [];
  });
  // ҷойҳо бо кунҷи тиллоӣ: порчаҳои гуногун аралаш мешаванд
  const order = list.map((name, i) => ({ name, k: (i * 0.618034) % 1 })).sort((a, b) => a.k - b.k);
  order.forEach(({ name }, i) => {
    const [x, y] = polar(16 + 44 * Math.sqrt((i + 0.6) / order.length), i * 137.508);
    out += s.piece(name, x, y, { turn: i % 3, scale: 0.95 });
  });
  if (has("carp_cooked")) out += at(C, C - 2, -18, fish("#e8ad62", "#c07f38"), 1.05);
  if (has("egg_boiled")) out += s.piece("egg_boiled", C - 14, C + 4, { rot: -18, scale: 1.1 }) + s.piece("egg_boiled", C + 14, C - 6, { rot: 20, scale: 1.1 });
  if (has("chakka")) out += at(C + (has("egg_boiled") ? 2 : 0), C + (has("egg_boiled") ? 32 : 0), 0, dollop(), 1.05);
  return out + herbs(s, o.parts, [[70, 62, -30], [136, 72, 20], [66, 134, 40], [132, 138, -15]]);
}

/** Овсянкаи хушк + об дар рецепт = шавлаи овсянка дар расм (на шӯрбо) */
function porridge(o: ArtInput): ArtInput {
  const g = (slug: string) => o.parts.find((p) => p.slug === slug)?.grams ?? 0;
  if (g("oats_dry") < 40 || g("water") < 100) return o;
  return { ...o, parts: [{ slug: "oats_cooked", grams: g("oats_dry") + g("water") }, ...o.parts.filter((p) => p.slug !== "oats_dry" && p.slug !== "water")] };
}

/** Шӯрбо ё шавла дар коса: гарм аст, болояш буғ мебарояд (қурутоб хунук аст) */
export function steams(o: { label?: string | null; parts?: readonly ArtPart[] }): boolean {
  const water = o.parts?.find((p) => p.slug === "water")?.grams ?? 0;
  return water >= 120 && /коса/.test(o.label ?? "") && !o.parts!.some((p) => p.slug === "qurut");
}

/** `prefix` — танҳо вақте SVG дохили саҳифа гузошта мешавад: id-ҳои ду расм якхела нашаванд */
export function dishSvg(input: ArtInput, prefix = ""): string {
  const o = porridge(input);
  const s = sheet(prefix);
  const rnd = rng(o.slug);
  const main = o.parts.filter((p) => !HIDDEN.has(p.slug));
  const has = (x: string) => main.some((p) => p.slug === x);
  const water = o.parts.find((p) => p.slug === "water")?.grams ?? 0;
  const bowl = /коса/.test(o.label ?? "");
  let body: string;
  if (water >= 150) {
    body = soup(s, o, rnd);
  } else {
    const bake = /bake/.test(o.slug) && has("egg_raw");
    const inTomato = has("egg_raw") && !bake && !/omelet/.test(o.slug);
    // коса: ғалла ё ҷурғот тамоми косаро мегирад; табақ: замина холӣ
    const base = bake ? "bake" : inTomato ? "tomato_sauce"
      : bowl ? ["oats_cooked", "buckwheat_cooked", "yogurt_plain", "chakka"].find(has) ?? null : null;
    const white = base === "yogurt_plain" || base === "chakka";
    const dairy = (x: string) => x === "chakka" || x === "yogurt_plain";
    body = plateBase(bowl, base ? PADS[base].fill : "#f4f7f3") + (base ? dots(base, 0, 360, 0, bowl ? 68 : 66, rnd) : "") + (white ? swirl(C, C, 1.1) : "");
    const list = main.filter((p) => !HERO.has(p.slug) && p.slug !== base && !["herbs", "bread_rye", "onion"].includes(p.slug)
      && !(dairy(p.slug) && (p.grams < 100 || bowl)) && !(inTomato && p.slug === "tomato"));
    const hero = main.some((p) => HERO.has(p.slug));
    const total = list.reduce((sum, p) => sum + p.grams ** 0.7, 0);
    let a = 118;
    for (const p of [...list].sort((x, y) => y.grams - x.grams)) {
      const span = (360 * p.grams ** 0.7) / total;
      if (PADS[p.slug]) body += padSector(p.slug, a, a + span, 68, rnd);
      else if (isPiece(p.slug)) {
        const small = ["carrot", "chickpeas_cooked", "beans_cooked"].includes(p.slug);
        const rings: [number, number][] = base ? [[48, small ? 15 : 21]]
          : small ? [[60, 13], [46, 13], [31, 12]] : p.slug === "cabbage" ? [[55, 20], [34, 19]] : [[56, 18], [35, 17]];
        if (!hero && !base) rings.push([17, 16]);
        const edge = small ? 3 : 6;
        body += fillSector(s, p.slug, a + edge, a + span - edge, rings, rnd, base ? 1.1 : 1);
      }
      a += span;
    }
    if (inTomato) {
      body += s.piece("egg_fried", 76, 84, { scale: 1.2 }) + s.piece("egg_fried", 124, 112, { rot: 40, scale: 1.2 });
      if (has("onion")) body += s.piece("onion", 120, 64) + s.piece("onion", 74, 134);
    }
    const sauce = main.find((p) => dairy(p.slug) && p.slug !== base && (p.grams < 100 || bowl));
    if (sauce) body += at(...polar(46, 300), 0, dollop(), sauce.grams >= 60 ? 1 : 0.85);
    body += heroes(s, o.slug, main);
    if (bake) body += s.piece("pumpkin", 82, 82) + s.piece("pumpkin", 120, 116, { rot: 30 }) + s.piece("pumpkin", 104, 76, { rot: 60 });
    body += herbs(s, o.parts, inTomato ? [[100, 98, 0], [60, 116, -30], [142, 84, 25]] : [[66, 72, -25], [138, 66, 30], [130, 140, -10]]);
  }
  if (has("bread_rye")) body += at(166, 40, 24, breadSlice(), 1.15);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${s.defs()}${body}</svg>`;
}
