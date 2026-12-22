/**
 * Расми нақшавии машқ: одамчаи оддӣ (SVG), ки ҳаракатро аз ҳолати аввал то охир нишон медиҳад.
 * Ин расмҳоро худи барнома мекашад (аз интернет гирифта нашудаанд). Агар админ акс ё видео
 * бор кунад, онҳо ба ҷои ин расм нишон дода мешаванд.
 *
 * Кунҷҳо (дараҷа), ҳамаашон мутлақ: 0 = рост ба поён, 90 = ба пеш (дар экран ба рост),
 * 180 = рост ба боло, -90 = ба қафо. Тана — самти «кос → китф» (180 = рост истода).
 */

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
};

export type Prop =
  | { t: "db"; at: "N" | "F" | "both"; look?: "plate" | "rod" | "front" }
  | { t: "plate"; at: "wN" | "sh" }
  | { t: "band"; from: [number, number] | "tN"; both?: boolean }
  | { t: "bandBetween" }
  | { t: "bench"; under: JointName[]; minW?: number }
  | { t: "box"; under: JointName }
  | { t: "bar"; low?: boolean }
  | { t: "wall"; front?: boolean }
  | { t: "cable"; to: [number, number] }
  | { t: "footplate"; angle: number }
  | { t: "seat"; under: JointName; back?: number }
  | { t: "bike" }
  | { t: "treadmill" };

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
};

export const L = { torso: 46, neck: 5, headR: 9, upper: 25, fore: 23, thigh: 33, shin: 32, foot: 10, shW: 12, hipW: 7 };
export const VIEW = { w: 240, h: 180, ground: 168, bar: 10 };

type P = [number, number];
type Pose = Record<JointName, P>;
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

function fk(f: Frame, front: boolean): { pose: Pose; roots: Roots } {
  const hip: P = [0, 0];
  const sh = add(hip, f.torso, L.torso);
  const head = add(sh, f.head ?? f.torso, L.neck + L.headR);
  const m = (a: number) => (front ? -a : a);
  const so = sideOff(f.torso, L.shW), ho = sideOff(f.torso, L.hipW);
  const shN: P = front ? [sh[0] + so[0], sh[1] + so[1]] : sh;
  const shF: P = front ? [sh[0] - so[0], sh[1] - so[1]] : sh;
  const hipN: P = front ? ho : hip;
  const hipF: P = front ? [-ho[0], -ho[1]] : hip;
  const eN = add(shN, f.armN[0], L.upper), wN = add(eN, f.armN[1], L.fore);
  const eF = add(shF, m(f.armF[0]), L.upper), wF = add(eF, m(f.armF[1]), L.fore);
  const kN = add(hipN, f.legN[0], L.thigh), aN = add(kN, f.legN[1], L.shin);
  const kF = add(hipF, m(f.legF[0]), L.thigh), aF = add(kF, m(f.legF[1]), L.shin);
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
  return {
    torso: lerp(a.torso, b.torso, k), head: lerp(a.head ?? a.torso, b.head ?? b.torso, k),
    armN: ml(a.armN, b.armN), armF: ml(a.armF, b.armF), legN: ml(a.legN, b.legN), legF: ml(a.legF, b.legF),
    footN: lerp(footAngle(a.legN[1], a.footN, front), footAngle(b.legN[1], b.footN, front), k),
    footF: lerp(footAngle(a.legF[1], a.footF, front), footAngle(b.legF[1], b.footF, front), k),
    reach: lerpReach(a.reach, b.reach, k),
  };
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
    const sol = isArm ? ik(root, target, L.upper, L.fore, worldHint) : ik(root, target, L.thigh, L.shin, worldHint);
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
      for (let q = 1; q < STEPS; q++) {
        const k = ease(q / STEPS);
        const f = lerpFrame(keys[i].frame, keys[j].frame, k, front);
        const lift = lerp(fig.frames[i].lift ?? 0, fig.frames[j].lift ?? 0, k);
        const s = solve(front, f, { joint: J, ref: keys[i].pose[J][0] }, (p, e) =>
          lerp(groundOff(p, ruleOf(i), e, propY, 0), groundOff(p, ruleOf(j), e, propY, 0), k) - lift, keep);
        samples.push({ t: t0 + hold + (seg - hold) * (q / STEPS), frame: s.frame, pose: s.pose });
      }
    }
    samples.push({ t: 1, frame: keys[0].frame, pose: keys[0].pose });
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
const C = { body: "var(--fig-body)", far: "var(--fig-far)", eq: "var(--fig-eq)", acc: "var(--fig-acc)", floor: "var(--fig-floor)", bg: "var(--fig-bg)", iron: "var(--fig-iron)", shadow: "var(--fig-shadow)" };

/** Рангҳои одам: тарафи наздик ва дур (дур — каме торик, то чуқурӣ намояд) */
type Look = { skin: string; skin2: string; shirt: string; pants: string; shoe: string; sole: string; hair: string };
const NEAR: Look = { skin: "var(--fig-skin)", skin2: "var(--fig-skin-2)", shirt: "var(--fig-shirt)", pants: "var(--fig-pants)", shoe: "var(--fig-shoe)", sole: "var(--fig-sole)", hair: "var(--fig-hair)" };
const FAR: Look = { skin: "var(--fig-skin-2)", skin2: "var(--fig-skin-2)", shirt: "var(--fig-shirt-2)", pants: "var(--fig-pants-2)", shoe: "var(--fig-shoe-2)", sole: "var(--fig-sole)", hair: "var(--fig-hair)" };
const fmt = (v: number) => String(Math.round(v * 10) / 10);
const sk = (color: string, w: number) => `style="stroke:${color};stroke-width:${w}" stroke-linecap="round"`;
const fl = (color: string) => `style="fill:${color}"`;

/**
 * Шакли узв (дар фазои маҳаллӣ: аз 0 то len бо самти +y). r0/r1 — ғафсии ибтидо ва охир,
 * front/back — барҷастагии мушак (+x = пеш, вақте узв ба поён овезон аст), at — ҷойи барҷастагӣ.
 * flat — охири ҳамвор (барои остин ва шортик).
 */
function limb(len: number, r0: number, r1: number, fill: string, o: { front?: number; back?: number; at?: number; flat?: boolean } = {}) {
  const at = o.at ?? 0.45, mid = (r0 + r1) / 2, yc = fmt(len * at * 1.1);
  const cR = fmt(mid + 2 * (o.front ?? 0)), cL = fmt(-(mid + 2 * (o.back ?? 0)));
  const end = o.flat ? `L ${fmt(-r1)} ${fmt(len)}` : `A ${fmt(r1)} ${fmt(r1)} 0 0 1 ${fmt(-r1)} ${fmt(len)}`;
  return `<path d="M ${fmt(r0)} 0 Q ${cR} ${yc} ${fmt(r1)} ${fmt(len)} ${end} Q ${cL} ${yc} ${fmt(-r0)} 0 A ${fmt(r0)} ${fmt(r0)} 0 0 1 ${fmt(r0)} 0 Z" ${fl(fill)}/>`;
}

/** Ғафсии узв дар нуқтаи k (0..1) — барои остин ва шортик */
const rAt = (r0: number, r1: number, k: number) => r0 + (r1 - r0) * k;

// Тана (y: 0 = кос, 46 = китф). Дар намои паҳлу пеш = −x.
const TORSO_SIDE = "M 7 6 C 5 14 5 22 7.5 32 C 8.8 38 9 44 6 47.5 C 3.5 50 -3.5 50.5 -6.5 48 C -10 45.5 -11 38 -10 31 C -9 25 -7.8 18 -7.6 8 Z";
const SHORTS_SIDE = "M -8 11 L 7.4 11 C 7.8 6 8.6 2 7.6 -2 C 5 -7.5 -5 -7.5 -8.2 -2 C -8.8 2 -8.4 6 -8 11 Z";
const TORSO_FRONT = "M -10.5 6 C -9.5 14 -9.8 22 -12 33 C -13.5 39 -16 41.5 -16 45 C -16 48.5 -12 49.5 -8 48.5 L 8 48.5 C 12 49.5 16 48.5 16 45 C 16 41.5 13.5 39 12 33 C 9.8 22 9.5 14 10.5 6 Z";
const SHORTS_FRONT = "M -11.5 11 L 11.5 11 C 12 6 12.6 1.5 11.6 -3 C 6 -6.5 -6 -6.5 -11.6 -3 C -12.6 1.5 -12 6 -11.5 11 Z";

/** Сар (y: 0 = гардан, рӯй ба −x дар намои паҳлу) */
function headSvg(front: boolean, k: Look) {
  const neck = limb(8, 3.4, 3.2, k.skin);
  if (front) {
    return neck +
      `<ellipse cx="-8" cy="14" rx="1.8" ry="2.6" ${fl(k.skin2)}/><ellipse cx="8" cy="14" rx="1.8" ry="2.6" ${fl(k.skin2)}/>` +
      `<ellipse cx="0" cy="14" rx="8" ry="9.4" ${fl(k.skin)}/>` +
      `<path d="M -8.4 15 C -9.2 22 -4.5 24.8 0 24.8 C 4.5 24.8 9.2 22 8.4 15 C 6 19.5 -6 19.5 -8.4 15 Z" ${fl(k.hair)}/>` +
      `<circle cx="-3" cy="15" r="1" ${fl(k.hair)}/><circle cx="3" cy="15" r="1" ${fl(k.hair)}/>`;
  }
  return neck +
    `<ellipse cx="0.6" cy="14" rx="8.2" ry="9.4" ${fl(k.skin)}/>` +
    `<path d="M -7.6 12.2 L -10.2 14.6 L -7.4 15.8 Z" ${fl(k.skin)}/>` +
    `<path d="M 8.6 10.5 C 9.8 19 6.5 24.8 -0.5 24.4 C -5.6 24 -9 20.8 -8.6 17.6 C -5 19.6 -1.2 19.4 2 17.4 C 3.6 16.4 4.4 13.6 5.4 11.4 Z" ${fl(k.hair)}/>` +
    `<ellipse cx="2.4" cy="13.6" rx="1.9" ry="2.7" ${fl(k.skin2)}/>` +
    `<circle cx="-4.6" cy="15.6" r="1.05" ${fl(k.hair)}/>`;
}

/** Кроссовка (y аз тағоям ба пеш, таги пой = −x) */
function shoeSvg(k: Look) {
  return `<path d="M -3.4 -3.6 L -3.4 12 C -3.4 14.2 -1 14.6 1 13.7 C 2.9 12.9 3.4 11 3.2 9 C 3.8 5 4.9 2 4.9 -1 C 4.9 -3.6 2.2 -5 -1 -4.8 C -2.6 -4.7 -3.4 -4.3 -3.4 -3.6 Z" style="fill:${k.shoe};stroke:${k.sole};stroke-width:0.7"/>` +
    `<path d="M -3.9 -4.4 L -3.9 12.6 C -3.9 14 -2.6 14.4 -2 14 L -2 -4.6 Z" ${fl(k.sole)}/>`;
}

type Mode = { animate: true } | { animate: false; frame: number };

/** Барои санҷиш: як кадри алоҳида */
export function renderFrame(fig: Figure, frame: number): string {
  return renderBody(build(fig), { animate: false, frame });
}

export function renderFigure(fig: Figure): string {
  return renderBody(build(fig), { animate: true });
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
    }
    return s;
  };

  const arm = (side: "N" | "F", k: Look) => {
    const g = (f: Frame) => (side === "N" ? f.armN : f.armF);
    const m = side === "N" ? (x: number) => x : mir;
    const sym = front ? 1 : 0;
    const upper = limb(L.upper, 5.2, 3.9, k.skin, { front: 1.3, back: sym ? 1.3 : 0.9, at: 0.4 }) +
      limb(L.upper * 0.5, 6.2, rAt(5.2, 3.9, 0.5) + 1, k.shirt, { front: 0.6, back: 0.6, flat: true });
    const fore = limb(L.fore, 3.9, 2.6, k.skin, { front: sym ? 0.8 : 0.4, back: 0.8, at: 0.25 });
    return rot((f) => m(g(f)[0]) - f.torso,
      upper +
      `<g transform="translate(0 ${L.upper})">` +
      rot((f) => m(g(f)[1]) - m(g(f)[0]), fore + `<g transform="translate(0 ${L.fore})"><circle cx="0" cy="1" r="3.4" ${fl(k.skin)}/>${hand(side)}</g>`) +
      `</g>`);
  };
  const leg = (side: "N" | "F", k: Look) => {
    const g = (f: Frame) => (side === "N" ? f.legN : f.legF);
    const m = side === "N" ? (x: number) => x : mir;
    const foot = (f: Frame) => (side === "N" ? f.footN : f.footF) ?? footAngle(g(f)[1], undefined, front);
    const sym = front;
    const thigh = limb(L.thigh, 7.4, 4.9, k.skin, { front: sym ? 1.2 : 1.8, back: sym ? 1.2 : 0.8, at: 0.4 }) +
      limb(L.thigh * 0.62, 8.3, rAt(7.4, 4.9, 0.62) + 1.2, k.pants, { front: 1.4, back: 0.8, flat: true });
    const shin = limb(L.shin, 4.9, 3, k.skin, { front: sym ? 1.6 : 0.3, back: sym ? 1.6 : 2.4, at: 0.28 });
    const out = side === "N" ? -1 : 1;
    const shoeFront = `<rect x="${out < 0 ? -7.5 : -2.5}" y="-0.5" width="10" height="6.2" rx="3" style="fill:${k.shoe};stroke:${k.sole};stroke-width:0.7"/><rect x="${out < 0 ? -7.5 : -2.5}" y="4.4" width="10" height="1.8" rx="0.9" ${fl(k.sole)}/>`;
    return rot((f) => m(g(f)[0]),
      thigh +
      `<g transform="translate(0 ${L.thigh})">` +
      rot((f) => m(g(f)[1]) - m(g(f)[0]),
        shin +
        `<g transform="translate(0 ${L.shin})">` +
        (front ? shoeFront : rot((f) => foot(f) - m(g(f)[1]), shoeSvg(k))) +
        `</g>`) +
      `</g>`);
  };

  const shX = front ? L.shW : 0;
  // тана 180° гардонида шудааст → дар фазои маҳаллии тана x чаппа аст
  const armNode = (side: "N" | "F", k: Look) =>
    `<g transform="translate(${front ? (side === "N" ? -shX : shX) : 0} ${L.torso})">${arm(side, k)}</g>`;
  const onBack = props.some((p) => p.t === "plate" && p.at === "sh") ? `<g transform="translate(9 ${L.torso - 1})"><circle cx="0" cy="0" r="13" style="fill:none;stroke:${C.iron};stroke-width:5"/><circle cx="0" cy="0" r="3" ${fl(C.iron)}/></g>` : "";
  const headEl = rot((f) => (f.head ?? f.torso) - f.torso, `<g transform="translate(0 -1)">${headSvg(front, NEAR)}</g>`);
  const torsoInner =
    (front
      ? `<path d="${TORSO_FRONT}" ${fl(NEAR.shirt)}/><path d="${SHORTS_FRONT}" ${fl(NEAR.pants)}/>`
      : `<path d="${TORSO_SIDE}" ${fl(NEAR.shirt)}/><path d="${SHORTS_SIDE}" ${fl(NEAR.pants)}/>`);
  const headNode = `<g transform="translate(0 ${L.torso})">${headEl}</g>`;

  const farLook = front ? NEAR : FAR;
  const legAt = (side: "N" | "F", k: Look) => {
    if (!front) return leg(side, k);
    const sign = side === "N" ? 1 : -1;
    const vals = animate ? ctx.samples.map((x) => sideOff(x.frame.torso, L.hipW * sign)) : [sideOff(key.frame.torso, L.hipW * sign)];
    const el = isStill(vals) ? "" : anim("transform", "translate", vals.map((v) => `${fmt(v[0])} ${fmt(v[1])}`));
    return `<g transform="translate(${fmt(vals[0][0])} ${fmt(vals[0][1])})">${el}${leg(side, k)}</g>`;
  };
  const T = (content: string) => rot((f) => f.torso, content);
  // тартиб: дасти дур, пойи дур, сар, тана, пойи наздик, дасти наздик
  const body = T(armNode("F", farLook)) + legAt("F", farLook) + T(headNode + torsoInner + onBack) + legAt("N", NEAR) + T(armNode("N", NEAR));
  const root = move((p) => p.hip, body);
  // сояи зери пой
  const shadow = inner ? "" : move((p) => [p.hip[0], VIEW.ground + 1.5], `<ellipse cx="0" cy="0" rx="34" ry="3.6" ${fl(C.shadow)}/>`);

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
        const x = k0[pr.under][0] + 3, top = ctx.propY;
        back += `<rect x="${fmt(x - 22)}" y="${fmt(top)}" width="44" height="${fmt(G - top + 1)}" rx="4" ${fl(C.eq)}/>`;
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
        const x = Math.min(k0.hip[0], k0.sh[0]) - 8;
        back += `<rect x="${fmt(x - 9)}" y="12" width="9" height="${G - 12}" rx="2" ${fl(C.eq)}/>`;
        break;
      }
      case "band": {
        if (pr.from === "tN") {
          fore += link((p) => [p.aN[0] + 3, p.aN[1] + 3], (p) => p.wN, C.acc, 3);
          if (pr.both) back += link((p) => [p.aF[0] + 3, p.aF[1] + 3], (p) => p.wF, C.acc, 3);
        } else {
          const a: P = [k0.sh[0] + pr.from[0], k0.sh[1] + pr.from[1]];
          back += `<line x1="${fmt(a[0])}" y1="${fmt(a[1] - 9)}" x2="${fmt(a[0])}" y2="${fmt(a[1] + 9)}" ${sk(C.eq, 6)}/>`;
          fore += link(() => a, (p) => p.wN, C.acc, 3);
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
        back += link(() => a, (p) => p.wN, C.eq, 2);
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
        back += `<line x1="${fmt(x1)}" y1="${G - 4}" x2="${fmt(x2)}" y2="${G - 16}" ${sk(C.eq, 7)}/>` +
          `<line x1="${fmt(x2 - 2)}" y1="${G - 16}" x2="${fmt(x2 + 4)}" y2="${fmt(w[1] - 4)}" ${sk(C.eq, 5)}/>` +
          `<line x1="${fmt(x2 + 4)}" y1="${fmt(w[1] - 4)}" x2="${fmt(x2 - 22)}" y2="${fmt(w[1] - 4)}" ${sk(C.eq, 4)}/>`;
        break;
      }
      default: break;
    }
  }
  if (inner) return `${back}${root}${fore}`;
  const b = bounds(ctx);
  const floor = `<line x1="${fmt(b.x + 4)}" y1="${VIEW.ground + 1.5}" x2="${fmt(b.x + b.w - 4)}" y2="${VIEW.ground + 1.5}" ${sk(C.floor, 3)}/>`;
  return `<svg viewBox="${fmt(b.x)} ${fmt(b.y)} ${fmt(b.w)} ${fmt(b.h)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${floor}${shadow}${under}${back}${root}${fore}</svg>`;
}

/** Қуттии атрофи расм (бо ҳамаи кадрҳо ва ашё), то расм дар қуттии хурд ҳам калон намояд */
function bounds(ctx: Ctx) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = VIEW.ground + 3;
  const ext = (x: number, y: number, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  const props = ctx.fig.props ?? [];
  const handR = props.some((p) => p.t === "plate" && p.at === "wN") ? 19 : props.some((p) => p.t === "db") ? 13 : 0;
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
      case "wall": ext(Math.min(k0.hip[0], k0.sh[0]) - 18, 12); break;
      case "band": if (Array.isArray(pr.from)) ext(k0.sh[0] + pr.from[0], k0.sh[1] + pr.from[1], 10); break;
      case "cable": ext(k0.sh[0] + pr.to[0], k0.sh[1] + pr.to[1], 8); break;
      case "footplate": for (const smp of ctx.samples) ext(smp.pose.aN[0], smp.pose.aN[1], 24); break;
      case "seat": { const p = k0[pr.under]; ext(p[0] - 18, p[1]); ext(p[0] + 22, G);
        if (pr.back !== undefined) { const d = dir(pr.back); ext(p[0] - 10 + d[0] * 56, p[1] + R[pr.under] + d[1] * 56); } break; }
      case "bike": ext(k0.hip[0] - 20, G); ext(k0.hip[0] + 55, G); break;
      case "treadmill": ext(k0.aN[0] - 66, G); ext(k0.aN[0] + 66, k0.wN[1] - 6); break;
      default: break;
    }
  }
  y1 = Math.min(y1, VIEW.ground + 4);
  const pad = 8;
  let x = x0 - pad, y = y0 - pad, w = x1 - x0 + 2 * pad, h = y1 - y0 + pad + 2;
  // таносуби 4:3, то ҳамаи расмҳо як хел андоза дошта бошанд
  if (w / h < 4 / 3) { const nw = (h * 4) / 3; x -= (nw - w) / 2; w = nw; }
  else { const nh = (w * 3) / 4; y -= nh - h; h = nh; }
  return { x, y, w, h };
}
