/**
 * Ашёи иловагӣ барои расмҳои машқ: курсӣ, тӯб, сачоқ, штанга, об, девор ва ғайра.
 * Ҳамаашро худи барнома мекашад. Рангҳо ҳамон --fc-* (globals.css), мисли model.ts.
 */
import type { JointName, Pose } from "./model";

type P = [number, number];

export type Gear =
  /** Курсӣ зери кос (дар намои рӯ ба рӯ — аз пеш). arms: бо дастак */
  | { t: "chair"; arms?: boolean }
  /** Курсӣ дар паҳлӯ ё пеш: даст такягоҳашро медорад */
  | { t: "chairHold"; at?: JointName; flip?: boolean }
  /** Сутуни дастгоҳ, ки даст аз он мегирад */
  | { t: "post"; at: JointName }
  /** Тӯби калони варзишӣ: марказ = буғум + (dx, dy) */
  | { t: "fitball"; at: JointName; dx: number; dy: number; r?: number }
  /** Сачоқ байни ду буғум */
  | { t: "strap"; from: JointName; to: JointName }
  /** Тӯб: ё дар назди буғум, ё бо роҳи худ — [аз кос ба пеш, баландӣ аз замин] барои ҳар кадр */
  | { t: "ball"; look: BallLook; r: number; at?: JointName; dx?: number; dy?: number; pts?: P[]; pulse?: boolean }
  /** Штанга дар намои рӯ ба рӯ */
  | { t: "barbell" }
  /** Асоҳои роҳгардӣ */
  | { t: "poles" }
  | { t: "water"; y: number }
  | { t: "rower" }
  /** Болиштаки дастгоҳ дар назди соқ: off > 0 — аз пеш, < 0 — аз қафо */
  | { t: "lever"; at: JointName; pivot: JointName; off: number }
  /** Чорчӯбаи дар (намои рӯ ба рӯ) */
  | { t: "posts" }
  /** Резинкаи доирашакл: дар зону ё дар банди по */
  | { t: "loop"; at: "k" | "a" }
  /** Резинка аз паси пушт ба ҳарду даст (намои рӯ ба рӯ) */
  | { t: "bandBehind" }
  /** Такягоҳи мулоим қад-қади узв a→b */
  | { t: "pad"; a: JointName; b: JointName; off: number; ext?: number }
  | { t: "bag"; key: number }
  | { t: "pack" }
  /** Хати рӯи замин */
  | { t: "line" }
  | { t: "cones"; dx: number }
  | { t: "pillow"; at: JointName; dx: number; dy: number }
  | { t: "towel"; at: JointName }
  /** Самти фишор (вақте ҳаракат қариб намоён нест) */
  | { t: "arrow"; at: JointName; dx: number; dy: number; a: number }
  /** Гардиш: камон аз кунҷи from то to */
  | { t: "turn"; at: JointName; dx: number; dy: number; r: number; from: number; to: number; both?: boolean }
  /** Мушаке, ки кор мекунад (вақте худи ҳаракат намоён нест) */
  | { t: "glow"; at: JointName; dx: number; dy: number; r: number }
  /** Сониясанҷ дар паҳлӯи сар (тез ва ором бо навбат) */
  | { t: "watch"; dx: number; dy: number }
  /** Роҳи «8» дар рӯи замин */
  | { t: "eight" }
  /** Гилеми варзишӣ (намо аз боло) */
  | { t: "mat" }
  | { t: "racket"; look: "table" | "badminton" }
  | { t: "table"; dx: number }
  /** Гантел дар болои кос */
  | { t: "weight"; at: JointName; dx: number; dy: number }
  /** Дастаки дастгоҳ: меҳвар нисбат ба китф */
  | { t: "arm"; to: P; both?: boolean }
  | { t: "kneePads" }
  /** Болиштаки дастгоҳи турник: зери зону, бо бадан мехезад */
  | { t: "kneeLift" }
  | { t: "roman" };

type BallLook = "tennis" | "foot" | "volley" | "basket" | "shuttle";

type Api = {
  front: boolean; animate: boolean; G: number;
  k0: Pose; keys: Pose[];
  C: { eq: string; acc: string; bg: string; iron: string; shadow: string };
  fmt: (v: number) => string;
  sk: (color: string, w: number) => string;
  fl: (color: string) => string;
  link: (a: (p: Pose) => P, b: (p: Pose) => P, color: string, w: number) => string;
  move: (get: (p: Pose) => P, content: string) => string;
  track: (pts: P[], content: string) => string;
};

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): P => [Math.sin(rad(a)), Math.cos(rad(a))];
/** Нуқта дар паҳлӯи буғуми b, амудӣ ба узви a→b (off > 0 — ба пеш) */
const beside = (a: P, b: P, off: number): P => {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return [b[0] + (dy / d) * off, b[1] - (dx / d) * off];
};

const BALL: Record<BallLook, (r: number, A: Api) => string> = {
  tennis: (r) => `<circle r="${r}" style="fill:#bef264;stroke:#4d7c0f;stroke-width:1"/>`,
  foot: (r) => `<circle r="${r}" style="fill:#ffffff;stroke:#111827;stroke-width:1.4"/><path d="M 0 ${-r * 0.42} L ${r * 0.4} ${-r * 0.12} L ${r * 0.25} ${r * 0.36} L ${-r * 0.25} ${r * 0.36} L ${-r * 0.4} ${-r * 0.12} Z M 0 ${-r * 0.42} V ${-r} M ${r * 0.4} ${-r * 0.12} L ${r * 0.94} ${-r * 0.32} M ${r * 0.25} ${r * 0.36} L ${r * 0.58} ${r * 0.8} M ${-r * 0.25} ${r * 0.36} L ${-r * 0.58} ${r * 0.8} M ${-r * 0.4} ${-r * 0.12} L ${-r * 0.94} ${-r * 0.32}" style="fill:#111827;stroke:#111827;stroke-width:1"/>`,
  volley: (r) => `<circle r="${r}" style="fill:#ffffff;stroke:#111827;stroke-width:1.4"/><path d="M ${-r} 0 Q 0 ${-r * 0.5} ${r} 0 M ${-r * 0.5} ${-r * 0.86} Q ${r * 0.1} 0 ${-r * 0.5} ${r * 0.86} M ${r * 0.5} ${-r * 0.86} Q ${r * 0.9} 0 ${r * 0.3} ${r * 0.95}" style="fill:none;stroke:#111827;stroke-width:1"/>`,
  basket: (r) => `<circle r="${r}" style="fill:#f59e0b;stroke:#111827;stroke-width:1.4"/><path d="M ${-r} 0 H ${r} M 0 ${-r} V ${r} M ${-r * 0.7} ${-r * 0.7} Q 0 0 ${-r * 0.7} ${r * 0.7} M ${r * 0.7} ${-r * 0.7} Q 0 0 ${r * 0.7} ${r * 0.7}" style="fill:none;stroke:#111827;stroke-width:1.1"/>`,
  shuttle: (r) => `<path d="M ${-r} ${-r * 0.8} L ${r * 0.2} ${-r * 0.35} L ${r * 0.2} ${r * 0.35} L ${-r} ${r * 0.8} Z" style="fill:#ffffff;stroke:#111827;stroke-width:0.9"/><circle cx="${r * 0.45}" r="${r * 0.42}" style="fill:#ffffff;stroke:#111827;stroke-width:0.9"/>`,
};

/** Тасвири дар даст (ракетка): дар фазои даст, +y = давоми соид */
export function gearInHand(pr: Gear, C: Api["C"]): string {
  if (pr.t !== "racket") return "";
  return pr.look === "table"
    ? `<line x1="0" y1="1" x2="0" y2="9" stroke-linecap="round" style="stroke:#92400e;stroke-width:3.4"/><circle cx="0" cy="15.5" r="7.6" style="fill:#dc2626;stroke:#111827;stroke-width:1.2"/>`
    : `<line x1="0" y1="1" x2="0" y2="18" stroke-linecap="round" style="stroke:${C.iron};stroke-width:2.2"/><ellipse cx="0" cy="26.5" rx="6.6" ry="8.6" style="fill:rgb(255 255 255 / 0.55);stroke:${C.iron};stroke-width:1.8"/><path d="M -6 24 H 6 M -6 29 H 6 M -2.4 18.6 V 34.4 M 2.4 18.6 V 34.4" style="fill:none;stroke:${C.iron};stroke-width:0.6"/>`;
}

export function drawGear(pr: Gear, A: Api): { back?: string; fore?: string } {
  const { k0, G, C, fmt, sk, fl, link, move, front } = A;
  const ln = (x1: number, y1: number, x2: number, y2: number, col: string, w: number) =>
    `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" ${sk(col, w)}/>`;
  const box = (x: number, y: number, w: number, h: number, col: string, rx = 3) =>
    `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="${rx}" ${fl(col)}/>`;
  switch (pr.t) {
    case "chair": {
      const x = k0.hip[0], top = k0.hip[1] + 6.5;
      if (front) return {
        back: `<rect x="${fmt(x - 19)}" y="${fmt(top - 56)}" width="38" height="40" rx="8" style="fill:none;stroke:${C.eq};stroke-width:5.5"/>` +
          ln(x - 17, top - 18, x - 17, top + 2, C.eq, 5) + ln(x + 17, top - 18, x + 17, top + 2, C.eq, 5) +
          box(x - 23, top - 1, 46, 7, C.eq) + ln(x - 19, top + 4, x - 20, G, C.eq, 5) + ln(x + 19, top + 4, x + 20, G, C.eq, 5),
      };
      const arms = pr.arms ? ln(x - 19, top - 21, x + 15, top - 21, C.eq, 4.5) + ln(x + 13, top - 20, x + 13, top + 2, C.eq, 4) : "";
      return {
        back: ln(x - 16, top + 1, x - 20, top - 46, C.eq, 5.5) + box(x - 18, top, 35, 6.5, C.eq) +
          ln(x - 14, top + 4, x - 16, G, C.eq, 4.5) + ln(x + 13, top + 4, x + 14, G, C.eq, 4.5) + arms,
      };
    }
    case "chairHold": {
      const w = k0[pr.at ?? "wN"], s = pr.flip ? -1 : 1, x = w[0] + 2 * s, top = w[1] + 4.5, y = G - 36;
      return {
        back: ln(x, top, x + 3 * s, G, C.eq, 5) + ln(x - 4 * s, top, x + 5 * s, top, C.eq, 6.5) +
          box(s > 0 ? x : x - 33, y, 33, 6.5, C.eq) + ln(x + 29 * s, y + 4, x + 30 * s, G, C.eq, 4.5),
      };
    }
    case "post": {
      const w = k0[pr.at];
      return { back: ln(w[0] + 6, w[1] - 16, w[0] + 6, G, C.eq, 6.5) + ln(w[0] - 4, w[1], w[0] + 6, w[1], C.eq, 4) + ln(w[0] - 10, G - 1, w[0] + 22, G - 1, C.eq, 6) };
    }
    case "fitball": {
      const r = pr.r ?? 23;
      return {
        back: move((p) => [p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy],
          `<circle r="${r}" ${fl(C.acc)}/><path d="M ${-r + 2} -5 Q 0 ${-r * 0.62} ${r - 2} -5 M ${-r + 2} 6 Q 0 ${r * 0.72} ${r - 2} 6" style="fill:none;stroke:rgb(15 23 42 / 0.22);stroke-width:1.8"/>` +
          `<ellipse cx="${-r * 0.36}" cy="${-r * 0.46}" rx="${r * 0.26}" ry="${r * 0.15}" transform="rotate(-32 ${-r * 0.36} ${-r * 0.46})" style="fill:rgb(255 255 255 / 0.55)"/>`),
      };
    }
    case "strap": {
      const get = (j: JointName) => (p: Pose): P => p[j];
      return { fore: link(get(pr.from), get(pr.to), C.eq, 5.5) + link(get(pr.from), get(pr.to), C.bg, 1.4) };
    }
    case "ball": {
      const body = BALL[pr.look](pr.r, A);
      const inner = pr.pulse && A.animate ? `<g><animateTransform attributeName="transform" type="scale" values="1 1;0.78 0.86;0.78 0.86;1 1" keyTimes="0;0.35;0.7;1" dur="2.4s" repeatCount="indefinite"/>${body}</g>` : body;
      if (pr.pts) return { fore: A.track(pr.pts.map(([x, h]) => [k0.hip[0] + x, G - h] as P), inner) };
      return { fore: move((p) => [p[pr.at!][0] + (pr.dx ?? 0), p[pr.at!][1] + (pr.dy ?? 0)], inner) };
    }
    case "barbell": {
      const plate = (s: 1 | -1) => box(s > 0 ? 40 : -47, -15, 7, 30, C.iron, 2.5) + box(s > 0 ? 34 : -39, -10, 5, 20, C.iron, 2);
      return { fore: move((p) => [(p.wN[0] + p.wF[0]) / 2, (p.wN[1] + p.wF[1]) / 2 + 1.4], box(-54, -2, 108, 4, C.eq, 2) + plate(1) + plate(-1)) };
    }
    case "poles": {
      const one = (j: "wN" | "wF") => link((p) => [p[j][0] + 2, p[j][1] - 4], (p) => [p[j][0] - 21, G], C.iron, 2.6);
      return { back: one("wF"), fore: one("wN") };
    }
    case "water": {
      const x = k0.hip[0] - 180;
      let d = `M ${fmt(x)} ${fmt(pr.y)}`;
      for (let i = 0; i < 9; i++) d += " q 11 -6 22 0 t 22 0";
      const wave = (dy: number, op: number, dur: number) =>
        `<g transform="translate(0 ${dy})"><path d="${d} V ${G + 60} H ${fmt(x)} Z" style="fill:#38bdf8;opacity:${op}">${A.animate ? `<animateTransform attributeName="transform" type="translate" values="0 0;-44 0" dur="${dur}s" repeatCount="indefinite"/>` : ""}</path></g>`;
      return { back: wave(-3, 0.22, 3.4), fore: wave(3, 0.38, 2.6) };
    }
    case "rower": {
      const a = k0.aN, y = k0.hip[1] + 13, x1 = a[0] + 12, x0 = a[0] - 96;
      return {
        back: ln(x0, y, x1, y, C.eq, 5) + ln(x0 + 8, y, x0 + 8, G, C.eq, 5) + ln(x1 + 12, y - 8, x1 + 12, G, C.eq, 6) + ln(x1, G - 1, x1 + 26, G - 1, C.eq, 6) +
          `<circle cx="${fmt(x1 + 16)}" cy="${fmt(y - 20)}" r="17" ${fl(C.iron)}/><circle cx="${fmt(x1 + 16)}" cy="${fmt(y - 20)}" r="10" style="fill:none;stroke:${C.acc};stroke-width:2.4"/>` +
          ln(a[0] + 9, a[1] - 13, a[0] + 3, a[1] + 9, C.eq, 5) + move((p) => p.hip, box(-14, 6.5, 28, 6, C.iron, 3)) +
          link(() => [x1 + 8, y - 26], (p) => p.wN, C.eq, 2.2),
        fore: move((p) => p.wN, box(-2.2, -7, 4.4, 15, C.iron, 2)),
      };
    }
    case "lever": {
      const get = (p: Pose): P => beside(p[pr.pivot], p[pr.at], pr.off);
      const pivot = k0[pr.pivot];
      return {
        back: link(() => pivot, get, C.eq, 4) + `<circle cx="${fmt(pivot[0])}" cy="${fmt(pivot[1])}" r="6.5" ${fl(C.eq)}/>`,
        fore: move(get, `<circle r="6" ${fl(C.iron)}/><circle r="2.6" style="fill:none;stroke:${C.acc};stroke-width:1.5"/>`),
      };
    }
    case "posts": {
      const x1 = k0.wF[0] - 8, x2 = k0.wN[0] + 8, top = Math.min(k0.wN[1], k0.wF[1]) - 40;
      return { back: `<path d="M ${fmt(x1)} ${G} V ${fmt(top)} H ${fmt(x2)} V ${G}" style="fill:none;stroke:${C.eq};stroke-width:7;stroke-linejoin:round"/>` };
    }
    case "loop": {
      const [a, b]: JointName[] = pr.at === "k" ? ["kN", "kF"] : ["aN", "aF"];
      const up = pr.at === "k" ? -7 : -3;
      return { fore: link((p) => [p[a][0] + 4, p[a][1] + up], (p) => [p[b][0] - 4, p[b][1] + up], C.acc, 5) };
    }
    case "bandBehind": {
      // аз паси пушт зери бағал ба ҳар даст
      const side = (s: 1 | -1) => (p: Pose): P => [p.sh[0] + 13 * s, p.sh[1] + 15];
      return { fore: link(side(1), (p) => p.wN, C.acc, 3.4) + link(side(-1), (p) => p.wF, C.acc, 3.4) };
    }
    case "pad": {
      const a = k0[pr.a], b = k0[pr.b], e = pr.ext ?? 0, d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const u: P = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      const q = beside(a, b, pr.off), p: P = [q[0] - (b[0] - a[0]) - u[0] * e, q[1] - (b[1] - a[1]) - u[1] * e], z: P = [q[0] + u[0] * e, q[1] + u[1] * e];
      const m: P = [(p[0] + z[0]) / 2, (p[1] + z[1]) / 2];
      return { back: ln(m[0], m[1], m[0], G, C.eq, 5) + ln(m[0] - 14, G - 1, m[0] + 14, G - 1, C.eq, 5) + ln(p[0], p[1], z[0], z[1], C.eq, 9) };
    }
    case "bag": {
      const x = A.keys[pr.key].wN[0] + 17;
      return { back: ln(x, 2, x, 26, C.eq, 3) + box(x - 14, 24, 28, 98, C.iron, 11) + box(x - 14, 46, 28, 6, C.acc, 0) + box(x - 14, 96, 28, 6, C.acc, 0) };
    }
    case "line": return { back: box(k0.hip[0] - 78, G + 0.5, 156, 3.4, C.acc, 1.7) };
    case "cones": {
      const one = (x: number) => `<path d="M ${fmt(x - 8)} ${G + 1} L ${fmt(x - 2)} ${G - 17} H ${fmt(x + 2)} L ${fmt(x + 8)} ${G + 1} Z" style="fill:#f59e0b"/>` + box(x - 11, G - 1, 22, 3.4, C.iron, 1.5);
      return { back: one(k0.hip[0] - pr.dx) + one(k0.hip[0] + pr.dx) };
    }
    case "pillow": return { back: `<ellipse cx="${fmt(k0[pr.at][0] + pr.dx)}" cy="${fmt(k0[pr.at][1] + pr.dy)}" rx="15" ry="6.5" ${fl(C.eq)}/>` };
    case "towel": {
      const x = k0[pr.at][0];
      return { back: `<path d="M ${fmt(x - 8)} ${G + 1} q 5 -5 10 0 q 5 -5 10 0 H ${fmt(x + 46)} v 2.6 H ${fmt(x - 8)} Z" ${fl(C.eq)}/>` };
    }
    case "arrow": {
      const u = dir(pr.a), n: P = [u[1], -u[0]], q = (k: number, s: number) => `${fmt(u[0] * k + n[0] * s)} ${fmt(u[1] * k + n[1] * s)}`;
      const body = `<path d="M ${q(-11, 0)} L ${q(3, 0)}" ${sk(C.acc, 4.6)}/><path d="M ${q(11, 0)} L ${q(1, 7)} L ${q(1, -7)} Z" ${fl(C.acc)}/>`;
      const inner = A.animate ? `<g><animateTransform attributeName="transform" type="translate" values="${fmt(-u[0] * 5)} ${fmt(-u[1] * 5)};${fmt(u[0] * 3)} ${fmt(u[1] * 3)};${fmt(-u[0] * 5)} ${fmt(-u[1] * 5)}" dur="1.8s" repeatCount="indefinite"/>${body}</g>` : body;
      return { fore: move((p) => [p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy], inner) };
    }
    case "turn": {
      const a = dir(pr.from), b = dir(pr.to), s = pr.to > pr.from ? 1 : -1, r = pr.r;
      const large = Math.abs(pr.to - pr.from) > 180 ? 1 : 0;
      const tipOf = (u: P, ang: number, way: number) => {
        const t = dir(ang + 90 * way), e: P = [u[0] * r, u[1] * r];
        return `<path d="M ${fmt(e[0] + t[0] * 8)} ${fmt(e[1] + t[1] * 8)} L ${fmt(e[0] + u[0] * 5.4)} ${fmt(e[1] + u[1] * 5.4)} L ${fmt(e[0] - u[0] * 5.4)} ${fmt(e[1] - u[1] * 5.4)} Z" ${fl(C.acc)}/>`;
      };
      const body = `<path d="M ${fmt(a[0] * r)} ${fmt(a[1] * r)} A ${r} ${r} 0 ${large} ${s > 0 ? 0 : 1} ${fmt(b[0] * r)} ${fmt(b[1] * r)}" style="fill:none;stroke:${C.acc};stroke-width:3.4" stroke-linecap="round"/>` +
        tipOf(b, pr.to, s) + (pr.both ? tipOf(a, pr.from, -s) : "");
      return { fore: move((p) => [p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy], body) };
    }
    case "glow": {
      const pulse = (attr: string, vals: string) => (A.animate ? `<animate attributeName="${attr}" values="${vals}" dur="2.4s" repeatCount="indefinite"/>` : "");
      return {
        fore: move((p) => [p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy],
          `<circle r="${pr.r}" opacity="0.5" ${fl(C.acc)}>${pulse("opacity", "0.15;0.6;0.15")}</circle><circle r="${pr.r + 3}" opacity="0.7" style="fill:none;stroke:${C.acc};stroke-width:1.8">${pulse("r", `${pr.r + 7};${pr.r + 1};${pr.r + 7}`)}</circle>`),
      };
    }
    case "watch": {
      const x = k0.head[0] + pr.dx, y = k0.head[1] + pr.dy;
      const spin = A.animate ? `<animateTransform attributeName="transform" type="rotate" values="0;360" dur="5s" repeatCount="indefinite"/>` : "";
      return {
        back: `<g transform="translate(${fmt(x)} ${fmt(y)})">${box(-2.4, -17, 4.8, 6, C.iron, 1.4)}<circle r="12" style="fill:#ffffff;stroke:${C.iron};stroke-width:3"/>` +
          `<path d="M 0 0 V -9 A 9 9 0 0 1 7.8 4.5 Z" style="fill:${C.acc};opacity:0.35"/><path d="M 0 -9.4 V -7 M 9.4 0 H 7 M 0 9.4 V 7 M -9.4 0 H -7" ${sk(C.iron, 1.3)}/><g>${spin}<path d="M 0 2 V -7.4" ${sk(C.acc, 2.4)}/></g><circle r="1.7" ${fl(C.iron)}/></g>`,
      };
    }
    case "eight": {
      const x = k0.hip[0];
      return {
        back: `<path d="M ${fmt(x)} ${G - 2} c 20 -9 66 -10 66 0 s -46 9 -66 0 c -20 -9 -66 -10 -66 0 s 46 9 66 0" stroke-dasharray="9 7" style="fill:none;stroke:${C.acc};stroke-width:2.8" stroke-linecap="round">${A.animate ? `<animate attributeName="stroke-dashoffset" values="64;0" dur="2.4s" repeatCount="indefinite"/>` : ""}</path>`,
      };
    }
    case "mat": {
      const pts = A.keys.flatMap((p) => Object.values(p) as P[]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const x0 = Math.min(...xs) - 16, y0 = Math.min(...ys) - 14;
      return { back: `<rect x="${fmt(x0)}" y="${fmt(y0)}" width="${fmt(Math.max(...xs) + 16 - x0)}" height="${fmt(Math.max(...ys) + 14 - y0)}" rx="10" style="fill:${C.acc};opacity:0.16"/>` };
    }
    case "table": {
      const x = k0.hip[0] + pr.dx, y = G - 60;
      return { back: box(x, y, 78, 6, C.acc, 2) + ln(x + 8, y + 5, x + 8, G, C.eq, 4) + ln(x + 70, y + 5, x + 70, G, C.eq, 4) + ln(x + 39, y - 11, x + 39, y, C.iron, 2.4) };
    }
    case "weight": return {
      fore: move((p) => [p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy],
        `<circle r="9" ${fl(C.iron)}/><circle r="5.4" style="fill:none;stroke:${C.acc};stroke-width:1.6"/><circle r="2" ${fl(C.bg)}/>`),
    };
    case "arm": {
      const a: P = [k0.sh[0] + pr.to[0], k0.sh[1] + pr.to[1]], b: P = [k0.sh[0] - pr.to[0], a[1]];
      const dot = (q: P) => `<circle cx="${fmt(q[0])}" cy="${fmt(q[1])}" r="6" ${fl(C.eq)}/>`;
      return {
        back: link(() => a, (p) => p.wN, C.eq, 5) + dot(a) + (pr.both ? link(() => (front ? b : a), (p) => p.wF, C.eq, 5) + (front ? dot(b) : "") : ""),
      };
    }
    case "kneePads": {
      const one = (j: "kN" | "kF", s: number) => move((p) => [p[j][0] + 8 * s, p[j][1] + 1], box(-3.6, -10, 7.2, 20, C.iron, 3));
      return { fore: one("kN", 1) + one("kF", -1) };
    }
    case "kneeLift": {
      const x = k0.kN[0];
      return { back: link((p) => [x - 6, p.kN[1] + 8], () => [x + 34, G - 26], C.eq, 5) + ln(x + 34, 12, x + 34, G, C.eq, 6), fore: move((p) => [x, p.kN[1]], box(-24, 5, 36, 6.5, C.iron, 3)) };
    }
    case "roman": {
      const h = k0.hip, a = k0.aN, u = beside(k0.aN, k0.hip, -13);
      return {
        back: ln(u[0], u[1], u[0] - 4, G, C.eq, 6) + ln(a[0] - 4, a[1] + 8, a[0] + 10, a[1] + 14, C.eq, 6) + ln(a[0], G - 1, h[0] + 24, G - 1, C.eq, 6) + ln(a[0] + 4, a[1] + 10, a[0] + 4, G, C.eq, 5) +
          `<g transform="translate(${fmt(u[0])} ${fmt(u[1])}) rotate(-45)">${box(-15, -5, 30, 11, C.eq, 5)}</g>`,
        fore: `<circle cx="${fmt(beside(k0.kN, a, -8)[0])}" cy="${fmt(beside(k0.kN, a, -8)[1])}" r="5" ${fl(C.iron)}/>`,
      };
    }
    default: return {};
  }
}

/** Борхалта дар пушт (дар фазои тана: +x = қафо, y аз кос ба китф) */
export const packOnBack = (C: Api["C"]) =>
  `<rect x="6" y="13" width="16" height="33" rx="6" ${`style="fill:${C.acc};stroke:var(--fc-ink);stroke-width:1.4"`}/><rect x="13" y="17" width="8" height="13" rx="3" style="fill:rgb(255 255 255 / 0.35)"/><path d="M 8 44 C -4 47 -7 38 -4 26" style="fill:none;stroke:${C.acc};stroke-width:3" stroke-linecap="round"/>`;

/** Ҳудуди ашё барои қуттии расм */
export function gearBounds(pr: Gear, A: { k0: Pose; keys: Pose[]; samples: Pose[]; G: number; front: boolean }, ext: (x: number, y: number, r?: number) => void) {
  const { k0, G, samples, front } = A;
  switch (pr.t) {
    case "chair": { const [x, y] = k0.hip; if (front) { ext(x - 26, y - 54); ext(x + 26, G); } else { ext(x - 25, y - 44); ext(x + 19, G); } break; }
    case "chairHold": { const w = k0[pr.at ?? "wN"], s = pr.flip ? -1 : 1; ext(w[0] + 36 * s, w[1]); break; }
    case "post": ext(k0[pr.at][0] + 24, k0[pr.at][1] - 18); break;
    case "fitball": for (const p of samples) ext(p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy, pr.r ?? 23); break;
    case "ball":
      if (pr.pts) for (const [x, h] of pr.pts) ext(k0.hip[0] + x, G - h, pr.r + 1);
      else for (const p of samples) ext(p[pr.at!][0] + (pr.dx ?? 0), p[pr.at!][1] + (pr.dy ?? 0), pr.r + 1);
      break;
    case "barbell": for (const p of samples) { const x = (p.wN[0] + p.wF[0]) / 2, y = (p.wN[1] + p.wF[1]) / 2; ext(x - 55, y - 15); ext(x + 55, y + 15); } break;
    case "poles": for (const p of samples) { ext(p.wN[0] - 23, G); ext(p.wF[0] - 23, G); } break;
    case "water": ext(k0.hip[0] - 66, pr.y - 8); ext(k0.hip[0] + 66, G); break;
    case "rower": ext(k0.aN[0] - 98, G); ext(k0.aN[0] + 47, k0.hip[1] - 26); break;
    case "lever": for (const p of samples) { const q = beside(p[pr.pivot], p[pr.at], pr.off); ext(q[0], q[1], 7); } break;
    case "posts": ext(k0.wF[0] - 12, Math.min(k0.wN[1], k0.wF[1]) - 44); ext(k0.wN[0] + 12, G); break;
    case "pad": { const q = beside(k0[pr.a], k0[pr.b], pr.off), e = pr.ext ?? 0; ext(q[0], q[1], 6 + e); break; }
    case "bag": ext(A.keys[pr.key].wN[0] + 32, 6); break;
    case "line": ext(k0.hip[0] - 60, G); ext(k0.hip[0] + 60, G); break;
    case "cones": ext(k0.hip[0] - pr.dx - 12, G); ext(k0.hip[0] + pr.dx + 12, G); break;
    case "pillow": ext(k0[pr.at][0] + pr.dx, k0[pr.at][1] + pr.dy, 8); break;
    case "towel": ext(k0[pr.at][0] + 48, G); break;
    case "arrow": for (const p of samples) ext(p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy, 14); break;
    case "turn": for (const p of samples) ext(p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy, pr.r + 5); break;
    case "glow": for (const p of samples) ext(p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy, pr.r + 6); break;
    case "watch": ext(k0.head[0] + pr.dx, k0.head[1] + pr.dy - 2, 16); break;
    case "eight": ext(k0.hip[0] - 68, G); ext(k0.hip[0] + 68, G); break;
    case "mat": for (const p of samples) for (const q of Object.values(p) as P[]) ext(q[0], q[1], 17); break;
    case "racket": for (const p of samples) { const far = pr.look === "table" ? 24 : 36, d = Math.hypot(p.wN[0] - p.eN[0], p.wN[1] - p.eN[1]) || 1; ext(p.wN[0] + ((p.wN[0] - p.eN[0]) / d) * far, p.wN[1] + ((p.wN[1] - p.eN[1]) / d) * far, 5); } break;
    case "table": ext(k0.hip[0] + pr.dx + 80, G - 72); break;
    case "weight": for (const p of samples) ext(p[pr.at][0] + pr.dx, p[pr.at][1] + pr.dy, 10); break;
    case "arm": ext(k0.sh[0] + pr.to[0], k0.sh[1] + pr.to[1], 7); if (pr.both && front) ext(k0.sh[0] - pr.to[0], k0.sh[1] + pr.to[1], 7); break;
    case "kneeLift": ext(k0.kN[0] + 38, 12); break;
    default: break;
  }
}
