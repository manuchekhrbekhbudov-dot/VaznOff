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

/** Чанд доира бо як контури умумӣ (творог, гулкарам, бодроқ) */
const cluster = (pts: [number, number, number][], fill: string, shade: string, w = 4.6) =>
  pts.map(([x, y, r]) => circle(r, fill, ink(w), x, y)).join("") + pts.map(([x, y, r]) => circle(r, fill, "", x, y)).join("")
  + pts.map(([x, y, r]) => `<path d="M${f(x + r * 0.7)} ${f(y + r * 0.2)}A${f(r * 0.75)} ${f(r * 0.75)} 0 0 1 ${f(x)} ${f(y + r * 0.72)}" fill="none" stroke="${shade}" stroke-width="1.8" stroke-linecap="round"/>`).join("");
const line = (d: string, color: string, w: number) => path(d, "none", `stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
/** Риштаҳо (карам, угро): контури сиёҳ, ранг ва дурахш */
const strands = (ds: string[], color: string, light: string) => ds.map((d) => path(d, "none", ink(6)) + line(d, color, 3.6) + line(d, light, 1.2)).join("");
const bean = (fill: string, light: string) => path("M-8 -2C-8 -8 0 -8 2 -4.5 5 -8 10 -5 8.5 1 7 7 -7 8 -8 -2Z", fill, ink(2)) + line("M-5 -4C-3.5 -6 -1.5 -6 0 -4.7", light, 1.8);
/** Бурида: пӯст, магз ва донаҳо дар давра */
const slice = (r: number, skin: string, flesh: string, rot: number, k: number, seed: string, w = 2.4) =>
  circle(r, skin, ink(w)) + circle(r - 2.4, flesh) + `<g transform="rotate(${f(rot)})">${around(k, r * 0.42, () => seed)}</g>` + shine(r - 1.8);
const PEPPERS: Record<number, [string, string]> = { 0: ["#dc372c", "#ff9c8c"], 50: ["#f2b71d", "#ffe695"], 100: ["#3f9f41", "#b4e396"] };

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
  spinach: () => path("M-1 13C-2 8 -12 6 -12 -2 -12 -10 -4 -13 0 -14 4 -13 12 -10 12 -2 12 6 2 8 1 13Z", "#2f8f46", ink(2.2)) + path("M-10 -2C-10 -8 -4 -11 -1 -12 -3 -7 -7 -3 -10 -2Z", "#63bd75") + line("M0 12V-8M0 2 -6 -3M0 -2 6 -6M0 6 7 1", "#c4e8b9", 1.5),
  mushrooms_boiled: () => path("M-13.5 0C-14 -9 -6 -13 0 -13S14 -9 13.5 0C13 4 8 4 5 3L5.5 10C5.5 13 -5.5 13 -5.5 10L-5 3C-8 4 -13 4 -13.5 0Z", "#f5e6cc", ink()) + path("M-10.5 -.5C-7 -4.5 7 -4.5 10.5 -.5 8 2 5 1.5 4.5 0H-4.5C-5 1.5 -8 2 -10.5 -.5Z", "#8a5f3e") + line("M-9.5 -5C-8 -9 -4 -11 0 -11", "#fff", 2.2),
  pear: () => path("M0 -14.5C4 -14.5 5 -10 5.5 -6.5 6.5 -2 12 0 11.5 6.5 11 12 5 14 0 14S-11 12 -11.5 6.5C-12 0 -6.5 -2 -5.5 -6.5 -5 -10 -4 -14.5 0 -14.5Z", "#aebf34", ink()) + path("M0 -11.6C2.5 -11.6 3 -8 3.6 -5.5 4.6 -.5 9 1.5 8.7 6.5 8.4 10 4 11.4 0 11.4S-8.4 10 -8.7 6.5C-9 1.5 -4.6 -.5 -3.6 -5.5 -3 -8 -2.5 -11.6 0 -11.6Z", "#fdf3cf")
    + `<ellipse cx="-1.9" cy="5.4" rx="1.2" ry="2.1" fill="#7a4a26"/><ellipse cx="1.9" cy="5.4" rx="1.2" ry="2.1" fill="#7a4a26"/>`,
  banana: (rot) => slice(10.5, "#f0c23a", "#fff0ba", rot, 3, `<ellipse rx="1.7" ry=".9" fill="#a97b35"/>`),
  walnuts: () => path("M-9.5 -2C-10 -8 -4 -11 0 -8 4 -11 10 -8 9.5 -2 11 4 6 10 0 8 -6 10 -11 4 -9.5 -2Z", "#bd8146", ink(2.2)) + line("M0 -7V7M-6.5 -4C-3 -5.5 -3 -1 -6 -.5M-5.5 5C-2 4.5 -3 1 -6 2.8M6.5 -4C3 -5.5 3 -1 6 -.5M5.5 5C2 4.5 3 1 6 2.8", "#7b4a20", 1.6) + line("M-7 -5.5C-6 -7.5 -4 -8.3 -2.5 -7.6", "#ecc495", 1.6),
  almonds: () => path("M0 -10.5C6 -6 7 3 0 10.5 -7 3 -6 -6 0 -10.5Z", "#b9702f", ink(2)) + line("M-1.6 -5C-3.4 -1 -3.4 2 -1.6 5.5M1.8 -4C3 -1 3 2 1.8 4.5", "#e8b67f", 1.3),
  raisins: () => [[-4, 1, -25], [4.5, -2, 35]].map(([x, y, r]) => at(x, y, r, `<ellipse rx="5" ry="3.6" fill="#5b2c3c" ${ink(1.8)}/>` + line("M-2.4 -.8C-.6 -1.8 1 -1.6 2.4 -.8", "#a8687c", 1.2))).join(""),
  beans_white_cooked: () => bean("#f7ecd2", "#fff"),
  beet_boiled: () => circle(11, "#8c1444", ink()) + circle(8.4, "#b3215d") + circle(5.2, "none", 'stroke="#d9608f" stroke-width="1.5"') + circle(1.9, "none", 'stroke="#d9608f" stroke-width="1.3"') + shine(9.3),
  turnip_boiled: () => path("M-12 -4C-9 -11.5 9 -11.5 12 -4 12 5 6 11 0 12 -6 11 -12 5 -12 -4Z", "#fdf8ef", ink()) + path("M-10.8 -4.6C-8 -10 8 -10 10.8 -4.6 5 -6.6 -5 -6.6 -10.8 -4.6Z", "#b86cba") + path("M9.6 3C7 8.5 2 10.6 -2.5 9.6 3 8.4 7 5.4 9.6 3Z", "#ddd2c0"),
  bell_pepper: (rot) => { const d = "M0 -9.5C6 -11.5 11 -6.5 8.6 -1.4 11.5 4 6.5 9.8 1.2 7.6 -4.5 11.5 -11 6.5 -8.6 .8 -11.5 -5 -6 -11 0 -9.5Z", [a, b] = PEPPERS[rot] ?? PEPPERS[0]; return path(d, "none", ink(8.6)) + line(d, a, 4.6) + line("M-8.4 -4.5C-8.6 -8 -4 -10.4 0 -9.4", b, 1.8); },
  peas_green: () => [[-5, 3.6], [5.2, 4.2], [0, -5]].map(([x, y]) => circle(5.2, "#5fb848", ink(1.8), x, y) + circle(1.4, "#d9f3c8", "", x - 1.6, y - 1.8)).join(""),
  beans_green: () => [[-4, -14], [4.5, 12]].map(([y, r]) => at(0, y, r, path("M-15 1C-9 -3.4 9 -4 15 -1 10 4.4 -9 5 -15 1Z", "#4f9e3f", ink(2)) + line("M-10 .2C-5 -1.8 6 -2.2 11 -.9", "#bce597", 1.6))).join(""),
  radish: (rot) => slice(8.6, "#d52f5c", "#fff7f9", rot, 6, `<path d="M-1.3 0H1.3" stroke="#f0bccb" stroke-width="1"/>`, 2.2),
  eggplant_boiled: (rot) => slice(12, "#4d2766", "#efe2bd", rot, 6, `<ellipse rx="1.8" ry=".9" fill="#b08a4e"/>`),
  zucchini_boiled: (rot) => slice(12, "#7fb84e", "#f4f5cc", rot, 5, `<ellipse rx="2.6" ry="1.3" fill="#d3da95"/>`),
  cauliflower_boiled: () => path("M-4.5 3 -3 13.5H3.6L5 3Z", "#cbe09a", ink(2.2)) + cluster([[-8, -1, 5.6], [0, -7.5, 6.6], [8, -1, 5.6], [0, 1.4, 6]], "#fdf7e3", "#d9cca2", 4),
  tuna_canned_salted: () => path("M-12 -3C-10 -10 3 -11 9 -8 14 -4 12 6 6 9 -1 12 -13 8 -12 -3Z", "#dca78c", ink()) + path("M10.6 2C9 7 4 9.6 -2 9.4 3 7 7 5 10.6 2Z", "#b77e63") + line("M-8 -3C-4 -7 2 -8 6 -6.5M-8 2C-3 -2 4 -3 8 -1.6M-5 6C-1 3 3 2.4 6 3", "#f8ddcf", 1.6),
  lettuce: () => path("M0 14.5C-4 13 -6 9.5 -10.5 9 -15 5 -11 1 -13.5 -3 -12.5 -8.5 -8 -8 -6 -12 -2 -15.5 2 -15 5 -12 9.5 -11.5 12.5 -8 12 -3 15 1 12.5 5.5 10 8.5 6 9.5 4.5 13 0 14.5Z", "#8fce52", ink(2.2)) + line("M0 12C-1 4 0 -4 1 -10M-.4 4 -7 -1M0 0 7 -5", "#ecf8cf", 1.8),
  feta: () => path("M-8 -4.5 1.5 -9 9 -5 9 4 -.5 9 -8 4.5Z", "#fff", ink(2.2)) + path("M-7 -3 -.8 .2 -.8 7.6 -7 4Z", "#e9eeea") + path("M.6 .3 8 -3.6 8 3.6 .6 7.4Z", "#cdd7d0"),
  mandarin: () => path("M-13 -3C-9 9.5 9 9.5 13 -3 8 -7.5 -8 -7.5 -13 -3Z", "#ff971c", ink()) + line("M-9.5 -3C-5 -5.4 5 -5.4 9.5 -3", "#ffe6bd", 2) + line("M0 -2.5V5M-5 -2 -4 3.8M5 -2 4 3.8", "#ffc478", 1.3),
  popcorn: () => cluster([[-5.5, -3, 5.8], [4, -5.5, 5.6], [6.5, 3, 5.2], [-2.5, 5, 5.8]], "#fffcee", "#e6d9a8", 3.8) + circle(2.3, "#f0b93a", "", 1, -.4),
  onion_green: () => [[-4.5, 2.5], [4.5, -2.5]].map(([x, y]) => circle(3.6, "none", ink(4.6), x, y) + circle(3.6, "none", 'stroke="#8ed069" stroke-width="2.2"', x, y)).join(""),
  cabbage_sauer: () => strands(["M-15 4C-8 -9 5 9 15 -4", "M-12 -7C-4 6 5 -9 13 7", "M-10 11C-3 1 6 13 12 1"], "#ecdc92", "#fffbe0"),
  noodles_cooked: () => strands(["M-20 -7C-13 -15 -7 0 0 -7S13 -15 20 -7", "M-20 1C-13 -7 -7 8 0 1S13 -7 20 1", "M-19 9C-12 1 -6 16 1 9S13 1 19 9"], "#f8e2a4", "#fffbe8"),
  pasta_cooked: () => path("M-13 -4.5 10 -4.5 14 5 -9 5Z", "#f4cd6a", ink()) + line("M-7.5 -1.4H9.4M-6 2H11", "#d8a43a", 1.4) + line("M-9 -2.4H-3", "#fff3cf", 1.6) + path("M-13 -4.5C-10.4 -4 -8.6 1 -9 5 -11.6 4.4 -13.6 -.6 -13 -4.5Z", "#b98327", ink(1.8)),
  beef_liver_cooked: () => path("M-15 -3C-14 -10.5 1 -12 10 -9 16 -6 15 4 9 8 1 11.5 -14 9 -15 -3Z", "#74392f", ink()) + path("M13.4 0C11 7 1 10 -8 7.6 0 7 8 4 13.4 0Z", "#50231d") + line("M-10.5 -4C-7 -8 0 -9 5 -8", "#b8796c", 2.4),
  egg_fried: () => path("M-19 2C-22 -11 -7 -18 3 -15 15 -16 21 -4 17 5 15 14 3 18 -6 14 -14 14 -19 9 -19 2Z", "#fff", ink()) + path("M16 6C13 13 2 16.5 -6 13 -11 13 -15 10.5 -17 7 -8 12 8 12 16 6Z", "#dfe6ea") + circle(7.5, "#ffb224", ink(1.6)) + circle(1.9, "#fff3c4", "", -2.5, -2.5),
} satisfies Record<string, Piece>;

/** «Герой»-и табақ: порчаи калони сафеда, дар мобайн */
const chickenBreast = () => [-22, -11, 0, 11, 22].map((x, i) => at(x, Math.abs(i - 2) * 1.5, (i - 2) * 5,
  `<rect x="-7" y="-17" width="14" height="34" rx="6.5" fill="#f8dfb4" ${ink()}/><path d="M-5.8 -11C-5 -16.5 5 -16.5 5.8 -11 2 -13 -2 -13 -5.8 -11Z" fill="#c98a4b"/><path d="M-4 -1.5 4 -4M-4 5.5 4 3" stroke="#d9a868" stroke-width="1.8" stroke-linecap="round"/>`)).join("");
const fish = (body: string, dark: string) => path("M-38 1C-26 -17 8 -18 24 -4L39 -14 36 1 39 16 24 5C8 19 -26 18 -38 1Z", body, ink(2.6))
  + path("M23 5C8 17 -22 16 -34 4 -18 11 8 10 24 2Z", dark) + circle(2.3, INK, "", -27, -2.5) + circle(.8, "#fff", "", -27.7, -3.3)
  + path("M-18 -10C-14 -3 -14 5 -18 11M-6 -8C-3 -3 -3 4 -6 9M6 -7C9 -3 9 3 6 7", "none", `stroke="${dark}" stroke-width="2.2" stroke-linecap="round"`)
  + path("M-28 -8C-18 -14 -4 -14.5 6 -11.5", "none", 'stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"');
/** Ранг ва нишонаи ҳар моҳӣ */
const FISH: Record<string, () => string> = {
  carp_cooked: () => fish("#e8ad62", "#c07f38"),
  pollock_cooked: () => fish("#e6ebee", "#b4c2cb"),
  hake_cooked: () => fish("#d5d6cd", "#9ea597"),
  trout_cooked: () => fish("#c3c6a8", "#8f9a78") + line("M-20 1C-8 4 8 3 22 0", "#ea8f8a", 4.4) + [[-12, -7], [-3, -9], [6, -7], [13, -4], [-8, -3], [2, -4]].map(([x, y]) => circle(1.4, "#4a4f3c", "", x, y)).join(""),
  catfish_cooked: () => fish("#9a9a7e", "#6d6e54") + line("M-36 -3C-44 -9 -49 -8 -52 -3M-36 4C-43 9 -48 10 -51 7", INK, 2),
};
const omelet = () => path("M-42 10C-42 -20 -18 -30 0 -30S42 -20 42 10C24 20 -24 20 -42 10Z", "#ffd257", ink(2.6)) + path("M40 9C24 18 -24 18 -40 9 -22 12 22 12 40 9Z", "#e6a52f")
  + path("M-31 -8C-26 -19 -14 -24 -4 -25", "none", 'stroke="#fff4c4" stroke-width="3" stroke-linecap="round"')
  + [[-20, -6], [4, -15], [20, -4], [-4, 1], [28, 6], [-30, 4]].map(([x, y], i) => at(x, y, i * 50, `<ellipse rx="3.2" ry="1.5" fill="${i % 2 ? "#2fa24a" : "#ee9f2c"}"/>`)).join("");
const tvorog = () => cluster([[-15, 3, 8], [-5, -8, 8.5], [8, -8, 8], [17, 2, 8], [7, 9, 8.5], [-6, 10, 8], [1, 1, 9]], "#fffdf4", "#e3dcc2");
const dollop = () => path("M-16 2C-17 -10 -5 -16 5 -14 16 -13 20 0 14 9 8 17 -7 16 -12 11 -15 9 -16 6 -16 2Z", "#fff", ink()) + path("M-8 3C-8 -6 6 -8 8 0 9 6 0 8 -1 3", "none", 'stroke="#ccd8cc" stroke-width="2.4" stroke-linecap="round"');
const breadSlice = () => path("M-19 -9C-19 -16 19 -16 19 -9L17 12C6 16 -6 16 -17 12Z", "#7d4b2a", ink(2.6)) + path("M-14.5 -7C-14 -11.5 14 -11.5 14.5 -7L13 8.5C5 11.5 -5 11.5 -13 8.5Z", "#b98153")
  + [[-7, -3], [3, -5], [8, 2], [-2, 4], [-9, 4]].map(([x, y]) => circle(1.3, "#7d4b2a", "", x, y)).join("");
/** Кулчаи сирник, қаиқчаи кабачок, қаламфури пур, бурида бо творог, себи танӯрӣ, коса барои хамира */
const syrnik = () => circle(16, "#f6c869", ink(2.6)) + path("M-12.4 -4C-10 -12 8 -14 12 -5 14 4 4 11 -5 10 -11 8 -13.6 2 -12.4 -4Z", "#dd9434") + line("M-8.5 -5C-6 -9.4 0 -10.8 4 -9.6", "#ffe3a6", 2.6) + line("M-4 3 4 0M-1 7 6 4", "#b86f1c", 1.8);
const boat = () => path("M-34 0C-32 -13 -14 -14 0 -14S32 -13 34 0C32 13 14 14 0 14S-32 13 -34 0Z", "#6fa945", ink(2.6)) + path("M-29 0C-27 -9 -12 -10 0 -10S27 -9 29 0C27 9 12 10 0 10S-27 9 -29 0Z", "#f1f3c6") + path("M-25 0C-23 -7 -10 -8 0 -8S23 -7 25 0C23 7 10 8 0 8S-23 7 -25 0Z", "#d99c66", ink(1.6))
  + line("M-19 -2 -16 -4M-11 3 -8 1M-3 -4 0 -5M10 4 13 2M18 -1 20 -3M4 5 7 5", "#fffdf2", 2.4) + [-14, 1, 16].map((x) => circle(5, "#e23b2e", ink(1.6), x, 0) + circle(2.6, "#f98a72", "", x - .4, -.4)).join("");
const stuffed = () => path("M-15 -5C-22 4 -19 20 -9 21 -5 24 5 24 9 21 19 20 22 4 15 -5Z", "#dc372c", ink(2.6)) + path("M17 6C18 15 13 19 8 19 4 21.5 -2 21.5 -5 19.6 6 19 13 14 17 6Z", "#a8231b") + line("M-14 3C-15 9 -14 13 -11 16M-3 6C-4 12 -3 16 -2 18", "#ff9c8c", 2.4)
  + `<ellipse cy="-6" rx="16" ry="8.4" fill="#f0604f" ${ink(2.4)}/><ellipse cy="-6.6" rx="12" ry="5.6" fill="#a4623f"/>` + line("M-7 -8 -4 -9M1 -10 4 -9M6 -5 9 -6M-3 -5 0 -4M-9 -5 -7 -4", "#fffdf2", 2.4);
const toast = () => path("M-23 -11C-23 -20 23 -20 23 -11L21 15C8 19 -8 19 -21 15Z", "#7d4b2a", ink(2.6)) + path("M-18 -9.5C-17 -15 17 -15 18 -9.5L16.5 11C7 14.5 -7 14.5 -16.5 11Z", "#fffdf4") + line("M-12 8C-6 10 2 9 5 7M8 -9C11 -8 13 -5 13 -3", "#e3dcc2", 2.2)
  + [[-7, -3], [8, 2]].map(([x, y]) => at(x, y, 0, PIECES.tomato(x * 9), 0.7)).join("") + [[1, -9, 20], [-1, 7, -30], [14, -7, 60]].map(([x, y, r]) => at(x, y, r, `<ellipse rx="3.4" ry="1.6" fill="#2fa24a"/>`)).join("");
const bakedApple = () => path("M-24 -2C-26 -18 -10 -25 0 -20 10 -25 26 -18 24 -2 23 15 10 23 0 21 -10 23 -23 15 -24 -2Z", "#e2702f", ink(2.6)) + path("M22.6 2C20 14 9 20.6 0 19 -6 20 -13 17.4 -17 12 -4 17 13 13 22.6 2Z", "#b04a1a") + line("M-19 -6C-18 -13 -12 -17 -7 -17", "#ffd3a8", 2.8) + line("M-14 13C-11 16 -7 17.4 -3 17.6M10 15.4 14 12.6", "#7d3110", 1.6)
  + at(0, -3, 0, tvorog(), 0.66) + path("M13 -19C15 -27 24 -28 28 -25 26 -18 19 -15 13 -19Z", "#2fa24a", ink(1.8));
const dip = () => circle(31, "#fff", ink(2.8)) + circle(25.5, "#e9ce93", ink(2)) + line("M-14 3C-15 -10 4 -15 11 -5 15 5 2 12 -4 5 -7 -1 1 -5 4 -1", "#c69f57", 3) + line("M-17 -8C-14 -15 -7 -18 0 -18", "#fff3d2", 2.6) + [[8, 12], [-10, 13], [15, 6]].map(([x, y]) => circle(2.1, "#e7a51f", "", x, y)).join("");
const stick = (fill: string, light: string) => path("M-17 -4.6 16 -3.6C18 -1 18 2 16 4L-17 4.6C-18.6 2 -18.6 -2 -17 -4.6Z", fill, ink(2.2)) + line("M-12 -1.4H10", light, 2);
const leaf = () => [[0, -5, 0], [-5.5, 1, -60], [5.5, 1, 60]].map(([x, y, r]) => at(x, y, r, `<ellipse rx="3" ry="4.8" fill="#2fa24a" ${ink(1.5)}/>`)).join("");

// ---------------------------------------------------------------- замина: ғалла ва лӯбиёгӣ
const PADS: Record<string, { fill: string; dots: [string, string]; size: [number, number]; n: number }> = {
  buckwheat_cooked: { fill: "#8b5a35", dots: ["#c08c5b", "#5c381d"], size: [2.6, 1.9], n: 1 },
  lentils_cooked: { fill: "#dd9440", dots: ["#f6c07a", "#ab6420"], size: [2.8, 2], n: 1 },
  mung_cooked: { fill: "#7c983e", dots: ["#b3cc6c", "#526b28"], size: [2.7, 2], n: 1 },
  oats_cooked: { fill: "#f3e4c4", dots: ["#fffaf0", "#d6bd8b"], size: [3.6, 1.9], n: 0.7 },
  yogurt_plain: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  chakka: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  millet_cooked: { fill: "#f0c846", dots: ["#ffe88f", "#c99a22"], size: [2.3, 2], n: 1 },
  rice_cooked: { fill: "#ece9dc", dots: ["#ffffff", "#c9c4b0"], size: [3.8, 1.6], n: 1 },
  bulgur_cooked: { fill: "#d6a55b", dots: ["#f3d49b", "#a27432"], size: [2.7, 1.9], n: 1 },
  barley_cooked: { fill: "#e6d9b6", dots: ["#fdf8e8", "#bda87a"], size: [3.4, 2.3], n: 0.9 },
  peas_split_cooked: { fill: "#dcc245", dots: ["#f5e483", "#ac931e"], size: [2.9, 2.3], n: 1 },
  yogurt_light: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  kefir: { fill: "#ffffff", dots: ["#eef3ee", "#e2eae2"], size: [6, 1.6], n: 0.15 },
  milk_low: { fill: "#fdfefb", dots: ["#ffffff", "#ffffff"], size: [6, 1.6], n: 0 },
  flakes: { fill: "#ffffff", dots: ["#ecd3a0", "#c9a060"], size: [3.4, 1.9], n: 0.28 },
  bake: { fill: "#fbd98a", dots: ["#fff1c2", "#e09a35"], size: [4, 2.4], n: 0.45 },
  tomato_sauce: { fill: "#e4552f", dots: ["#f58a63", "#b83a1c"], size: [4.2, 2.6], n: 0.45 },
};
/** Чизҳои сафеди моеъ: замина ё қошуқи болои хӯрок */
const DAIRY = new Set(["yogurt_plain", "chakka", "yogurt_light", "chakka_light", "kefir"]);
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
  const white = DAIRY.has(pad);
  if (a1 - a0 > 355) return circle(r, p.fill, ink(2.6), C, C) + dots(pad, 0, 360, 0, r - 5, rnd) + (white ? swirl(C, C, 1.3) : "");
  const e = 7;
  const [x0, y0] = polar(r - e, a0 + 7), [x1, y1] = polar(r - e, a1 - 7), [cx, cy] = polar(9, (a0 + a1) / 2);
  const d = `M${f(cx)} ${f(cy)}L${f(x0)} ${f(y0)}A${r - e} ${r - e} 0 ${a1 - a0 - 14 > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}Z`;
  return path(d, INK, `stroke="${INK}" stroke-width="${e * 2 + 4.8}" stroke-linejoin="round"`) + path(d, p.fill, `stroke="${p.fill}" stroke-width="${e * 2}" stroke-linejoin="round"`)
    + (white ? swirl(...polar(42, (a0 + a1) / 2), 0.72) : dots(pad, a0 + 5, a1 - 5, 12, r - 4, rnd));
}

// ---------------------------------------------------------------- ҷойгиркунӣ
const HERO = new Set(["chicken_breast_cooked", "beef_lean_cooked", "beef_liver_cooked", "tuna_canned_salted", ...Object.keys(FISH), "egg_boiled", "egg_raw", "tvorog"]);
const HIDDEN = new Set(["water", "salt", "vegetable_oil", "oats_dry", "tomato_paste", "lemon_juice", "garlic"]);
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
    shape: (key: string, body: () => string, x: number, y: number, rot = 0, scale = 1) => put(add(key, body), x, y, rot, scale),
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
  for (const [name, draw] of Object.entries(FISH)) if (has(name)) out += at(C + 2, C - 4, -18, draw(), 1.12);
  if (has("beef_liver_cooked")) out += group("beef_liver_cooked", [[-17, -8, -12], [13, -14, 10], [-6, 8, 6], [18, 6, -16]], 1.05);
  if (has("tuna_canned_salted")) out += group("tuna_canned_salted", [[-15, -8, 10], [8, -14, -14], [-5, 9, 24], [17, 5, -30]], 1.05);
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
  return has("beet_boiled") ? "#b52a4e" : has("chakka_light") ? "#fbfdf8" : has("peas_split_cooked") ? "#e3cb58" : has("mung_cooked") ? "#b9a24c" : has("lentils_cooked") ? "#e7a141" : has("beef_lean_cooked") ? "#e79a4a" : "#f5cf6b";
};

const SOUP_PIECES: Partial<Record<string, [PieceName, max: number]>> = {
  potato_boiled: ["potato_boiled", 7], carrot: ["carrot", 6], tomato: ["tomato", 3], cabbage: ["cabbage", 5],
  chicken_breast_cooked: ["chicken_chunk", 5], beef_lean_cooked: ["beef_lean_cooked", 5], onion: ["onion", 2],
  beet_boiled: ["beet_boiled", 6], turnip_boiled: ["turnip_boiled", 5], chickpeas_cooked: ["chickpeas_cooked", 9], beans_cooked: ["beans_cooked", 8],
  pumpkin: ["pumpkin", 4], bell_pepper: ["bell_pepper", 3], cucumber: ["cucumber", 7], radish: ["radish", 5], onion_green: ["onion_green", 3],
};

function soup(s: Sheet, o: ArtInput, rnd: () => number): string {
  const main = o.parts.filter((p) => !HIDDEN.has(p.slug));
  const has = (x: string) => main.some((p) => p.slug === x);
  let out = plateBase(true, broth(o.parts));
  if (has("chakka_light")) out += swirl(C, C, 1.3);
  for (const pad of ["mung_cooked", "lentils_cooked", "rice_cooked", "peas_split_cooked"]) if (has(pad)) out += dots(pad, 0, 360, 0, 68, rnd);
  if (has("noodles_cooked")) for (let i = 0; i < 9; i++) { const [x, y] = polar(12 + 37 * Math.sqrt((i + 0.4) / 9), i * 137.508 + 40); out += s.piece("noodles_cooked", x, y, { rot: i * 47, scale: 1.05 }); }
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
  if (has("carp_cooked")) out += at(C, C - 2, -18, FISH.carp_cooked(), 1.05);
  if (has("egg_boiled")) out += s.piece("egg_boiled", C - 14, C + 4, { rot: -18, scale: 1.1 }) + s.piece("egg_boiled", C + 14, C - 6, { rot: 20, scale: 1.1 });
  if (has("chakka")) out += at(C + (has("egg_boiled") ? 2 : 0), C + (has("egg_boiled") ? 32 : 0), 0, dollop(), 1.05);
  return out + herbs(s, o.parts, [[70, 62, -30], [136, 72, 20], [66, 134, 40], [132, 138, -15]]);
}

/** Овсянкаи хушк + об ё шир дар рецепт = шавлаи овсянка дар расм (на шӯрбо) */
function porridge(o: ArtInput): ArtInput {
  const g = (slug: string) => o.parts.find((p) => p.slug === slug)?.grams ?? 0;
  const wet = g("water") + g("milk_low");
  if (g("oats_dry") < 40 || wet < 100) return o;
  return { ...o, parts: [{ slug: "oats_cooked", grams: g("oats_dry") + wet }, ...o.parts.filter((p) => !["oats_dry", "water", "milk_low"].includes(p.slug))] };
}

/** Таомҳое, ки шакли худро доранд: `inside` — қисмҳое, ки дохили шакл мебошанд ва алоҳида кашида намешаванд */
/** `arc` — [аз кадом кунҷ, чанд дараҷа]: боқимондаи хӯрок танҳо дар ҳамин қисми табақ меистад */
const SHAPES: { test: RegExp; inside: string[]; base?: string; arc?: [number, number]; draw: (s: Sheet) => string }[] = [
  { test: /syrniki/, inside: ["tvorog", "egg_raw"], arc: [10, 160], draw: (s) => [[-36, -10], [-14, -36], [22, -36], [40, -8], [2, 0]].map(([x, y]) => s.shape("syrnik", syrnik, C + x, C + y, 0, 1.2)).join("") },
  { test: /stuffed_peppers/, inside: ["bell_pepper", "rice_cooked", "beef_lean_cooked"], base: "tomato_sauce", draw: (s) => [[-21, -14, -10], [22, -12, 8], [0, 16, 0]].map(([x, y, r]) => s.shape("stuffed", stuffed, C + x, C + y, r, 1.05)).join("") },
  { test: /zucchini_mince/, inside: ["zucchini_boiled", "rice_cooked", "chicken_breast_cooked"], draw: (s) => [[-2, -25], [2, 3], [-1, 31]].map(([x, y]) => s.shape("boat", boat, C + x, C + y, -12, 1.12)).join("") },
  { test: /kebab/, inside: ["chicken_breast_cooked", "bell_pepper", "eggplant_boiled", "tomato"], arc: [22, 136], draw: (s) => [[-37, 0], [-4, 1]].map(([y, k]) => at(C, C + y, -14, line("M-62 0H62", INK, 6) + line("M-61 0H61", "#d8b98a", 2.8)
    + (["chicken_chunk", "bell_pepper", "chicken_chunk", "eggplant_boiled", "chicken_chunk", "tomato", "chicken_chunk"] as const).map((n, i) => s.piece(n, -45 + i * 15, 0, { turn: (i + k) % 3, scale: n === "chicken_chunk" ? 1.1 : 1.05 })).join(""))).join("") },
  { test: /bread_tvorog/, inside: ["tvorog", "bread_rye", "herbs"], arc: [16, 148], draw: (s) => [[-30, -28, -12], [27, -30, 10], [-2, 9, -2]].map(([x, y, r]) => s.shape("toast", toast, C + x, C + y, r, 1.25)).join("") },
  { test: /_dip$/, inside: ["chickpeas_cooked", "carrot", "cucumber"], draw: (s) => Array.from({ length: 16 }, (_, i) => { const [x, y] = polar(52, i * 22.5 + 6); return i % 2 ? s.shape("stick-g", () => stick("#3f9a49", "#c9efb0"), x, y, i * 22.5 + 6) : s.shape("stick-o", () => stick("#ee7a1a", "#ffc48c"), x, y, i * 22.5 + 6); }).join("") + at(C, C, 0, dip()) },
  { test: /apple_tvorog_bake/, inside: ["apple", "tvorog", "raisins"], draw: (s) => [[-29, 4], [29, 12]].map(([x, y]) => s.shape("baked", bakedApple, C + x, C + y, 0, 1.3)).join("") + [[-37, -5, 0], [-21, -1, 60], [-29, 8, 130], [21, 4, 20], [36, 6, 80], [29, 15, 150], [-6, 52, 40], [-22, -44, 110]].map(([x, y, r]) => s.piece("raisins", C + x, C + y, { rot: r, scale: 0.9 })).join("") },
];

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
  const shape = SHAPES.find((x) => x.test.test(o.slug));
  const main = o.parts.filter((p) => !HIDDEN.has(p.slug) && !shape?.inside.includes(p.slug));
  const has = (x: string) => main.some((p) => p.slug === x);
  const grams = (x: string) => o.parts.find((p) => p.slug === x)?.grams ?? 0;
  const water = grams("water");
  const bowl = /коса/.test(o.label ?? "");
  let body: string;
  if (water >= 150) {
    body = soup(s, o, rnd);
  } else {
    const bake = /bake/.test(o.slug) && has("egg_raw");
    const inTomato = has("egg_raw") && !bake && !/omelet/.test(o.slug);
    // коса: ғалла ё ҷурғот тамоми косаро мегирад; табақ: замина холӣ
    const base = shape?.base ?? (bake ? "bake" : inTomato ? "tomato_sauce"
      : bowl && !has("popcorn") ? ["oats_cooked", "buckwheat_cooked", "millet_cooked", "barley_cooked", "rice_cooked", "yogurt_plain", "chakka", "yogurt_light", "kefir"].find(has) ?? null : null);
    const white = !!base && DAIRY.has(base);
    body = plateBase(bowl, base ? PADS[base].fill : "#f4f7f3") + (base ? dots(base, 0, 360, 0, bowl ? 68 : 66, rnd) : "") + (white ? swirl(C, C, 1.1) : "");
    // ғалла бо шир: шир дар канори коса; овсянкаи хушк болои ҷурғот пошида мешавад
    if (base && grams("milk_low") >= 100) body += circle(66, "none", `stroke="${PADS.milk_low.fill}" stroke-width="13"`, C, C) + circle(59, "none", 'stroke="#d9dfd6" stroke-width="1.6"', C, C);
    if ((base === "yogurt_light" || base === "kefir") && grams("oats_dry")) body += dots("flakes", 0, 360, 0, 66, rnd);
    const list = main.filter((p) => !HERO.has(p.slug) && p.slug !== base && !["herbs", "bread_rye", "onion", "milk_low"].includes(p.slug)
      && !(DAIRY.has(p.slug) && (p.grams < 100 || bowl)) && !(inTomato && p.slug === "tomato"));
    const hero = !!shape || main.some((p) => HERO.has(p.slug));
    // бодроқ сабук аст, вале ҷои бисёр мегирад
    const weight = (p: ArtPart) => (p.slug === "popcorn" ? p.grams * 14 : p.grams) ** 0.7;
    const total = list.reduce((sum, p) => sum + weight(p), 0);
    let [a] = shape?.arc ?? [118];
    for (const p of [...list].sort((x, y) => weight(y) - weight(x))) {
      const span = ((shape?.arc?.[1] ?? 360) * weight(p)) / total;
      if (PADS[p.slug]) body += padSector(p.slug, a, a + span, 68, rnd);
      else if (isPiece(p.slug)) {
        const small = ["carrot", "chickpeas_cooked", "beans_cooked", "beans_white_cooked", "radish", "onion_green", "walnuts", "almonds", "feta"].includes(p.slug);
        const rings: [number, number][] = base ? [[48, small ? 15 : 21]]
          : small ? [[60, 13], [46, 13], [31, 12]] : ["cabbage", "cabbage_sauer", "beans_green", "pasta_cooked"].includes(p.slug) ? [[55, 20], [34, 19]] : [[56, 18], [35, 17]];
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
    const sauce = main.find((p) => DAIRY.has(p.slug) && p.slug !== base && (p.grams < 100 || bowl));
    if (sauce) body += at(...polar(46, 300), 0, dollop(), sauce.grams >= 60 ? 1 : 0.85);
    body += heroes(s, o.slug, main) + (shape?.draw(s) ?? "");
    if (bake && has("pumpkin")) body += s.piece("pumpkin", 82, 82) + s.piece("pumpkin", 120, 116, { rot: 30 }) + s.piece("pumpkin", 104, 76, { rot: 60 });
    body += herbs(s, o.parts, inTomato ? [[100, 98, 0], [60, 116, -30], [142, 84, 25]] : [[66, 72, -25], [138, 66, 30], [130, 140, -10]]);
  }
  if (has("bread_rye")) body += at(166, 40, 24, breadSlice(), 1.15);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${s.defs()}${body}</svg>`;
}
