/**
 * Расми нақшавии машқ: одамчаи оддӣ (SVG), ки ҳаракатро аз ҳолати аввал то охир нишон медиҳад.
 * Ин расмҳоро худи барнома мекашад (аз интернет гирифта нашудаанд). Агар админ акс ё видео
 * бор кунад, онҳо ба ҷои ин расм нишон дода мешаванд.
 *
 * Кунҷҳо (дараҷа), ҳамаашон мутлақ: 0 = рост ба поён, 90 = ба пеш (дар экран ба рост),
 * 180 = рост ба боло, -90 = ба қафо. Тана — самти «кос → китф» (180 = рост истода).
 */
import { drawGear, gearBounds, gearInHand, packOnBack, type Gear } from "./gear";

export type Limb = [upper: number, lower: number];
export type LimbKey = "armN" | "armF" | "legN" | "legF";
export type JointName = "hip" | "sh" | "head" | "eN" | "wN" | "eF" | "wF" | "kN" | "aN" | "tN" | "kF" | "aF" | "tF";

/** Қоидаи баландӣ: кадом буғум дар кадом сатҳ бошад (пешфарз: нуқтаи поёнтарин дар замин) */
export type Ground = { joint: JointName; y: number | "prop"; center?: boolean };

export type Frame = {
  torso: number;
  head?: number;
  armN: Limb; armF: Limb;
  legN: Limb; legF: Limb;
  footN?: number; footF?: number;
  /** Нӯги ин узвҳо дар ҷои пешинааш мемонад (масалан, кафҳо дар замин ҳангоми отжимание) */
  keep?: LimbKey[];
  /** Нӯги узв ба ин нуқта (нисбат ба кос) мерасад — бо IK */
  reach?: Partial<Record<LimbKey, [number, number]>>;
  /** Буғуме, ки ҳангоми гузариш ба ин кадр аз ҷояш намеҷунбад (пешфарз: фигура.fix ё тағоям) */
  fix?: JointName;
  ground?: Ground;
  lift?: number;
  /** Дарозии намоёни узв: 1 = пурра, 0.4 = қисман ба тарафи бинанда, манфӣ = ба тарафи муқобил */
  len?: Partial<Record<LimbKey, [upper: number, lower: number]>>;
  /** Ҷойи китфҳо: [ба боло, ба пеш] */
  shrug?: [up: number, fwd: number];
  /** Хамии банди даст (дараҷа, нисбат ба соид) */
  wrist?: number;
  /** Пушт (аз паҳлӯ): 1 = кӯз ба боло, -1 = шикам ба поён */
  hump?: number;
  /** Рӯй (рӯ ба рӯ): 1 = ба рости экран, -1 = ба чап нигоҳ мекунад */
  look?: number;
};

export type Prop =
  | { t: "db"; at: "N" | "F" | "both"; look?: "plate" | "rod" | "front" }
  | { t: "plate"; at: "wN" | "sh" }
  | { t: "band"; from: [number, number] | "tN"; both?: boolean; at?: JointName }
  | { t: "bandBetween" }
  | { t: "bench"; under: JointName[]; minW?: number }
  | { t: "box"; under: JointName; w?: number; dx?: number }
  | { t: "bar"; low?: boolean }
  | { t: "wall"; front?: boolean; gap?: number }
  | { t: "cable"; to: [number, number]; at?: JointName; both?: boolean }
  | { t: "footplate"; angle: number }
  | { t: "seat"; under: JointName; back?: number }
  | { t: "bike" }
  | { t: "treadmill"; flat?: boolean }
  /** Гиря дар даст (ҳарду даст як гиряро медоранд) */
  | { t: "kettlebell" }
  /** Ресмон: дар кадри аввал зери пой, дар нимаи давр болои сар (намои рӯ ба рӯ) */
  | { t: "rope" }
  /** Зинапоя, ки зери пой ба поён меравад (кадрҳо: N пеш → N миёна → F пеш → F миёна) */
  | { t: "stairs" }
  /** Роҳ: 0 — ҳамвор, 10 — ба боло. Хатчаҳо ба қафо мераванд */
  | { t: "road"; deg: number; back?: boolean }
  | { t: "elliptical" }
  | { t: "bicycle" }
  | Gear;

export type Figure = {
  view?: "side" | "front";
  frames: Frame[];
  props?: Prop[];
  hold?: boolean;
  /** Сония барои як такрор */
  dur?: number;
  /** Ҳиссаи истодан дар ҳар кадр (0..1) */
  pause?: number;
  fix?: JointName;
  ground?: Ground;
  /** Узвҳое, ки ба тарафи бинанда ҳаракат мекунанд: нуқтаҳо рост мераванд, дарозии намоён тағйир меёбад */
  proj?: LimbKey[];
  /** Намои рӯ ба рӯ: дасту пой дар пеши тана (нишаста, дастҳо дар пеши сина) */
  top?: boolean;
  /** Намо аз қафо: рӯй намоён нест */
  fromBack?: boolean;
  /** Узвҳо пурра чарх мезананд (шиноварӣ): кунҷ ҳамеша бо роҳи кӯтоҳтарин меравад */
  spin?: boolean;
};

export const L = { torso: 46, neck: 5, headR: 9, upper: 25, fore: 23, thigh: 33, shin: 32, foot: 10, shW: 12, hipW: 7 };
export const VIEW = { w: 240, h: 180, ground: 168, bar: 10 };

type P = [number, number];
export type Pose = Record<JointName, P>;
const JOINTS: JointName[] = ["hip", "sh", "head", "eN", "wN", "eF", "wF", "kN", "aN", "tN", "kF", "aF", "tF"];
const R: Record<JointName, number> = { hip: 6, sh: 6, head: L.headR, eN: 3.7, eF: 3.7, wN: 3.2, wF: 3.2, kN: 4.5, kF: 4.5, aN: 3.7, aF: 3.7, tN: 2.7, tF: 2.7 };
const LIMB_JOINTS: Record<LimbKey, JointName[]> = { armN: ["eN", "wN"], armF: ["eF", "wF"], legN: ["kN", "aN", "tN"], legF: ["kF", "aF", "tF"] };
const LIMB_END: Record<LimbKey, JointName> = { armN: "wN", armF: "wF", legN: "aN", legF: "aF" };

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (a: number): P => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p: P, a: number, len: number): P => { const [dx, dy] = dir(a); return [p[0] + dx * len, p[1] + dy * len]; };
const angleOf = (dx: number, dy: number) => (Math.atan2(dx, dy) * 180) / Math.PI;
const near = (a: number, hint: number) => a + 360 * Math.round((hint - a) / 360);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function footAngle(shin: number, given: number | undefined, front: boolean) {
  if (given !== undefined) return given;
  if (front) return shin;
  return Math.abs(shin) <= 40 ? 90 : shin + 90;
}

/** Дар намои рӯ ба рӯ: ҷойи китф/кос ба тарафи «наздик», вобаста ба кунҷи тана */
const sideOff = (torso: number, w: number): P => [-w * Math.cos(rad(torso)), w * Math.sin(rad(torso))];

type Roots = { shN: P; shF: P; hipN: P; hipF: P };
const lenOf = (f: Frame, l: LimbKey, i: 0 | 1) => f.len?.[l]?.[i] ?? 1;
const LIMBS: LimbKey[] = ["armN", "armF", "legN", "legF"];

function fk(f: Frame, front: boolean): { pose: Pose; roots: Roots } {
  const hip: P = [0, 0];
  const sh = add(hip, f.torso, L.torso);
  const head = add(sh, f.head ?? f.torso, L.neck + L.headR);
  const m = (a: number) => (front ? -a : a);
  const so = sideOff(f.torso, L.shW), ho = sideOff(f.torso, L.hipW);
  // китфҳо метавонанд каме боло ё пеш раванд (танҳо решаи даст, на худи тана)
  const root = f.shrug ? add(add(sh, f.torso, f.shrug[0]), f.torso - 90, f.shrug[1]) : sh;
  const shN: P = front ? [root[0] + so[0], root[1] + so[1]] : root;
  const shF: P = front ? [root[0] - so[0], root[1] - so[1]] : root;
  const hipN: P = front ? ho : hip;
  const hipF: P = front ? [-ho[0], -ho[1]] : hip;
  const eN = add(shN, f.armN[0], L.upper * lenOf(f, "armN", 0)), wN = add(eN, f.armN[1], L.fore * lenOf(f, "armN", 1));
  const eF = add(shF, m(f.armF[0]), L.upper * lenOf(f, "armF", 0)), wF = add(eF, m(f.armF[1]), L.fore * lenOf(f, "armF", 1));
  const kN = add(hipN, f.legN[0], L.thigh * lenOf(f, "legN", 0)), aN = add(kN, f.legN[1], L.shin * lenOf(f, "legN", 1));
  const kF = add(hipF, m(f.legF[0]), L.thigh * lenOf(f, "legF", 0)), aF = add(kF, m(f.legF[1]), L.shin * lenOf(f, "legF", 1));
  const tN: P = front ? [aN[0] + 4, aN[1] + 1] : add(aN, footAngle(f.legN[1], f.footN, false), L.foot);
  const tF: P = front ? [aF[0] - 4, aF[1] + 1] : add(aF, footAngle(f.legF[1], f.footF, false), L.foot);
  return { pose: { hip, sh, head, eN, wN, eF, wF, kN, aN, tN, kF, aF, tF }, roots: { shN, shF, hipN, hipF } };
}

function shiftPose(p: Pose, dx: number, dy: number): Pose {
  const o = {} as Pose;
  for (const k of JOINTS) o[k] = [p[k][0] + dx, p[k][1] + dy];
  return o;
}

function lerpFrame(a: Frame, b: Frame, k: number, front: boolean): Frame {
  const ml = (x: Limb, y: Limb): Limb => [lerp(x[0], y[0], k), lerp(x[1], y[1], k)];
  const more: Partial<Frame> = {};
  if (a.len || b.len) {
    more.len = {};
    for (const l of LIMBS) if (a.len?.[l] || b.len?.[l]) more.len[l] = [lerp(lenOf(a, l, 0), lenOf(b, l, 0), k), lerp(lenOf(a, l, 1), lenOf(b, l, 1), k)];
  }
  if (a.shrug || b.shrug) more.shrug = [lerp(a.shrug?.[0] ?? 0, b.shrug?.[0] ?? 0, k), lerp(a.shrug?.[1] ?? 0, b.shrug?.[1] ?? 0, k)];
  for (const x of ["wrist", "hump", "look"] as const) if (a[x] !== undefined || b[x] !== undefined) more[x] = lerp(a[x] ?? 0, b[x] ?? 0, k);
  return {
    ...more,
    torso: lerp(a.torso, b.torso, k), head: lerp(a.head ?? a.torso, b.head ?? b.torso, k),
    armN: ml(a.armN, b.armN), armF: ml(a.armF, b.armF), legN: ml(a.legN, b.legN), legF: ml(a.legF, b.legF),
    footN: lerp(footAngle(a.legN[1], a.footN, front), footAngle(b.legN[1], b.footN, front), k),
    footF: lerp(footAngle(a.legF[1], a.footF, front), footAngle(b.legF[1], b.footF, front), k),
    reach: lerpReach(a.reach, b.reach, k),
  };
}

/** Ҳамон ҳолат, вале кунҷи узвҳо ба кадри пешина наздиктарин (гардиши пурра бе баргаштан) */
function unwind(f: Frame, prev: Frame): Frame {
  const o = { ...f };
  for (const l of LIMBS) o[l] = [near(f[l][0], prev[l][0]), near(f[l][1], prev[l][1])];
  return o;
}

/** Проексия: нӯги ҳар қисми узв рост мехазад, кунҷ ва дарозии намоён аз ҳамин ҳисоб мешавад (ба кадри пешина наздиктар) */
function lerpProj(l: LimbKey, a: Frame, b: Frame, k: number, prev: Frame): { ang: Limb; len: [number, number] } {
  const ang: Limb = [0, 0], len: [number, number] = [1, 1];
  for (const i of [0, 1] as const) {
    const p = dir(a[l][i]), q = dir(b[l][i]), la = lenOf(a, l, i), lb = lenOf(b, l, i);
    const x = lerp(p[0] * la, q[0] * lb, k), y = lerp(p[1] * la, q[1] * lb, k);
    const m = Math.hypot(x, y), hint = prev[l][i];
    const one = m < 0.02 ? hint : near(angleOf(x, y), hint), two = near(one + 180, hint);
    if (Math.abs(two - hint) < Math.abs(one - hint)) { ang[i] = two; len[i] = -m; } else { ang[i] = one; len[i] = m; }
  }
  return { ang, len };
}

function lerpReach(a: Frame["reach"], b: Frame["reach"], k: number): Frame["reach"] {
  if (!a || !b) return undefined;
  const o: Frame["reach"] = {};
  for (const l of Object.keys(a) as LimbKey[]) {
    const p = a[l], q = b[l];
    if (p && q) o[l] = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  }
  return o;
}

/** Ду-буғума IK: кунҷҳое, ки нӯги узвро ба нуқтаи target мерасонанд (ба ишораи hint наздиктар) */
function ik(root: P, target: P, l1: number, l2: number, hint: Limb): Limb {
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const a = angleOf(dx, dy);
  const alpha = (Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * 180) / Math.PI;
  const options = [a + alpha, a - alpha].map((u) => {
    const up = near(u, hint[0]);
    const e = add(root, up, l1);
    const lo = near(angleOf(target[0] - e[0], target[1] - e[1]), hint[1]);
    return [up, lo] as Limb;
  });
  const cost = (o: Limb) => Math.abs(o[0] - hint[0]) + Math.abs(o[1] - hint[1]);
  return cost(options[0]) <= cost(options[1]) ? options[0] : options[1];
}

type Solved = { frame: Frame; pose: Pose };

type Ctx = {
  fig: Figure; front: boolean; n: number;
  keys: Solved[];
  samples: { t: number; frame: Frame; pose: Pose }[];
  propY: number;
};

function groundOff(pose: Pose, rule: Ground | undefined, excl: Set<JointName>, propY: number, lift: number) {
  if (!rule) {
    let bottom = -Infinity;
    for (const j of JOINTS) if (!excl.has(j)) bottom = Math.max(bottom, pose[j][1] + R[j]);
    return VIEW.ground - bottom - lift;
  }
  const target = rule.y === "prop" ? propY : rule.y;
  const j = rule.joint;
  return (rule.center ? target - pose[j][1] : target - (pose[j][1] + R[j])) - lift;
}

const exclOf = (keep: LimbKey[]) => new Set(keep.flatMap((l) => LIMB_JOINTS[l]));

/** Кадрро ҷойгир мекунад: x аз рӯи буғуми собит, y аз рӯи қоидаи замин, баъд узвҳои «keep» бо IK */
function solve(
  front: boolean, f: Frame,
  x: { joint: JointName; ref: number } | null,
  yOff: (pose: Pose, excl: Set<JointName>) => number,
  keep: { limb: LimbKey; target: P }[],
): Solved {
  const reach = Object.entries(f.reach ?? {}) as [LimbKey, P][];
  const excl = exclOf([...keep.map((k) => k.limb), ...reach.map(([l]) => l)]);
  const raw = fk(f, front);
  const offX = x ? x.ref - raw.pose[x.joint][0] : 0;
  const offY = yOff(raw.pose, excl);
  keep = [...keep.filter((k) => !f.reach?.[k.limb]), ...reach.map(([limb, r]) => ({ limb, target: [r[0] + offX, r[1] + offY] as P }))];
  if (!keep.length) return { frame: f, pose: shiftPose(raw.pose, offX, offY) };
  const g = { ...f };
  const mir = (a: number) => (front ? -a : a);
  for (const { limb, target } of keep) {
    const isArm = limb.startsWith("arm");
    const isF = limb.endsWith("F");
    const root0 = isArm ? (isF ? raw.roots.shF : raw.roots.shN) : (isF ? raw.roots.hipF : raw.roots.hipN);
    const root: P = [root0[0] + offX, root0[1] + offY];
    const hint = f[limb];
    const worldHint: Limb = isF ? [mir(hint[0]), mir(hint[1])] : hint;
    const l1 = (isArm ? L.upper : L.thigh) * Math.abs(lenOf(f, limb, 0)), l2 = (isArm ? L.fore : L.shin) * Math.abs(lenOf(f, limb, 1));
    const sol = ik(root, target, l1, l2, worldHint);
    g[limb] = isF ? [mir(sol[0]), mir(sol[1])] : sol;
  }
  const again = fk(g, front);
  return { frame: g, pose: shiftPose(again.pose, offX, offY) };
}

const STEPS = 10;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function build(fig: Figure): Ctx {
  const front = fig.view === "front";
  const n = fig.frames.length;
  let propY = VIEW.ground;
  const fixOf = (i: number) => fig.frames[i].fix ?? fig.fix ?? "aN";
  const ruleOf = (i: number) => fig.frames[i].ground ?? fig.ground;
  const keepOf = (i: number) => (i === 0 ? [] : (fig.frames[i].keep ?? []));

  const keys: Solved[] = [];
  keys[0] = solve(front, fig.frames[0], null, (p, e) => groundOff(p, ruleOf(0), e, propY, fig.frames[0].lift ?? 0), []);
  // ашёи зери бадан (курсӣ, қуттӣ) — аз рӯи кадри аввал
  for (const pr of fig.props ?? []) {
    if (pr.t === "bench" || pr.t === "box") {
      const js = pr.t === "bench" ? pr.under : [pr.under];
      propY = Math.min(...js.map((j) => keys[0].pose[j][1] + R[j]));
    }
  }
  const defining = (limb: LimbKey, i: number) => {
    for (let d = i; d >= 0; d--) if (!keepOf(d).includes(limb)) return keys[d];
    return keys[0];
  };
  for (let i = 1; i < n; i++) {
    const J = fixOf(i);
    const keep = keepOf(i).map((limb) => ({ limb, target: defining(limb, i - 1).pose[LIMB_END[limb]] }));
    keys[i] = solve(front, fig.frames[i], { joint: J, ref: keys[i - 1].pose[J][0] },
      (p, e) => groundOff(p, ruleOf(i), e, propY, fig.frames[i].lift ?? 0), keep);
  }

  const samples: Ctx["samples"] = [];
  if (!fig.hold && n > 1) {
    const seg = 1 / n, hold = seg * (fig.pause ?? 0.35);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const t0 = i * seg;
      samples.push({ t: t0, frame: keys[i].frame, pose: keys[i].pose });
      const J = fixOf(j);
      const limbs = Array.from(new Set([...keepOf(i), ...keepOf(j)]));
      const keep = limbs.map((limb) => ({ limb, target: defining(limb, i).pose[LIMB_END[limb]] }));
      let prev = keys[i].frame;
      for (let q = 1; q < STEPS; q++) {
        const k = ease(q / STEPS);
        const f = lerpFrame(keys[i].frame, fig.spin ? unwind(keys[j].frame, keys[i].frame) : keys[j].frame, k, front);
        for (const l of fig.proj ?? []) {
          const r = lerpProj(l, keys[i].frame, keys[j].frame, k, prev);
          f[l] = r.ang;
          f.len = { ...f.len, [l]: r.len };
        }
        prev = f;
        const lift = lerp(fig.frames[i].lift ?? 0, fig.frames[j].lift ?? 0, k);
        const s = solve(front, f, { joint: J, ref: keys[i].pose[J][0] }, (p, e) =>
          lerp(groundOff(p, ruleOf(i), e, propY, 0), groundOff(p, ruleOf(j), e, propY, 0), k) - lift, keep);
        samples.push({ t: t0 + hold + (seg - hold) * (q / STEPS), frame: s.frame, pose: s.pose });
      }
    }
    samples.push({ t: 1, frame: keys[0].frame, pose: keys[0].pose });
    if (fig.spin) for (let i = 1; i < samples.length; i++) samples[i].frame = unwind(samples[i].frame, samples[i - 1].frame);
  } else {
    samples.push({ t: 0, frame: keys[0].frame, pose: keys[0].pose });
  }

  // ба марказ
  const xs: number[] = [];
  for (const s of samples) for (const j of JOINTS) xs.push(s.pose[j][0] - R[j], s.pose[j][0] + R[j]);
  for (const pr of fig.props ?? []) {
    if (pr.t === "band" && Array.isArray(pr.from)) xs.push(keys[0].pose.sh[0] + pr.from[0]);
    if (pr.t === "cable") xs.push(keys[0].pose.sh[0] + pr.to[0]);
    if (pr.t === "wall" && !pr.front) xs.push(Math.min(keys[0].pose.hip[0], keys[0].pose.sh[0]) - 22);
    if (pr.t === "wall" && pr.front) xs.push(Math.max(keys[0].pose.wN[0], keys[0].pose.wF[0]) + 14);
  }
  const dx = Math.round(VIEW.w / 2 - (Math.min(...xs) + Math.max(...xs)) / 2);
  const out = (s: Solved) => ({ frame: s.frame, pose: shiftPose(s.pose, dx, 0) });
  return {
    fig, front, n, propY,
    keys: keys.map(out),
    samples: samples.map((s) => ({ t: s.t, ...out(s) })),
  };
}

// ---------------------------------------------------------------
// Кашидан
// ---------------------------------------------------------------
const C = { eq: "var(--fc-eq)", acc: "var(--fc-acc)", bg: "var(--fc-bg)", iron: "var(--fc-iron)", shadow: "var(--fc-shadow)" };
const fmt = (v: number) => String(Math.round(v * 10) / 10);
const sk = (color: string, w: number) => `style="stroke:${color};stroke-width:${w}" stroke-linecap="round"`;
const fl = (color: string) => `style="fill:${color}"`;

// ---------------------------------------------------------------
// Услуби «Комикс»: хати сиёҳ, сояи «cel», чашмони калон, канори сафеди стикер.
// Рангҳо — CSS-тағйирёбандаҳои --fc-* (globals.css), филтри стикер ва нуқтаҳо — FigureDefs.
// ---------------------------------------------------------------

/** Шакли узв (дар фазои маҳаллӣ: аз 0 то len бо самти +y), танҳо d.
 * r0/r1 — ғафсии ибтидо ва охир, front/back — барҷастагии мушак (+x = пеш, вақте узв ба поён овезон аст),
 * at — ҷойи барҷастагӣ, flat — охири ҳамвор (барои шортик). */
function limbD(len: number, r0: number, r1: number, o: { front?: number; back?: number; at?: number; flat?: boolean } = {}) {
  const at = o.at ?? 0.45, mid = (r0 + r1) / 2, yc = fmt(len * at * 1.1);
  const cR = fmt(mid + 2 * (o.front ?? 0)), cL = fmt(-(mid + 2 * (o.back ?? 0)));
  const end = o.flat ? `L ${fmt(-r1)} ${fmt(len)}` : `A ${fmt(r1)} ${fmt(r1)} 0 0 1 ${fmt(-r1)} ${fmt(len)}`;
  return `M ${fmt(r0)} 0 Q ${cR} ${yc} ${fmt(r1)} ${fmt(len)} ${end} Q ${cL} ${yc} ${fmt(-r0)} 0 A ${fmt(r0)} ${fmt(r0)} 0 0 1 ${fmt(r0)} 0 Z`;
}
/** Қисми узв аз y0 то y1 (ҷӯроб, рах) */
const bandD = (y0: number, y1: number, r0: number, r1: number) =>
  `M ${fmt(-r0)} ${fmt(y0)} L ${fmt(r0)} ${fmt(y0)} L ${fmt(r1)} ${fmt(y1)} L ${fmt(-r1)} ${fmt(y1)} Z`;
const ellD = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${fmt(cx - rx)} ${fmt(cy)} a ${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(2 * rx)} 0 a ${fmt(rx)} ${fmt(ry)} 0 1 0 ${fmt(-2 * rx)} 0 Z`;
const circD = (cx: number, cy: number, r: number) => ellD(cx, cy, r, r);
/** Ғафсии узв дар нуқтаи k (0..1) */
const rAt = (r0: number, r1: number, k: number) => r0 + (r1 - r0) * k;

const path = (d: string, style: string) => `<path d="${d}" style="${style}"/>`;
const v = (n: string) => `var(--fc-${n})`;
/** Тарафи дур дар намои паҳлу каме торик аст, то чуқурӣ намояд */
type Part = { front: boolean; far: boolean; side: "N" | "F" };
const c = (p: Part, n: string) => v(p.far ? `${n}-f` : n);
const INK = `;stroke:${v("ink")};stroke-width:1.6;paint-order:stroke;stroke-linejoin:round`;
const F = (col: string) => `fill:${col}${INK}`;
const Fn = (col: string, op?: number) => `fill:${col}${op !== undefined ? `;opacity:${op}` : ""}`;
const S = (col: string, w: number) => `fill:none;stroke:${col};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round`;
/** Нуқтаҳои комикс дар узвҳои дур */
const ht = (p: Part, d: string) => (p.far ? path(d, "fill:url(#vz-fig-ht)") : "");
/** Сояи «cel»: шакли берунӣ торик (бо хат), дарунӣ равшан ба тарафи пеш */
const cel = (p: Part, outer: string, inner: string, dx = 0.8) =>
  path(outer, F(c(p, "skin2"))) + `<g transform="translate(${p.front ? 0 : dx} 0)">${path(inner, Fn(c(p, "skin")))}</g>`;

/** Мушаки китф: аз буғум ба даст борик мешавад */
const DELT = "M 0.2 -2.6 C 4.2 -2.6 6.3 0.8 6.1 4.6 C 5.9 8.2 4.7 11.2 3.8 13 L -3.6 12.6 C -4.7 10.2 -5.9 7.6 -5.9 4.6 C -5.9 0.8 -3.9 -2.6 0.2 -2.6 Z";
const FOOT_SIDE = "M -3.6 -3.8 L -3.6 12 C -3.6 14.4 -1 14.8 1 13.9 C 3 13 3.6 11 3.4 9 C 4 5 5 2 5 -1 C 5 -3.8 2.2 -5.2 -1 -5 C -2.7 -4.9 -3.6 -4.5 -3.6 -3.8 Z";
const footFront = (side: "N" | "F") => {
  const x = side === "N" ? -7.5 : -2.5;
  return `M ${x + 3} -0.6 L ${x + 7} -0.6 C ${x + 9} -0.6 ${x + 10} 1 ${x + 10} 3 C ${x + 10} 5 ${x + 9} 6 ${x + 7} 6 L ${x + 3} 6 C ${x + 1} 6 ${x} 5 ${x} 3 C ${x} 1 ${x + 1} -0.6 ${x + 3} -0.6 Z`;
};
// Тана (y: 0 = кос, 46 = китф). Дар намои паҳлу пеш = −x.
const TORSO_SIDE = "M 7.2 5 C 5.6 13 6 21 8.6 30 C 10 36 10.2 43 7 47.6 C 4 51 -4 51.4 -7.4 48.6 C -11.4 45.6 -12.6 38.6 -11.4 31 C -10.2 24 -8.2 16 -7.8 6 Z";
const PELVIS_SIDE = "M -8.4 12 L 7.8 12 C 8.4 6 9.4 1.5 8.2 -2.4 C 5.4 -8 -5.2 -8 -8.6 -2.2 C -9.2 2 -8.8 6.5 -8.4 12 Z";
const TORSO_FRONT = "M -10.5 5 C -9.5 14 -10 22 -12.8 32 C -14.8 38 -17.6 41 -17.6 45 C -17.6 49 -13 50.2 -8 49.2 L 8 49.2 C 13 50.2 17.6 49 17.6 45 C 17.6 41 14.8 38 12.8 32 C 10 22 9.5 14 10.5 5 Z";
const PELVIS_FRONT = "M -11.6 11 L 11.6 11 C 12.1 6 12.7 1.5 11.7 -3 C 6 -6.6 -6 -6.6 -11.7 -3 C -12.7 1.5 -12.1 6 -11.6 11 Z";
const EARS = `${ellD(-8, 14, 1.8, 2.6)} ${ellD(8, 14, 1.8, 2.6)}`;

const part = {
  upperArm: (p: Part) => {
    const sym = p.front;
    return cel(p, limbD(L.upper, 6.0, 4.3, { front: 1.6, back: sym ? 1.6 : 1.1, at: 0.42 }),
      limbD(L.upper, 5.0, 3.5, { front: 1.6, back: sym ? 1.6 : 0.6, at: 0.42 })) +
      path(ellD(sym ? 0 : 3.3, 11.5, 0.9, 5.2), Fn(c(p, "skin3"), 0.75)) +
      ht(p, limbD(L.upper, 6.0, 4.3, { front: 1.6, back: 1.1, at: 0.42 }));
  },
  shoulder: (p: Part) =>
    path(DELT, F(c(p, "skin2"))) + `<g transform="translate(${p.front ? 0.1 : 0.9} 0.7) scale(0.84)">${path(DELT, Fn(c(p, "skin")))}</g>` +
    path(ellD(p.front ? 0 : 2.7, 3.2, 1.2, 2.6), Fn(c(p, "skin3"), 0.7)) + ht(p, DELT),
  foreArm: (p: Part) =>
    cel(p, limbD(L.fore, 4.5, 2.9, { front: p.front ? 0.9 : 0.6, back: 1.3, at: 0.25 }),
      limbD(L.fore, 3.7, 2.3, { front: p.front ? 0.9 : 0.6, back: 0.8, at: 0.25 }), 0.6) +
    path(bandD(16.8, 21.4, 3.9, 3.4), F(v("band"))) + path(bandD(18.6, 19.6, 3.75, 3.6), Fn(c(p, "top"))) +
    ht(p, limbD(L.fore, 4.5, 2.9, { back: 1.3 })),
  /** Доираҳои пӯст дар оринҷ ва зону — дарзи байни қисмҳоро мепӯшонанд */
  elbow: (p: Part) => path(circD(p.front ? 0 : 0.5, 0.4, 3.3), Fn(c(p, "skin"))),
  knee: (p: Part) => path(circD(p.front ? 0 : 0.6, 0.6, 4.3), Fn(c(p, "skin"))),
  hand: (p: Part) => path(circD(0, 1.4, 3.8), F(c(p, "skin2"))) + path(circD(p.front ? 0 : 0.5, 1.1, 3.0), Fn(c(p, "skin"))),
  thigh: (p: Part) => {
    const sym = p.front;
    const sr = rAt(8.0, 5.3, 0.62) + 1.5;
    return cel(p, limbD(L.thigh, 8.0, 5.3, { front: sym ? 1.3 : 2.0, back: sym ? 1.3 : 1.0, at: 0.42 }),
      limbD(L.thigh, 6.8, 4.4, { front: sym ? 1.2 : 1.9, back: sym ? 1.2 : 0.6, at: 0.42 }), 0.9) +
      path(ellD(sym ? 0 : 4.4, 22, 1.1, 5), Fn(c(p, "skin3"), 0.6)) +
      path(limbD(L.thigh * 0.62, 9.0, sr, { front: 1.6, back: 1, flat: true }), F(c(p, "short"))) +
      path(bandD(L.thigh * 0.62 - 2.2, L.thigh * 0.62, sr + 0.35, sr), Fn(v("stripe"))) +
      (sym ? "" : path(bandD(-6, L.thigh * 0.62 - 2.2, 0.8, 0.8), Fn(v("stripe")))) +
      ht(p, limbD(L.thigh, 8.0, 5.3, { front: 2.0, back: 1.0, at: 0.42 }));
  },
  shin: (p: Part) => {
    const sym = p.front;
    return cel(p, limbD(L.shin, 5.3, 3.2, { front: sym ? 1.6 : 0.4, back: sym ? 1.6 : 2.6, at: 0.3 }),
      limbD(L.shin, 4.4, 2.5, { front: sym ? 1.4 : 0.4, back: sym ? 1.4 : 1.8, at: 0.3 }), 0.6) +
      path(bandD(25, 32.6, 3.7, 3.35), F(c(p, "sock"))) + path(bandD(26, 27, 3.65, 3.6), Fn(v("stripe"))) +
      ht(p, limbD(L.shin, 5.3, 3.2, { back: 2.6 }));
  },
  /** Кроссовка (дар намои паҳлу: y аз тағоям ба пеш, таги пой = −x) */
  foot: (p: Part) => p.front
    ? path(footFront(p.side), F(c(p, "shoe"))) + `<rect x="${p.side === "N" ? -7.5 : -2.5}" y="4.3" width="10" height="1.9" rx="0.9" style="${Fn(v("sole"))}"/>`
    : path(FOOT_SIDE, F(c(p, "shoe"))) + path("M -4.1 -4.6 L -4.1 12.6 C -4.1 14.2 -2.7 14.6 -2.1 14.2 L -2.1 -4.8 Z", Fn(v("sole"))) +
      path("M 2.8 0.2 C 3.6 4 2.8 8.2 -0.4 11.4", S(v("stripe"), 1.3)),
  /** Тана бо майка ва шортик */
  torso: (front: boolean) => front
    ? path(TORSO_FRONT, F(v("skin2"))) +
      path("M -9.6 6 C -8.8 14 -9.2 22 -11.8 32 C -13.6 38 -16.4 41 -16.4 45 C -16.4 47.8 -12.8 48.6 -8 48 L 8 48 C 12.8 48.6 16.4 47.8 16.4 45 C 16.4 41 13.6 38 11.8 32 C 9.2 22 8.8 14 9.6 6 Z", Fn(v("skin"))) +
      path("M -10.5 5 C -9.5 14 -10 22 -12.4 31 C -13.2 35.5 -12.4 40.5 -9.6 44.6 L -6.8 49 L -4.6 49 C -4.2 43.4 4.2 43.4 4.6 49 L 6.8 49 L 9.6 44.6 C 12.4 40.5 13.2 35.5 12.4 31 C 10 22 9.5 14 10.5 5 Z", F(v("top"))) +
      path("M -10.5 5 C -9.6 13 -10 20 -11.6 27 C -9 26 -8.4 14 -7.6 5 Z M 10.5 5 C 9.6 13 10 20 11.6 27 C 9 26 8.4 14 7.6 5 Z", Fn(v("top2"))) +
      path("M -7 38.5 C -3.5 36 -1 36.5 0 37.5 C 1 36.5 3.5 36 7 38.5", S(v("top2"), 0.8)) +
      path(PELVIS_FRONT, F(v("short"))) + path("M -11.7 -3 C -6 -6.6 6 -6.6 11.7 -3 L 11.9 -1 C 6 -4.4 -6 -4.4 -11.9 -1 Z", Fn(v("stripe")))
    : path(TORSO_SIDE, F(v("top"))) +
      path("M 7.2 5 C 5.6 13 6 21 8.6 30 C 10 36 10.2 43 7 47.6 C 6 48.8 4.6 49.6 3 50 C 5.6 45 6 38 4.4 30 C 2.8 21 2.6 13 3.6 5.2 Z", Fn(v("top2"))) +
      path("M -9.6 40 C -8.8 44 -7 46.6 -4.6 47.6", S(v("top3"), 1.4)) +
      path(PELVIS_SIDE, F(v("short"))) + path("M -0.8 12 L 0.8 12 L 0.8 -7.4 L -0.8 -7.4 Z", Fn(v("stripe"))),
  /** Сар бо сарбанд (y: 0 = гардан, рӯй ба −x дар намои паҳлу) */
  head: (front: boolean, face = (x: string) => x) => {
    let s = path(limbD(8.5, front ? 4.2 : 3.9, front ? 3.9 : 3.6), F(v("skin2")));
    if (front) {
      s += path(EARS, F(v("skin2"))) + path(ellD(0, 14, 8, 9.4), F(v("skin"))) +
        path("M -7.9 11 C -6.8 6.8 -3.6 4.7 0 4.7 C 3.6 4.7 6.8 6.8 7.9 11 C 6 9 4 8.2 0 8.4 C -4 8.2 -6 9 -7.9 11 Z", Fn(v("skin2"), 0.45)) +
        path("M -8.4 15.4 C -9.2 22 -4.5 24.9 0 24.9 C 4.5 24.9 9.2 22 8.4 15.4 C 6 19.6 -6 19.6 -8.4 15.4 Z", Fn(v("hair"))) +
        face(path(ellD(-3, 15, 2.1, 2.5), "fill:#fff") + path(ellD(3, 15, 2.1, 2.5), "fill:#fff") +
        path(circD(-2.6, 14.8, 1.05), Fn(v("eye"))) + path(circD(2.6, 14.8, 1.05), Fn(v("eye"))) +
        path("M -5.2 17.6 L -1.2 18.4 M 5.2 17.6 L 1.2 18.4", S(v("hair"), 1.3)) +
        path("M -1.8 9 C -0.6 8.2 0.6 8.2 1.8 9", S(v("skin2"), 0.8))) +
        path("M -8.3 17 L 8.3 17 L 7.5 20.2 L -7.5 20.2 Z", F(v("band"))) + path("M -8.1 18.2 L 8.1 18.2 L 7.9 19 L -7.9 19 Z", Fn(v("top")));
    } else {
      s += path(ellD(0.6, 14, 8.2, 9.4), F(v("skin"))) + path("M -7.5 12 L -10.3 14.6 L -7.3 16 Z", F(v("skin"))) +
        path("M 8.8 12 C 9 7.4 6 4.8 2 4.6 C 4 7 4.4 10 3.6 13 Z", Fn(v("skin2"), 0.5)) +
        path("M -6.8 10 L -4.8 9.8", S(v("skin2"), 0.8)) +
        path("M 8.6 10.5 C 9.8 19 6.5 24.9 -0.5 24.5 C -5.6 24.1 -9 20.8 -8.6 17.6 C -5 19.6 -1.2 19.4 2 17.4 C 3.6 16.4 4.4 13.6 5.4 11.4 Z", Fn(v("hair"))) +
        path(ellD(2.6, 13.6, 1.9, 2.7), F(v("skin2"))) +
        path(ellD(-4.4, 15.6, 2.1, 2.6), "fill:#fff;stroke:#111827;stroke-width:0.5") + path(circD(-5, 15.4, 1.1), Fn(v("eye"))) +
        path("M -7 18.4 L -2.6 19.2", S(v("hair"), 1.4)) +
        path("M -7.5 17 L 8.7 17 L 7.2 20.3 L -6 20.3 Z", F(v("band"))) + path("M -7.1 18.2 L 8.3 18.2 L 8 19.1 L -6.7 19.1 Z", Fn(v("top"))) +
        path("M 8.2 18.8 L 12.2 15.6 L 12.9 16.8 L 8.6 19.8 Z M 8.4 18 L 12.6 18.4 L 12.4 19.7 L 8.2 19.4 Z", F(v("band")));
    }
    return s;
  },
};

// ---------------------------------------------------------------
// Фигураи зан: ҳамон ҳаракатҳо ва буғумҳо, танҳо шакли қисмҳо дигар (мӯи баста, майкаи остиндор, леггинс).
// Қисмҳои он як бор дар FIGURE_DEFS меистанд, ва ҳар расм ба онҳо бо <use> ишора мекунад. Кадомаш намоён аст,
// CSS мегӯяд: дар дохили .fig-woman зан, дигар ҷо мард (globals.css). Расми мард тағйир наёфтааст.
// ---------------------------------------------------------------
const W_TORSO_SIDE = "M 7.8 2.5 C 5 12 4.8 20 6.8 29 C 8.2 35 8.6 42 6 46.6 C 3.4 49.8 -3.4 50 -6 47.6 C -8.2 45 -10.8 40.4 -10.6 35.6 C -10.4 30 -6.8 26.4 -6.4 19 C -6.2 13 -7.2 7.5 -8 2.5 Z";
const W_PELVIS_SIDE = "M -7.8 12 L 7.6 12 C 9.8 7 11 1.5 9.4 -2.8 C 6.2 -8.6 -5 -8 -8.4 -2.2 C -9 2 -8.4 7 -7.8 12 Z";
const W_TORSO_FRONT = "M -12 2.5 C -9.2 11 -8 19 -10 28 C -11.6 35 -15.4 40.5 -15.4 44.5 C -15.4 48 -12 49 -7.6 48.4 L 7.6 48.4 C 12 49 15.4 48 15.4 44.5 C 15.4 40.5 11.6 35 10 28 C 8 19 9.2 11 12 2.5 Z";
const W_PELVIS_FRONT = "M -12 11 L 12 11 C 13 6 13.8 1.5 12.8 -3 C 7 -6.8 -7 -6.8 -12.8 -3 C -13.8 1.5 -13 6 -12 11 Z";
const W_SLEEVE = 13.5;

const womanPart = {
  upperArm: (p: Part) => {
    const d = limbD(L.upper, 4.7, 3.5, { front: 0.6, back: 0.6 });
    return cel(p, d, limbD(L.upper, 3.8, 2.8, { front: 0.6, back: 0.4 }), 0.6) +
      path(limbD(W_SLEEVE, 5.3, 5.2, { front: 0.5, back: 0.5, flat: true }), F(c(p, "top"))) +
      path(bandD(W_SLEEVE - 2, W_SLEEVE, 5.2, 5.2), Fn(v("top2"))) + ht(p, d);
  },
  shoulder: (p: Part) => path(ellD(0, 1.6, 5.2, 4.6), Fn(c(p, "top"))),
  foreArm: (p: Part) => {
    const d = limbD(L.fore, 3.7, 2.5, { front: 0.4, back: 0.7, at: 0.25 });
    return cel(p, d, limbD(L.fore, 3.0, 1.9, { front: 0.4, back: 0.4, at: 0.25 }), 0.5) + path(bandD(18.6, 21, 3.1, 2.95), F(v("band"))) + ht(p, d);
  },
  elbow: (p: Part) => path(circD(p.front ? 0 : 0.4, 0.4, 2.7), Fn(c(p, "skin"))),
  hand: (p: Part) => path(circD(0, 1.2, 3.3), F(c(p, "skin2"))) + path(circD(p.front ? 0 : 0.5, 0.9, 2.6), Fn(c(p, "skin"))),
  thigh: (p: Part) => {
    const d = limbD(L.thigh, 8.5, 4.9, { front: p.front ? 1.1 : 1.3, back: p.front ? 1.1 : 1.3, at: 0.36 });
    return path(d, F(c(p, "short"))) + (p.front ? "" : path(bandD(-4, L.thigh, 0.7, 0.7), Fn(v("top")))) + ht(p, d);
  },
  knee: (p: Part) => path(circD(p.front ? 0 : 0.3, 0.4, 4.4), Fn(c(p, "short"))) + (p.front ? "" : path(bandD(-4, 4.4, 0.7, 0.7), Fn(v("top")))),
  shin: (p: Part) => {
    const d = limbD(L.shin, 4.9, 2.8, { front: p.front ? 1.1 : 0.3, back: p.front ? 1.1 : 1.9, at: 0.3 });
    return cel(p, d, limbD(L.shin, 4, 2.2, { back: 1.4, at: 0.3 }), 0.5) +
      path(limbD(25, 4.9, 3.5, { front: p.front ? 1.1 : 0.3, back: p.front ? 1.1 : 2, at: 0.36, flat: true }), F(c(p, "short"))) +
      (p.front ? "" : path(bandD(0, 25, 0.7, 0.7), Fn(v("top")))) + path(bandD(29.4, 32.6, 3.2, 3.2), F(c(p, "sock"))) + ht(p, d);
  },
  torso: (front: boolean) => front
    ? path(W_PELVIS_FRONT, F(v("short"))) + path(W_TORSO_FRONT, F(v("top"))) +
      path("M -4.8 48.6 C -4 44.4 4 44.4 4.8 48.6 Z", F(v("skin"))) +
      path("M -12 2.5 C -9.6 10 -8.6 18 -10 26 C -7.4 22 -7.4 10 -8 2.5 Z M 12 2.5 C 9.6 10 8.6 18 10 26 C 7.4 22 7.4 10 8 2.5 Z", Fn(v("top2"))) +
      path("M -9.6 32 C -7 29.6 -3 30 -1.2 32.4 M 9.6 32 C 7 29.6 3 30 1.2 32.4", S(v("top2"), 0.9)) +
      path("M -12 2.5 L 12 2.5 L 11.4 4.6 L -11.4 4.6 Z", Fn(v("top2")))
    : path(W_PELVIS_SIDE, F(v("short"))) + path(W_TORSO_SIDE, F(v("top"))) +
      path("M 7.8 2.5 C 5 12 4.8 20 6.8 29 C 8.2 35 8.6 42 6 46.6 C 5 47.8 4 48.4 2.8 48.8 C 5 43 5 36 3.4 29 C 1.8 20 2 12 4 2.5 Z", Fn(v("top2"))) +
      path("M -10 33.6 C -8.6 31 -6.6 30 -4.2 30.4", S(v("top2"), 0.9)) + path("M -8 2.5 L 7.8 2.5 L 7.2 4.6 L -7.6 4.6 Z", Fn(v("top2"))),
  head: (front: boolean, face = (x: string) => x) => {
    const neck = path(limbD(8.5, 3.4, 3.1), F(v("skin2")));
    const lash = `;stroke:${v("ink")}`;
    if (front) return path("M 4 20 C 11.5 21 14.4 14 12.6 6.4 C 12 3.4 9.6 2.6 9.2 5 C 9.8 10 8.4 14 5 16 Z", F(v("hair"))) + neck +
      path(ellD(0, 14, 7.5, 9.2), F(v("skin"))) +
      path("M -7.8 11.4 C -10.4 21 -5.4 25.6 0 25.6 C 5.4 25.6 10.4 21 7.8 11.4 C 7.4 16 4.4 19.2 -1.6 20 C -5 19.4 -7.2 16 -7.8 11.4 Z", F(v("hair"))) +
      face(path(ellD(-3, 13.6, 1.9, 2.4), "fill:#fff") + path(ellD(3, 13.6, 1.9, 2.4), "fill:#fff") +
      path(circD(-2.7, 13.4, 1.15), Fn(v("eye"))) + path(circD(2.7, 13.4, 1.15), Fn(v("eye"))) +
      path("M -5.6 14.8 C -4.4 16.4 -2 16.4 -1 15 M 5.6 14.8 C 4.4 16.4 2 16.4 1 15", `fill:none;stroke-width:1;stroke-linecap:round${lash}`) +
      path("M -1.9 8.6 C -0.6 7.6 0.6 7.6 1.9 8.6", S("#c2514f", 1.2))) +
      path("M -7.9 17.6 C -4 20.6 4 20.6 7.9 17.6 L 7.4 20.2 C 4 23 -4 23 -7.4 20.2 Z", F(v("band")));
    return path("M 7.2 21 C 14 23.4 17.6 17 16 9.4 C 15.4 5.6 13.4 1.6 11.4 2.6 C 11.6 7.4 12.4 12 7.6 15.6 Z", F(v("hair"))) + neck +
      path(ellD(0.4, 14, 7.8, 9.2), F(v("skin"))) + path("M -7 11.8 L -9.2 13.6 L -6.9 15 Z", F(v("skin"))) +
      path("M -5.8 18.4 C -4 25 4.4 26 7.8 21.2 C 10.6 17 9.4 10.4 6 7.4 C 5.6 10.6 4.6 13 3.4 15 C 0.4 18.8 -2.6 19 -5.8 18.4 Z", F(v("hair"))) +
      path(ellD(2.4, 12.6, 1.6, 2.3), F(v("skin2"))) +
      path(ellD(-4.2, 14.2, 1.9, 2.4), "fill:#fff;stroke:#111827;stroke-width:0.4") + path(circD(-4.8, 14, 1.15), Fn(v("eye"))) +
      path("M -6.6 15.8 C -5 17.4 -3 17 -2 15.4", `fill:none;stroke-width:1;stroke-linecap:round${lash}`) +
      path("M -6.8 9 L -4.6 8.8", S("#c2514f", 1.2)) +
      path("M -6.4 18 L 8.8 17.6 L 8 20.6 L -5.2 20.8 Z", F(v("band"))) + path(circD(8.4, 18.6, 2), F(v("band")));
  },
};
type LimbPart = Exclude<keyof typeof womanPart, "torso" | "head">;
const LIMB_PARTS = ["upperArm", "shoulder", "foreArm", "elbow", "hand", "thigh", "knee", "shin"] as const satisfies readonly LimbPart[];
const womanId = (name: string, front: boolean, far: boolean) => `vz-w-${name}-${front ? "r" : far ? "f" : "n"}`;
const pair = (man: string, id: string) => `<g class="fm">${man}</g><use class="fw" href="#${id}"/>`;
/** Қисми узв: шакли мард ва ишора ба шакли зан */
const limb = (name: LimbPart, p: Part) => pair(part[name](p), womanId(name, p.front, p.far));
const trunk = (name: "torso" | "head", front: boolean) => pair(part[name](front), womanId(name, front, false));
const WOMAN_DEFS = [true, false].flatMap((front) => [
  ...(["torso", "head"] as const).map((n) => `<g id="${womanId(n, front, false)}">${womanPart[n](front)}</g>`),
  ...LIMB_PARTS.flatMap((n) => (front ? [false] : [false, true]).map((far) => `<g id="${womanId(n, front, far)}">${womanPart[n]({ front, far, side: "N" })}</g>`)),
]).join("");

/** Филтри стикер (канори сафед ва соя) ва нуқтаҳои комикс — як бор дар саҳифа (дар layout) */
export const FIGURE_DEFS =
  `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>` +
  `<filter id="vz-fig-stk" x="-15%" y="-15%" width="130%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="d"/><feFlood flood-color="#ffffff"/><feComposite in2="d" operator="in" result="w"/><feOffset in="d" dx="1.6" dy="2.2" result="so"/><feFlood flood-color="#0f172a" flood-opacity="0.28"/><feComposite in2="so" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
  `<pattern id="vz-fig-ht" width="2.6" height="2.6" patternUnits="userSpaceOnUse"><circle cx="1.3" cy="1.3" r="0.62" fill="#0f172a" opacity="0.32"/></pattern>` +
  WOMAN_DEFS + `</defs></svg>`;

type Mode = { animate: true } | { animate: false; frame: number };

/** Барои санҷиш: ҷойи ҳамаи буғумҳо дар ҳамаи лаҳзаҳои ҳаракат (y-и поёни буғум, бо ғафсии он) */
export function figureTrack(fig: Figure): { pose: Pose; low: number }[] {
  return build(fig).samples.map(({ pose }) => ({ pose, low: Math.max(...JOINTS.map((j) => pose[j][1] + R[j])) }));
}

/** Барои санҷиш: як кадри алоҳида */
export function renderFrame(fig: Figure, frame: number): string {
  return renderBody(build(fig), { animate: false, frame });
}

export function renderFigure(fig: Figure): string {
  return renderBody(build(fig), { animate: true });
}

/** Саҳнаи саҳифаи аввал: одамча дар ҳама машқ як андоза ва пойҳояш дар як ҷо, канори поён = замин */
export const STAGE = { w: 176, h: 147 };
export function renderStage(fig: Figure, still = false): string {
  const ctx = build(fig);
  const { aN, aF } = ctx.keys[0].pose;
  const cx = (aN[0] + aF[0]) / 2 + (ctx.front ? 0 : 3);
  const floor = VIEW.ground + (ctx.front ? 5.5 : 3);
  const svg = still ? renderStatic(fig) : renderBody(ctx, { animate: true });
  return svg.replace(/viewBox="[^"]*"/, `viewBox="${fmt(cx - STAGE.w / 2)} ${fmt(floor - STAGE.h)} ${STAGE.w} ${STAGE.h}" overflow="visible"`);
}

/** Барои ҳолати «ҳаракат кам» (reduced motion): кадри охир, кадри аввал хира дар паси он */
export function renderStatic(fig: Figure): string {
  const ctx = build(fig);
  if (ctx.n < 2 || fig.hold) return renderBody(ctx, { animate: false, frame: 0 });
  const ghost = renderBody(ctx, { animate: false, frame: 0 }, true);
  const last = fig.frames.length > 2 ? Math.floor(fig.frames.length / 2) : 1;
  return renderBody(ctx, { animate: false, frame: last }, false, `<g opacity="0.22">${ghost}</g>`);
}

function renderBody(ctx: Ctx, mode: Mode, inner = false, under = ""): string {
  const { fig, front } = ctx;
  const animate = mode.animate && ctx.samples.length > 1;
  const key = ctx.keys[mode.animate ? 0 : mode.frame];
  const dur = `${fig.dur ?? 1.7 * ctx.n}s`;
  const kt = ctx.samples.map((s) => s.t.toFixed(3)).join(";");
  const mir = (a: number) => (front ? -a : a);
  const anim = (attr: string, type: string | null, vals: string[]) =>
    `<${type ? "animateTransform" : "animate"} attributeName="${attr}"${type ? ` type="${type}"` : ""} values="${vals.join(";")}" keyTimes="${kt}" dur="${dur}" repeatCount="indefinite"/>`;

  /** Гардиш (ба SVG: -кунҷ) */
  const rot = (get: (f: Frame) => number, content: string) => {
    if (!animate) return `<g transform="rotate(${fmt(-get(key.frame))})">${content}</g>`;
    const vals = ctx.samples.map((s) => get(s.frame));
    const still = vals.every((v) => Math.abs(v - vals[0]) < 0.05);
    return `<g transform="rotate(${fmt(-vals[0])})">${still ? "" : anim("transform", "rotate", vals.map((v) => fmt(-v)))}${content}</g>`;
  };
  const series = (get: (p: Pose) => P) => (animate ? ctx.samples.map((s) => get(s.pose)) : [get(key.pose)]);
  const isStill = (vals: P[]) => vals.every((v) => Math.abs(v[0] - vals[0][0]) < 0.05 && Math.abs(v[1] - vals[0][1]) < 0.05);
  const move = (get: (p: Pose) => P, content: string) => {
    const vals = series(get);
    const el = isStill(vals) ? "" : anim("transform", "translate", vals.map((v) => `${fmt(v[0])} ${fmt(v[1])}`));
    return `<g transform="translate(${fmt(vals[0][0])} ${fmt(vals[0][1])})">${el}${content}</g>`;
  };
  /** Хат байни ду нуқтаи ҳаракаткунанда */
  const link = (a: (p: Pose) => P, b: (p: Pose) => P, color: string, w: number) => {
    const end = (get: (p: Pose) => P, n: "1" | "2") => {
      const vals = series(get);
      const el = isStill(vals) ? "" : anim(`x${n}`, null, vals.map((v) => fmt(v[0]))) + anim(`y${n}`, null, vals.map((v) => fmt(v[1])));
      return { attrs: `x${n}="${fmt(vals[0][0])}" y${n}="${fmt(vals[0][1])}"`, el };
    };
    const p = end(a, "1"), q = end(b, "2");
    return `<line ${p.attrs} ${q.attrs} ${sk(color, w)}>${p.el}${q.el}</line>`;
  };

  /** Роҳи худи ашё (тӯб): нуқта барои ҳар кадр, байни онҳо бо ҳамон ритми ҳаракат */
  const track = (pts: P[], content: string) => {
    if (!animate) return `<g transform="translate(${fmt(pts[mode.animate ? 0 : mode.frame][0])} ${fmt(pts[mode.animate ? 0 : mode.frame][1])})">${content}</g>`;
    const vals = ctx.samples.map((_, i) => {
      const a = pts[Math.floor(i / STEPS) % ctx.n], b = pts[(Math.floor(i / STEPS) + 1) % ctx.n], k = ease((i % STEPS) / STEPS);
      return `${fmt(lerp(a[0], b[0], k))} ${fmt(lerp(a[1], b[1], k))}`;
    });
    return `<g transform="translate(${vals[0]})">${anim("transform", "translate", vals)}${content}</g>`;
  };

  const props = fig.props ?? [];
  const ring = `<circle cx="0" cy="0" r="16" style="fill:none;stroke:${C.iron};stroke-width:6"/><circle cx="0" cy="0" r="3" ${fl(C.iron)}/>`;
  const hand = (side: "N" | "F") => {
    let s = "";
    for (const pr of props) {
      if (pr.t === "db" && (pr.at === side || pr.at === "both")) {
        const look = pr.look ?? (front ? "front" : "plate");
        if (look === "plate") s += `<circle cx="0" cy="1" r="7.5" ${fl(C.iron)}/><circle cx="0" cy="1" r="4.6" style="fill:none;stroke:${C.acc};stroke-width:1.4"/><circle cx="0" cy="1" r="1.8" ${fl(C.bg)}/>`;
        else if (look === "rod") s += `<rect x="-2" y="-9" width="4" height="20" rx="2" ${fl(C.eq)}/><rect x="-7.5" y="-13" width="15" height="6.5" rx="2.4" ${fl(C.iron)}/><rect x="-7.5" y="7.5" width="15" height="6.5" rx="2.4" ${fl(C.iron)}/>`;
        else s += `<rect x="-11" y="-1.5" width="22" height="4" rx="2" ${fl(C.eq)}/><rect x="-14" y="-5.5" width="7" height="12" rx="2.4" ${fl(C.iron)}/><rect x="7" y="-5.5" width="7" height="12" rx="2.4" ${fl(C.iron)}/>`;
      }
      if (pr.t === "plate" && pr.at === "wN" && side === "N") s += ring;
      if (side === "N" && pr.t === "racket") s += gearInHand(pr, C);
      if (pr.t === "kettlebell" && side === "N") s += `<ellipse cx="0" cy="5.5" rx="5.6" ry="5.4" style="fill:none;stroke:${C.iron};stroke-width:3"/><circle cx="0" cy="16" r="9" ${fl(C.iron)}/><circle cx="0" cy="16" r="4.4" style="fill:none;stroke:${C.acc};stroke-width:1.6"/>`;
    }
    return s;
  };

  // Дарозии намоёни узв: агар ягон кадр «len» надошта бошад, расм айнан мисли пештара мемонад
  const lens = (l: LimbKey, i: 0 | 1) => (animate ? ctx.samples.map((x) => lenOf(x.frame, l, i)) : [lenOf(key.frame, l, i)]);
  const short = (l: LimbKey) => ctx.samples.some((x) => x.frame.len?.[l]);
  const same = (v: number[]) => v.every((x) => Math.abs(x - v[0]) < 0.004);
  const f2 = (x: number) => String(Math.round(x * 1000) / 1000);
  /** Худи қисми узв, кӯтоҳ карда */
  const squash = (l: LimbKey, i: 0 | 1, content: string) => {
    if (!short(l)) return content;
    const v = lens(l, i);
    return `<g transform="scale(1 ${f2(v[0])})">${same(v) ? "" : anim("transform", "scale", v.map((x) => `1 ${f2(x)}`))}${content}</g>`;
  };
  /** Қисми оянда аз нӯги узв сар мешавад */
  const tip = (l: LimbKey, i: 0 | 1, len: number, content: string) => {
    if (!short(l)) return `<g transform="translate(0 ${len})">${content}</g>`;
    const v = lens(l, i);
    return `<g transform="translate(0 ${fmt(len * v[0])})">${same(v) ? "" : anim("transform", "translate", v.map((x) => `0 ${fmt(len * x)}`))}${content}</g>`;
  };
  const wrists = ctx.samples.some((x) => x.frame.wrist !== undefined);

  const arm = (side: "N" | "F", far: boolean) => {
    const g = (f: Frame) => (side === "N" ? f.armN : f.armF);
    const m = side === "N" ? (x: number) => x : mir;
    const p: Part = { front, far, side };
    const l: LimbKey = side === "N" ? "armN" : "armF";
    const fist = limb("hand", p) + hand(side);
    // банди даст хам мешавад: каф каме дарозтар кашида мешавад, то ҳаракаташ намоён бошад
    const palm = wrists ? rot((f) => f.wrist ?? 0, path(limbD(7, 3, 3.2), F(c(p, "skin2"))) + `<g transform="translate(0 6.5)">${fist}</g>`) : fist;
    return rot((f) => m(g(f)[0]) - f.torso,
      squash(l, 0, limb("upperArm", p) + limb("shoulder", p)) +
      tip(l, 0, L.upper,
        rot((f) => m(g(f)[1]) - m(g(f)[0]), squash(l, 1, limb("foreArm", p)) + tip(l, 1, L.fore, palm)) +
        limb("elbow", p)));
  };
  const leg = (side: "N" | "F", far: boolean) => {
    const g = (f: Frame) => (side === "N" ? f.legN : f.legF);
    const m = side === "N" ? (x: number) => x : mir;
    const foot = (f: Frame) => (side === "N" ? f.footN : f.footF) ?? footAngle(g(f)[1], undefined, front);
    const p: Part = { front, far, side };
    const l: LimbKey = side === "N" ? "legN" : "legF";
    return rot((f) => m(g(f)[0]),
      squash(l, 0, limb("thigh", p)) +
      tip(l, 0, L.thigh,
        rot((f) => m(g(f)[1]) - m(g(f)[0]),
          squash(l, 1, limb("shin", p)) +
          tip(l, 1, L.shin, front ? part.foot(p) : rot((f) => foot(f) - m(g(f)[1]), part.foot(p)))) +
        limb("knee", p)));
  };

  const shX = front ? L.shW : 0;
  // тана 180° гардонида шудааст → дар фазои маҳаллии тана x чаппа аст
  const shrugs = ctx.samples.some((x) => x.frame.shrug);
  const armNode = (side: "N" | "F", far: boolean) => {
    const x = front ? (side === "N" ? -shX : shX) : 0;
    if (!shrugs) return `<g transform="translate(${x} ${L.torso})">${arm(side, far)}</g>`;
    const at = (f: Frame) => `${fmt(x - (f.shrug?.[1] ?? 0))} ${fmt(L.torso + (f.shrug?.[0] ?? 0))}`;
    return `<g transform="translate(${at(animate ? ctx.samples[0].frame : key.frame)})">${animate ? anim("transform", "translate", ctx.samples.map((q) => at(q.frame))) : ""}${arm(side, far)}</g>`;
  };
  const pack = props.some((p) => p.t === "pack") ? packOnBack(C) : "";
  const onBack = pack + (props.some((p) => p.t === "plate" && p.at === "sh") ? `<g transform="translate(9 ${L.torso - 1})"><circle cx="0" cy="0" r="13" style="fill:none;stroke:${C.iron};stroke-width:5"/><circle cx="0" cy="0" r="3" ${fl(C.iron)}/></g>` : "");
  // намо аз қафо: рӯйро мӯй мепӯшонад
  const nape = fig.fromBack ? path(ellD(0, 14.6, 8.4, 9.9), F(v("hair"))) + path("M -8.3 17 L 8.3 17 L 7.5 20.2 L -7.5 20.2 Z", F(v("band"))) : "";
  /** Чизе, ки байни кадрҳо танҳо ҷой ё андозааш тағйир меёбад */
  const shift = (type: "translate" | "scale", get: (f: Frame) => string, content: string) => {
    const vals = animate ? ctx.samples.map((x) => get(x.frame)) : [get(key.frame)];
    return `<g transform="${type}(${vals[0]})">${vals.every((x) => x === vals[0]) ? "" : anim("transform", type, vals)}${content}</g>`;
  };
  // сар ба рост/чап: танҳо чашму даҳон мелағжанд (дар фазои тана x чаппа аст)
  const face = (content: string) => shift("translate", (f) => `${fmt(-3.6 * (f.look ?? 0))} 0`, content);
  const headArt = front && ctx.samples.some((x) => x.frame.look !== undefined)
    ? `<g class="fm">${part.head(true, face)}</g><g class="fw">${womanPart.head(true, face)}</g>` : trunk("head", front);
  const headEl = rot((f) => (f.head ?? f.torso) - f.torso, `<g transform="translate(0 -1)">${headArt}${nape}</g>`);
  // пушти кӯз (гурба) ва шикам ба поён (гов): аз паси тана мебарояд
  const spine = ctx.samples.some((x) => x.frame.hump !== undefined)
    ? shift("scale", (f) => `${f2(Math.max(0.05, f.hump ?? 0))} 1`, path("M 0 3 C 23 8 24 38 2 48 Z", F(v("top2")))) +
      shift("scale", (f) => `${f2(Math.max(0.05, -(f.hump ?? 0)))} 1`, path("M 0 4 C -21 8 -21 34 0 44 Z", F(v("top")))) : "";
  const headNode = `<g transform="translate(0 ${L.torso})">${headEl}</g>`;

  // дар намои паҳлу тарафи дур торик аст; дар намои рӯ ба рӯ ҳарду якхела
  const far = !front;
  const legAt = (side: "N" | "F", isFar: boolean) => {
    if (!front) return leg(side, isFar);
    const sign = side === "N" ? 1 : -1;
    const vals = animate ? ctx.samples.map((x) => sideOff(x.frame.torso, L.hipW * sign)) : [sideOff(key.frame.torso, L.hipW * sign)];
    const el = isStill(vals) ? "" : anim("transform", "translate", vals.map((v) => `${fmt(v[0])} ${fmt(v[1])}`));
    return `<g transform="translate(${fmt(vals[0][0])} ${fmt(vals[0][1])})">${el}${leg(side, isFar)}</g>`;
  };
  const T = (content: string) => rot((f) => f.torso, content);
  // тартиб: дасти дур, пойи дур, сар, тана, пойи наздик, дасти наздик
  const body = fig.top
    ? T(headNode + spine + trunk("torso", front) + onBack) + legAt("F", far) + legAt("N", false) + T(armNode("F", far)) + T(armNode("N", false))
    : T(armNode("F", far)) + legAt("F", far) + T(headNode + spine + trunk("torso", front) + onBack) + legAt("N", false) + T(armNode("N", false));
  const root = move((p) => p.hip, body);
  // сояи зери пой
  const onRoad = props.some((p) => p.t === "road" || p.t === "stairs");
  const shadow = inner || onRoad ? "" : move((p) => [p.hip[0], VIEW.ground + 1.5], `<ellipse cx="0" cy="0" rx="34" ry="3.6" ${fl(C.shadow)}/>`);

  // ашё
  let back = "", fore = "";
  const k0 = ctx.keys[0].pose;
  const G = VIEW.ground;
  for (const pr of props) {
    switch (pr.t) {
      case "bench": {
        const xs = pr.under.map((j) => k0[j][0]);
        let x1 = Math.min(...xs) - 10, x2 = Math.max(...xs) + 10;
        const minW = pr.minW ?? 30;
        if (x2 - x1 < minW) { const c = (x1 + x2) / 2; x1 = c - minW / 2; x2 = c + minW / 2; }
        const top = ctx.propY;
        back += `<rect x="${fmt(x1)}" y="${fmt(top)}" width="${fmt(x2 - x1)}" height="7" rx="3" ${fl(C.eq)}/>` +
          `<line x1="${fmt(x1 + 7)}" y1="${fmt(top + 5)}" x2="${fmt(x1 + 7)}" y2="${G}" ${sk(C.eq, 5)}/>` +
          `<line x1="${fmt(x2 - 7)}" y1="${fmt(top + 5)}" x2="${fmt(x2 - 7)}" y2="${G}" ${sk(C.eq, 5)}/>`;
        break;
      }
      case "box": {
        const x = k0[pr.under][0] + 3 + (pr.dx ?? 0), top = ctx.propY, w = pr.w ?? 44;
        back += `<rect x="${fmt(x - w / 2)}" y="${fmt(top)}" width="${w}" height="${fmt(G - top + 1)}" rx="4" ${fl(C.eq)}/>`;
        break;
      }
      case "bar": {
        const w = k0.wN, y = pr.low ? w[1] : VIEW.bar;
        back += `<line x1="${fmt(w[0] - 45)}" y1="${fmt(y)}" x2="${fmt(w[0] + 45)}" y2="${fmt(y)}" ${sk(C.eq, 5)}/>`;
        back += pr.low
          ? `<line x1="${fmt(w[0] + 40)}" y1="${fmt(y)}" x2="${fmt(w[0] + 40)}" y2="${G}" ${sk(C.eq, 4)}/><line x1="${fmt(w[0] - 40)}" y1="${fmt(y)}" x2="${fmt(w[0] - 40)}" y2="${G}" ${sk(C.eq, 4)}/>`
          : `<line x1="${fmt(w[0] - 40)}" y1="${fmt(y)}" x2="${fmt(w[0] - 40)}" y2="${fmt(y - 8)}" ${sk(C.eq, 4)}/><line x1="${fmt(w[0] + 40)}" y1="${fmt(y)}" x2="${fmt(w[0] + 40)}" y2="${fmt(y - 8)}" ${sk(C.eq, 4)}/>`;
        break;
      }
      case "wall": {
        if (pr.front) {
          // девор дар пеши одам (кафҳо ба он такя мекунанд)
          const x = Math.max(k0.wN[0], k0.wF[0]) + 4;
          back += `<rect x="${fmt(x)}" y="12" width="9" height="${G - 12}" rx="2" ${fl(C.eq)}/>`;
          break;
        }
        const x = Math.min(k0.hip[0], k0.sh[0]) - 8 - (pr.gap ?? 0);
        back += `<rect x="${fmt(x - 9)}" y="12" width="9" height="${G - 12}" rx="2" ${fl(C.eq)}/>`;
        break;
      }
      case "band": {
        if (pr.from === "tN") {
          fore += link((p) => [p.aN[0] + 3, p.aN[1] + 3], (p) => p.wN, C.acc, 3);
          if (pr.both) back += link((p) => [p.aF[0] + 3, p.aF[1] + 3], (p) => p.wF, C.acc, 3);
        } else {
          const a: P = [k0.sh[0] + pr.from[0], k0.sh[1] + pr.from[1]];
          const end = pr.at ?? "wN";
          back += `<line x1="${fmt(a[0])}" y1="${fmt(a[1] - 9)}" x2="${fmt(a[0])}" y2="${fmt(a[1] + 9)}" ${sk(C.eq, 6)}/>`;
          fore += link(() => a, (p) => p[end], C.acc, 3);
          if (pr.both) back += link(() => a, (p) => p.wF, C.acc, 3);
        }
        break;
      }
      case "bandBetween":
        fore += link((p) => p.wF, (p) => p.wN, C.acc, 3.5);
        break;
      case "cable": {
        const a: P = [k0.sh[0] + pr.to[0], k0.sh[1] + pr.to[1]];
        back += `<circle cx="${fmt(a[0])}" cy="${fmt(a[1])}" r="6" style="fill:none;stroke:${C.eq};stroke-width:3"/>`;
        const end = pr.at ?? "wN";
        back += link(() => a, (p) => p[end], C.eq, 2);
        if (pr.both) {
          // ду блок аз ду тараф (намои рӯ ба рӯ)
          const b: P = [k0.sh[0] - pr.to[0], a[1]];
          back += `<circle cx="${fmt(b[0])}" cy="${fmt(b[1])}" r="6" style="fill:none;stroke:${C.eq};stroke-width:3"/>` + link(() => b, (p) => p.wF, C.eq, 2);
        }
        break;
      }
      case "footplate": {
        const d = dir(pr.angle);
        const content = `<line x1="${fmt(-d[0] * 16)}" y1="${fmt(-d[1] * 16)}" x2="${fmt(d[0] * 16)}" y2="${fmt(d[1] * 16)}" ${sk(C.eq, 6)}/>`;
        const n = dir(pr.angle + 90);
        fore += move((p) => [p.aN[0] + n[0] * 7, p.aN[1] + n[1] * 7], content);
        break;
      }
      case "seat": {
        const p = k0[pr.under];
        const top = p[1] + R[pr.under];
        back += `<rect x="${fmt(p[0] - 16)}" y="${fmt(top)}" width="36" height="7" rx="3" ${fl(C.eq)}/>` +
          `<line x1="${fmt(p[0] + 2)}" y1="${fmt(top + 5)}" x2="${fmt(p[0] + 2)}" y2="${G}" ${sk(C.eq, 5)}/>`;
        if (pr.back !== undefined) {
          const d = dir(pr.back);
          const s: P = [p[0] - 10, top - 2];
          back += `<line x1="${fmt(s[0])}" y1="${fmt(s[1])}" x2="${fmt(s[0] + d[0] * 52)}" y2="${fmt(s[1] + d[1] * 52)}" ${sk(C.eq, 7)}/>`;
        }
        break;
      }
      case "bike": {
        const h = k0.hip, w = k0.wN;
        const crank: P = [h[0] + 16, G - 30];
        back += `<line x1="${fmt(h[0] - 9)}" y1="${fmt(h[1] + 7)}" x2="${fmt(h[0] + 9)}" y2="${fmt(h[1] + 7)}" ${sk(C.eq, 6)}/>` +
          `<line x1="${fmt(h[0])}" y1="${fmt(h[1] + 8)}" x2="${fmt(crank[0])}" y2="${fmt(crank[1])}" ${sk(C.eq, 5)}/>` +
          `<line x1="${fmt(crank[0])}" y1="${fmt(crank[1])}" x2="${fmt(w[0] + 2)}" y2="${fmt(w[1] + 4)}" ${sk(C.eq, 5)}/>` +
          `<line x1="${fmt(crank[0] - 34)}" y1="${G - 1}" x2="${fmt(crank[0] + 36)}" y2="${G - 1}" ${sk(C.eq, 6)}/>` +
          `<line x1="${fmt(crank[0])}" y1="${fmt(crank[1])}" x2="${fmt(crank[0])}" y2="${G}" ${sk(C.eq, 5)}/>` +
          `<circle cx="${fmt(crank[0])}" cy="${fmt(crank[1])}" r="12" style="fill:none;stroke:${C.eq};stroke-width:4"/>`;
        break;
      }
      case "treadmill": {
        const a = k0.aN, w = k0.wN;
        const x1 = a[0] - 62, x2 = a[0] + 58;
        back += `<line x1="${fmt(x1)}" y1="${pr.flat ? G + 1 : G - 4}" x2="${fmt(x2)}" y2="${pr.flat ? G + 1 : G - 16}" ${sk(C.eq, 7)}/>` +
          `<line x1="${fmt(x2 - 2)}" y1="${G - 16}" x2="${fmt(x2 + 4)}" y2="${fmt(w[1] - 4)}" ${sk(C.eq, 5)}/>` +
          `<line x1="${fmt(x2 + 4)}" y1="${fmt(w[1] - 4)}" x2="${fmt(x2 - 22)}" y2="${fmt(w[1] - 4)}" ${sk(C.eq, 4)}/>`;
        break;
      }
      case "rope": {
        // аз даст ба даст: гоҳ зери пой, гоҳ болои сар
        const head = Math.min(...ctx.keys.map((k) => k.pose.head[1])) - 24, feet = G + 1;
        const at = (s: { t: number; pose: Pose }) => {
          const a = s.pose.wN, b = s.pose.wF, y = (feet + head) / 2 + ((feet - head) / 2) * Math.cos(2 * Math.PI * s.t);
          const c = (y - 0.25 * a[1]) / 0.75;
          return `M ${fmt(a[0])} ${fmt(a[1])} C ${fmt(a[0] - 26)} ${fmt(c)} ${fmt(b[0] + 26)} ${fmt(c)} ${fmt(b[0])} ${fmt(b[1])}`;
        };
        const all = animate ? ctx.samples.map(at) : [at({ t: (mode.animate ? 0 : mode.frame) / ctx.n, pose: key.pose })];
        back += `<path d="${all[0]}" style="fill:none;stroke:${C.iron};stroke-width:2.6" stroke-linecap="round">${animate ? anim("d", null, all) : ""}</path>`;
        break;
      }
      case "stairs": {
        const [a, b] = [ctx.keys[0].pose, ctx.keys[Math.floor(ctx.n / 2)].pose];
        const w = a.aN[0] - b.aN[0], h = b.aN[1] - a.aN[1]; // як зина
        const x0 = a.aN[0] - 11, y0 = a.aN[1] + 4.8;
        let d = `M ${fmt(x0 - 4 * w)} ${G + 80}`;
        for (let k = -4; k <= 8; k++) d += ` L ${fmt(x0 + k * w)} ${fmt(y0 - k * h)} L ${fmt(x0 + (k + 1) * w)} ${fmt(y0 - k * h)}`;
        const steps = `<path d="${d} L ${fmt(x0 + 9 * w)} ${G + 80} Z" ${fl(C.eq)}/>`;
        // пойи такя дар зина мемонад, пас зина бо ҳамон пой ҳаракат мекунад
        const off = ctx.samples.map((s) => (s.t < 0.5
          ? [s.pose.aN[0] - a.aN[0], s.pose.aN[1] - a.aN[1]] : [s.pose.aF[0] - b.aF[0] - w, s.pose.aF[1] - b.aF[1] + h]) as P);
        off[off.length - 1] = [-2 * w, 2 * h];
        back += `<g>${animate ? anim("transform", "translate", off.map((o) => `${fmt(o[0])} ${fmt(o[1])}`)) : ""}${steps}</g>`;
        break;
      }
      case "road": {
        const x = k0.hip[0], k = Math.tan(rad(pr.deg));
        const y = (px: number) => fmt(G - (px - x) * k);
        back += `<path d="M ${fmt(x - 300)} ${y(x - 300)} L ${fmt(x + 300)} ${y(x + 300)} L ${fmt(x + 300)} ${G + 120} L ${fmt(x - 300)} ${G + 120} Z" ${fl(C.eq)}/>` +
          `<line x1="${fmt(x - 300)}" y1="${fmt(G + 300 * k + 5.5)}" x2="${fmt(x + 300)}" y2="${fmt(G - 300 * k + 5.5)}" stroke-dasharray="14 16" style="stroke:${C.bg};stroke-width:2.2" stroke-linecap="round">` +
          `${animate ? `<animate attributeName="stroke-dashoffset" values="${pr.back ? "90;0" : "0;90"}" dur="${dur}" repeatCount="indefinite"/>` : ""}</line>`;
        break;
      }
      case "elliptical": {
        const x = k0.hip[0], wheel: P = [x - 40, G - 19], post: P = [x + 44, G - 4];
        const plate = (j: "aN" | "aF") => link((p) => [p[j][0] - 8, p[j][1] + 6], (p) => [p[j][0] + 17, p[j][1] + 6], C.iron, 5);
        const rail = (j: "aN" | "aF") => link((p) => [p[j][0] + 4, p[j][1] + 7], () => wheel, C.eq, 4);
        const bar = (j: "wN" | "wF") => link((p) => [p[j][0] + 1, p[j][1] - 9], () => [post[0], post[1] - 34], C.eq, 4.5);
        back += `<line x1="${fmt(x - 58)}" y1="${G - 1}" x2="${fmt(x + 56)}" y2="${G - 1}" ${sk(C.eq, 6)}/>` +
          `<line x1="${fmt(post[0])}" y1="${fmt(post[1])}" x2="${fmt(post[0] - 3)}" y2="${fmt(k0.sh[1] + 2)}" ${sk(C.eq, 6)}/>` +
          `<rect x="${fmt(post[0] - 12)}" y="${fmt(k0.sh[1] - 6)}" width="17" height="11" rx="3" ${fl(C.iron)}/>` +
          `<circle cx="${fmt(wheel[0])}" cy="${fmt(wheel[1])}" r="15" ${fl(C.iron)}/><circle cx="${fmt(wheel[0])}" cy="${fmt(wheel[1])}" r="8.5" style="fill:none;stroke:${C.acc};stroke-width:2"/>` +
          rail("aF") + plate("aF") + bar("wF");
        fore += rail("aN") + plate("aN") + bar("wN");
        break;
      }
      case "bicycle": {
        const h = k0.hip, w = k0.wN, rw = 27;
        const crank: P = [h[0] + 16, h[1] + 40], rear: P = [h[0] - 20, G - rw], frontW: P = [w[0] + 9, G - rw], seat: P = [h[0] - 3, h[1] + 9], neck: P = [w[0] - 3, w[1] + 15];
        const ln = (a: P, b: P, col: string, n: number) => `<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(b[0])}" y2="${fmt(b[1])}" ${sk(col, n)}/>`;
        const spin = animate ? `<animateTransform attributeName="transform" type="rotate" values="0;360" dur="${dur}" repeatCount="indefinite"/>` : "";
        const wheel = (c: P) => `<g transform="translate(${fmt(c[0])} ${fmt(c[1])})"><circle r="${rw - 2}" style="fill:none;stroke:${C.iron};stroke-width:4"/><g>${spin}` +
          [0, 45, 90, 135].map((q) => { const e = dir(q); return ln([-e[0] * (rw - 4), -e[1] * (rw - 4)], [e[0] * (rw - 4), e[1] * (rw - 4)], C.eq, 1.2); }).join("") + `</g><circle r="3" ${fl(C.iron)}/></g>`;
        back += wheel(rear) + wheel(frontW) + ln(rear, crank, C.acc, 4) + ln(rear, seat, C.acc, 3.4) + ln(crank, seat, C.acc, 4.4) + ln(crank, neck, C.acc, 4.8) + ln(seat, neck, C.acc, 4.4) +
          ln(neck, frontW, C.iron, 4) + ln(neck, [w[0] - 5, w[1] + 5], C.iron, 4) + ln([w[0] - 6, w[1] + 5], [w[0] + 5, w[1] + 4], C.iron, 4.4) +
          ln([seat[0] - 9, seat[1] - 1], [seat[0] + 9, seat[1] - 1], C.iron, 6) + `<circle cx="${fmt(crank[0])}" cy="${fmt(crank[1])}" r="7" style="fill:none;stroke:${C.iron};stroke-width:3"/>` +
          link(() => crank, (p) => [p.aF[0] + 4, p.aF[1] + 5], C.iron, 3);
        fore += link(() => crank, (p) => [p.aN[0] + 4, p.aN[1] + 5], C.iron, 3);
        break;
      }
      case "db": case "plate": case "kettlebell": break;
      default: {
        const g = drawGear(pr, { front, animate, G, k0, keys: ctx.keys.map((k) => k.pose), C, fmt, sk, fl, link, move, track });
        back += g.back ?? "";
        fore += g.fore ?? "";
      }
    }
  }
  if (inner) return `${back}${root}${fore}`;
  const b = bounds(ctx);
  // одам бо канори сафеди стикер (филтр дар FIGURE_DEFS)
  return `<svg viewBox="${fmt(b.x)} ${fmt(b.y)} ${fmt(b.w)} ${fmt(b.h)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${shadow}${under}${back}<g filter="url(#vz-fig-stk)">${root}</g>${fore}</svg>`;
}

/** Қуттии атрофи расм (бо ҳамаи кадрҳо ва ашё), то расм дар қуттии хурд ҳам калон намояд */
function bounds(ctx: Ctx) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = VIEW.ground + 3;
  const ext = (x: number, y: number, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  const props = ctx.fig.props ?? [];
  const handR = props.some((p) => p.t === "plate" && p.at === "wN") ? 19 : props.some((p) => p.t === "kettlebell") ? 24 : props.some((p) => p.t === "db") ? 13 : 0;
  for (const smp of ctx.samples) {
    for (const j of JOINTS) ext(smp.pose[j][0], smp.pose[j][1], j === "wN" || j === "wF" ? Math.max(R[j], handR) : R[j] + 1);
  }
  const k0 = ctx.keys[0].pose, G = VIEW.ground;
  for (const pr of props) {
    switch (pr.t) {
      case "plate": if (pr.at === "sh") for (const smp of ctx.samples) ext(smp.pose.sh[0], smp.pose.sh[1], 22); break;
      case "bench": { const xs = pr.under.map((j) => k0[j][0]); const c = (Math.min(...xs) + Math.max(...xs)) / 2;
        const w = Math.max(Math.max(...xs) - Math.min(...xs) + 20, pr.minW ?? 30); ext(c - w / 2, ctx.propY); ext(c + w / 2, G); break; }
      case "box": ext(k0[pr.under][0] - 19, ctx.propY); ext(k0[pr.under][0] + 25, G); break;
      case "bar": { const w = k0.wN; ext(w[0] - 48, pr.low ? w[1] : VIEW.bar - 8); ext(w[0] + 48, pr.low ? w[1] : VIEW.bar); break; }
      case "wall": ext(Math.min(k0.hip[0], k0.sh[0]) - 18 - (pr.gap ?? 0), 12); break;
      case "band": if (Array.isArray(pr.from)) ext(k0.sh[0] + pr.from[0], k0.sh[1] + pr.from[1], 10); break;
      case "cable": ext(k0.sh[0] + pr.to[0], k0.sh[1] + pr.to[1], 8); if (pr.both) ext(k0.sh[0] - pr.to[0], k0.sh[1] + pr.to[1], 8); break;
      case "footplate": for (const smp of ctx.samples) ext(smp.pose.aN[0], smp.pose.aN[1], 24); break;
      case "seat": { const p = k0[pr.under]; ext(p[0] - 18, p[1]); ext(p[0] + 22, G);
        if (pr.back !== undefined) { const d = dir(pr.back); ext(p[0] - 10 + d[0] * 56, p[1] + R[pr.under] + d[1] * 56); } break; }
      case "bike": ext(k0.hip[0] - 20, G); ext(k0.hip[0] + 55, G); break;
      case "treadmill": ext(k0.aN[0] - 66, G); ext(k0.aN[0] + 66, k0.wN[1] - 6); break;
      case "rope": ext(k0.head[0], Math.min(...ctx.keys.map((k) => k.pose.head[1])) - 26); break;
      case "elliptical": ext(k0.hip[0] - 58, G); ext(k0.hip[0] + 56, G); break;
      case "bicycle": ext(k0.hip[0] - 47, G); ext(k0.wN[0] + 36, G); break;
      case "db": case "bandBetween": case "kettlebell": case "stairs": case "road": break;
      default: gearBounds(pr, { k0, keys: ctx.keys.map((k) => k.pose), samples: ctx.samples.map((x) => x.pose), G, front: ctx.front }, ext);
    }
  }
  y1 = Math.min(y1, VIEW.ground + 4);
  if (props.some((p) => p.t === "road" || p.t === "stairs")) y1 = VIEW.ground + 9;
  const pad = 8;
  let x = x0 - pad, y = y0 - pad, w = x1 - x0 + 2 * pad, h = y1 - y0 + pad + 2;
  // таносуби 4:3, то ҳамаи расмҳо як хел андоза дошта бошанд
  if (w / h < 4 / 3) { const nw = (h * 4) / 3; x -= (nw - w) / 2; w = nw; }
  else { const nh = (w * 3) / 4; y -= nh - h; h = nh; }
  return { x, y, w, h };
}
