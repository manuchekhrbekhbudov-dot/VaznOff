import { arms, behindHead, both, bothL, crossed, fr, hipAt, HIPS, legs, lieSide, prone, pushTop, quad, rel, s, sit, sitFr, supine } from "./kit";
import { VIEW, type Figure, type Frame, type Limb } from "./model";
import { FIGURES } from "./poses";

/**
 * Ҳолатҳои 200 машқи нав. Одамча ҳамон аст (мард ва зан), танҳо ҳаракат ва ашё нав.
 * Қоидаҳои кунҷ — дар poses.ts ва model.ts. Дар намои рӯ ба рӯ N — тарафи рости экран, кунҷи мусбат = ба берун.
 */

const knees: Partial<Frame> = { legN: [128, 22], legF: [126, 20] };
/** Хобида ба пушт бо зонуҳои хам */
const lie = (o: Partial<Frame> = {}): Frame => ({ ...supine, ...knees, ...o });
/** Кӯпрук: кос боло, пойҳо дар ҷояшон */
const bridge = (o: Partial<Frame> = {}): Frame => ({ ...supine, torso: -55, head: -80, legN: [112, 10], legF: [110, 8], ...o });
/** Даст аз такягоҳи курсӣ, ки дар пеш аст */
const hold = arms([22, 44], 3);
/** Оҳиста: кашиш бо истодан */
const slow = { dur: 4.4, pause: 0.5 };
/** Қадами ором: як пой пеш, дигаре қафо (нисбат ба кос), пойи ҳаракаткунанда каме боло */
const GUARD = arms([34, 158], 8);
/** Роҳгардӣ дар ҷой: [пеш, қафо] барои пой ва даст */
const walk = (o: Partial<Frame>, legF: Limb, legB: Limb, armF: Limb, armB: Limb): Frame[] => [
  s({ legN: legF, legF: legB, armN: armB, armF: armF, ...o }),
  s({ legN: legB, legF: legF, armN: armF, armF: armB, ...o }),
];
/** Зонуи хам дар курсӣ, намои рӯ ба рӯ */
const seatY = hipAt(132.3);

export const MORE_FIGURES: Record<string, Figure> = {
  // ---------------- ПОЙ, бе асбоб ----------------
  chair_stand: {
    props: [{ t: "chair" }],
    frames: [
      s({ torso: 158, head: 164, ...crossed(158), ...legs([90, -10], 2) }),
      s({ ...crossed(180) }),
    ],
  },
  mini_squat: {
    props: [{ t: "chairHold" }],
    frames: [s({ ...hold }), s({ torso: 164, head: 168, ...hold, ...legs([42, -18], 2), keep: ["armN", "armF"] })],
  },
  reverse_lunge: {
    fix: "aN",
    frames: [s({ ...arms([20, 120], 3) }), s({ legN: [80, 2], legF: [-12, -84], footF: 76, ...arms([20, 120], 3) })],
  },
  side_lunge: {
    view: "front", fix: "aF", top: true,
    frames: [
      fr({ ...both([24, -128]), ...bothL([3, 3]) }),
      fr({ torso: 176, ...both([30, -128]), legN: [70, -6], legF: [49, 49] }),
    ],
  },
  split_squat: {
    fix: "hip",
    frames: [
      s({ ...arms([20, 120], 3), legN: [36, 30], legF: [-32, -38], footF: 62, reach: { legN: [36, 53], legF: [-36, 49.5] }, ground: hipAt(111.3) }),
      s({ ...arms([20, 120], 3), legN: [84, -2], legF: [-10, -84], footF: 62, reach: { legN: [36, 37], legF: [-36, 33.5] }, ground: hipAt(127.3) }),
    ],
  },
  walking_lunge: {
    fix: "hip", dur: 4, pause: 0.12,
    props: [{ t: "road", deg: 0 }],
    frames: [
      s({ legN: [80, 2], legF: [-12, -84], footF: 76, armN: [-24, 20], armF: [24, 80] }),
      s({ legN: [4, 0], legF: [20, -50], footF: 60, armN: [2, 40], armF: [0, 40] }),
      s({ legN: [-12, -84], footN: 76, legF: [80, 2], armN: [24, 80], armF: [-24, 20] }),
      s({ legN: [20, -50], footN: 60, legF: [4, 0], armN: [2, 40], armF: [0, 40] }),
    ],
  },
  sumo_squat_bw: {
    view: "front", top: true,
    frames: [
      fr({ ...both([26, -124]), ...bothL([28, 28]) }),
      fr({ ...both([26, -124]), ...bothL([70, 4]) }),
    ],
  },
  single_leg_bridge: {
    fix: "sh",
    frames: [
      { ...lie(), legF: [122, 122] },
      { ...bridge(), legF: [122, 122], keep: ["legN"] },
    ],
  },
  bridge_march: {
    fix: "sh", dur: 4.4, pause: 0.2,
    frames: [
      bridge(),
      bridge({ legN: [172, 70] }),
      bridge(),
      bridge({ legF: [172, 70] }),
    ],
  },
  donkey_kick: {
    fix: "kF",
    frames: [{ ...quad }, { ...quad, legN: [-96, -176], footN: -86 }],
  },
  fire_hydrant: {
    fix: "kF", proj: ["legN"],
    frames: [{ ...quad }, { ...quad, legN: [-20, -96], len: { legN: [0.3, 0.92] } }],
  },
  clamshell: {
    view: "front", fix: "aF", proj: ["legN"],
    props: [{ t: "mat" }],
    frames: [
      lieSide({ legN: [50, 130], legF: [-50, -130] }),
      lieSide({ legN: [118, 60], legF: [-50, -130], len: { legN: [0.86, 0.86] } }),
    ],
  },
  side_leg_raise: {
    view: "front", fix: "hip",
    frames: [lieSide({ legN: [92, 92] }), lieSide({ legN: [128, 128] })],
  },
  inner_leg_raise: {
    view: "front", fix: "hip",
    frames: [
      lieSide({ legN: [122, 14], legF: [-90, -90] }),
      lieSide({ legN: [122, 14], legF: [-104, -104] }),
    ],
  },
  standing_side_leg: {
    view: "front", fix: "aF",
    props: [{ t: "chairHold", at: "wF", flip: true }],
    frames: [
      fr({ armN: HIPS, armF: [26, 40], ...bothL([3, 3]) }),
      fr({ armN: HIPS, armF: [26, 40], legN: [34, 34], legF: [1, 1] }),
    ],
  },
  standing_back_leg: {
    fix: "aF",
    props: [{ t: "chairHold" }],
    frames: [s({ ...hold }), s({ ...hold, torso: 176, head: 178, legN: [-30, -30], keep: ["armN", "armF"] })],
  },
  standing_knee_curl: {
    fix: "aF",
    props: [{ t: "chairHold" }],
    frames: [s({ ...hold }), s({ ...hold, legN: [2, -100], footN: -10 })],
  },
  knee_extension_sit: {
    fix: "hip",
    props: [{ t: "chair" }],
    frames: [
      sit({ ...arms([-8, 40]), ground: hipAt(132.3) }),
      sit({ ...arms([-8, 40]), legN: [92, 86], ground: hipAt(132.3) }),
    ],
  },
  straight_leg_raise: {
    fix: "hip",
    frames: [
      { ...supine, legN: [91, 91], legF: [128, 22] },
      { ...supine, legN: [115, 115], legF: [128, 22] },
    ],
  },
  prone_leg_raise: {
    fix: "hip",
    frames: [
      { ...prone, ...arms([112, 40], 3) },
      { ...prone, ...arms([112, 40], 3), legN: [-108, -108] },
    ],
  },
  quad_set: {
    fix: "hip", ...slow,
    props: [{ t: "pillow", at: "kN", dx: 0, dy: 9 }, { t: "arrow", at: "kN", dx: 0, dy: -20, a: 0 }],
    frames: [
      s({ torso: 204, head: 192, ...arms([-28, -28], 3), legN: [100, 80], legF: [92, 90] }),
      s({ torso: 204, head: 192, ...arms([-28, -28], 3), legN: [92, 90], footN: 192, legF: [92, 90] }),
    ],
  },
  heel_slide: {
    fix: "hip",
    frames: [
      { ...supine, legN: [94, 94], legF: [92, 92] },
      { ...supine, legN: [132, 24], legF: [92, 92] },
    ],
  },
  single_calf_raise: {
    props: [{ t: "wall", front: true }],
    frames: [
      s({ ...arms([70, 96], 3), legF: [14, -78], footF: 0 }),
      s({ ...arms([64, 82], 3), footN: 42, legF: [14, -78], footF: 0 }),
    ],
    dur: 2.6,
  },
  seated_calf_raise: {
    fix: "hip", dur: 2.6,
    props: [{ t: "chair" }],
    frames: [
      sit({ ground: hipAt(132.3) }),
      sit({ ...legs([98, -2], 2), footN: 48, footF: 50, ...arms([28, 66]), ground: hipAt(132.3) }),
    ],
  },
  toe_raise: {
    dur: 2.6,
    props: [{ t: "chairHold" }],
    frames: [s({ ...hold }), s({ ...hold, footN: 126, footF: 124 })],
  },
  hip_hinge: {
    frames: [
      s({ ...arms([-6, 24], 3), ...legs([4, -2], 2) }),
      s({ torso: 112, head: 118, ...arms([-34, -8], 3), ...legs([18, -8], 2) }),
    ],
  },
  side_step_up: {
    view: "front", fix: "aN", proj: ["legN"],
    props: [{ t: "box", under: "aN", w: 40, dx: 2 }],
    frames: [
      fr({ armN: HIPS, armF: HIPS, legN: [30, 4], legF: [17, 17], len: { legN: [0.82, 0.7] } }),
      fr({ armN: HIPS, armF: HIPS, legN: [4, 4], legF: [12, 6], len: { legN: [1, 1] }, ground: { joint: "aN", y: "prop" } }),
    ],
  },
  step_down: {
    props: [{ t: "box", under: "aN", w: 38, dx: -7 }, { t: "wall", front: true }],
    frames: [
      s({ torso: 176, ...arms([58, 80], 3), legN: [46, -36], legF: [38, 12], footF: 118, reach: { legF: [26, 57] }, ground: hipAt(107) }),
      s({ ...arms([48, 66], 3), legN: [0, 0], legF: [16, 4], footF: 84, ground: { joint: "aN", y: "prop" } }),
    ],
  },
  wall_squat: {
    fix: "hip",
    props: [{ t: "wall" }],
    frames: [
      s({ ...arms([4, 4]), ...legs([20, 14], 2), reach: { legN: [17, 61], legF: [15, 61] }, ground: hipAt(103.3) }),
      s({ ...arms([24, 40]), ...legs([66, -20], 2), reach: { legN: [17, 41], legF: [15, 41] }, ground: hipAt(123.3) }),
    ],
  },

  // ---------------- ПОЙ, бо гантел ----------------
  step_up_db: {
    props: [{ t: "box", under: "aN" }, { t: "db", at: "both" }],
    frames: [
      s({ torso: 172, ...arms([2, 2], 0), legN: [62, -12], legF: [0, 0] }),
      s({ ...arms([2, 2], 0), legN: [0, 0], legF: [6, -20], ground: { joint: "aN", y: "prop" } }),
    ],
  },
  reverse_lunge_db: {
    fix: "aN",
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([2, 2], 0) }), s({ legN: [80, 2], legF: [-12, -84], footF: 76, ...arms([2, 2], 0) })],
  },
  bulgarian_squat: {
    fix: "hip",
    props: [{ t: "bench", under: ["tF"], minW: 40 }, { t: "db", at: "both" }],
    frames: [
      s({ torso: 176, ...arms([0, 0], 0), legN: [20, 0], legF: [-24, -96], footF: -40, reach: { legN: [14, 62], legF: [-40, 31] }, ground: hipAt(102.3) }),
      s({ torso: 168, ...arms([0, 0], 0), legN: [82, -10], legF: [-2, -120], footF: -40, reach: { legN: [14, 38], legF: [-40, 7] }, ground: hipAt(126.3) }),
    ],
  },
  calf_raise_db: {
    dur: 2.4,
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([2, 2], 0) }), s({ ...arms([2, 2], 0), footN: 45, footF: 47 })],
  },
  single_leg_rdl_db: {
    fix: "aN",
    props: [{ t: "db", at: "F" }],
    frames: [
      s({ armF: [2, 2], armN: [10, 14] }),
      s({ torso: 98, head: 104, armF: [0, 0], armN: [-20, 10], legN: [14, -8], legF: [-84, -84], footF: -10 }),
    ],
  },
  front_squat_db: {
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ ...arms([62, 186], 3) }),
      s({ torso: 154, head: 162, ...arms([58, 178], 3), ...legs([84, -26], 2) }),
    ],
  },
  hip_thrust: {
    fix: "sh",
    ground: { joint: "sh", y: "prop" },
    props: [{ t: "bench", under: ["sh"], minW: 30 }, { t: "weight", at: "hip", dx: 3, dy: -14 }],
    frames: [
      { torso: -126, head: -112, armN: [60, 100], armF: [58, 98], legN: [130, 28], legF: [128, 26], reach: { armN: [4, -10], armF: [2, -10] }, ground: { joint: "aN", y: VIEW.ground } },
      { torso: -92, head: -112, armN: [60, 100], armF: [58, 98], legN: [92, 2], legF: [90, 0], reach: { armN: [4, -10], armF: [2, -10] }, keep: ["legN", "legF"] },
    ],
  },

  // ---------------- ПОЙ, зал ----------------
  leg_extension: {
    fix: "hip", ground: hipAt(116),
    props: [{ t: "seat", under: "hip", back: -172 }, { t: "lever", at: "aN", pivot: "kN", off: 8 }],
    frames: [
      sit({ torso: 186, ...arms([-12, 30]), ...legs([90, -4], 1) }),
      sit({ torso: 186, ...arms([-12, 30]), ...legs([90, 84], 1) }),
    ],
  },
  leg_curl_lying: {
    fix: "hip", ground: hipAt(126),
    props: [{ t: "bench", under: ["sh", "hip", "kN"] }, { t: "lever", at: "aN", pivot: "kN", off: -8 }],
    frames: [
      { ...prone, ...arms([62, -52], 3) },
      { ...prone, ...arms([62, -52], 3), legN: [-90, -186], legF: [-88, -184], footN: -96, footF: -94 },
    ],
  },
  leg_curl_seated: {
    fix: "hip", ground: hipAt(114),
    props: [{ t: "seat", under: "hip", back: -172 }, { t: "lever", at: "aN", pivot: "kN", off: -9 }],
    frames: [
      sit({ torso: 186, ...arms([14, 40]), ...legs([92, 84], 1) }),
      sit({ torso: 186, ...arms([14, 40]), ...legs([92, -30], 1), footN: 60, footF: 60 }),
    ],
  },
  hip_abduction_machine: {
    view: "front", fix: "hip", top: true, proj: ["legN", "legF"],
    props: [{ t: "chair" }, { t: "kneePads" }],
    frames: [
      sitFr({ ...both([18, 6]) }),
      sitFr({ ...both([18, 6]), ...bothL([72, 6]), len: { legN: [0.86, 0.98], legF: [0.86, 0.98] } }),
    ],
  },
  barbell_deadlift: {
    props: [{ t: "plate", at: "wN" }],
    frames: [
      s({ torso: 116, head: 126, ...arms([-24, -24], 0), ...legs([72, -28], 2) }),
      s({ ...arms([5, 5], 0) }),
    ],
  },
  barbell_rdl: {
    props: [{ t: "plate", at: "wN" }],
    frames: [
      s({ ...arms([6, 6], 0) }),
      s({ torso: 110, head: 118, ...arms([-14, -14], 0), ...legs([16, -8], 1) }),
    ],
  },
  cable_kickback: {
    fix: "aF",
    props: [{ t: "post", at: "wN" }, { t: "cable", to: [70, 108], at: "aN" }],
    frames: [
      s({ torso: 172, head: 176, ...arms([56, 78], 3), legN: [6, 6] }),
      s({ torso: 172, head: 176, ...arms([56, 78], 3), legN: [-34, -34] }),
    ],
  },
  ball_leg_curl: {
    fix: "sh",
    props: [{ t: "fitball", at: "aN", dx: -2, dy: 26, r: 22 }],
    frames: [
      { ...supine, torso: -62, head: -84, legN: [104, 104], legF: [102, 102], footN: 190, footF: 188 },
      { ...supine, torso: -50, head: -84, legN: [150, 46], legF: [148, 44], footN: 130, footF: 128, reach: { legN: [36, -4], legF: [34, -4] } },
    ],
  },
  ball_wall_squat: {
    fix: "hip",
    props: [{ t: "wall", gap: 42 }, { t: "fitball", at: "hip", dx: -30, dy: -16, r: 21 }],
    frames: [
      s({ ...arms([4, 4]), ...legs([22, 10], 2), reach: { legN: [20, 60], legF: [18, 60] }, ground: hipAt(104.3) }),
      s({ torso: 176, ...arms([80, 84]), ...legs([86, -18], 2), reach: { legN: [20, 34], legF: [18, 34] }, ground: hipAt(130.3) }),
    ],
  },
  ball_bridge: {
    fix: "sh",
    props: [{ t: "fitball", at: "aN", dx: -10, dy: 25, r: 21 }],
    frames: [
      { ...supine, legN: [136, 104], legF: [134, 102], footN: 194, footF: 192 },
      { ...supine, torso: -58, head: -82, legN: [112, 104], legF: [110, 102], footN: 194, footF: 192, keep: ["legN", "legF"] },
    ],
  },
  kb_deadlift: {
    props: [{ t: "kettlebell" }],
    frames: [
      s({ torso: 118, head: 126, ...arms([-14, -14], 2), ...legs([62, -28], 2) }),
      s({ ...arms([6, 6], 2) }),
    ],
  },
  band_squat: {
    props: [{ t: "band", from: "tN", both: true }],
    frames: [
      s({ ...arms([34, 166], 3) }),
      s({ torso: 150, head: 158, ...arms([50, 172], 3), ...legs([82, -28], 2) }),
    ],
  },
  band_side_walk: {
    view: "front", fix: "aF", dur: 2.6, top: true,
    props: [{ t: "loop", at: "k" }],
    frames: [
      fr({ ...both([26, -124]), ...bothL([12, 6]), len: { legN: [0.86, 0.94], legF: [0.86, 0.94] } }),
      fr({ ...both([26, -124]), ...bothL([30, 20]), len: { legN: [0.9, 0.94], legF: [0.9, 0.94] } }),
    ],
  },
  band_leg_curl: {
    fix: "aF",
    props: [{ t: "chairHold" }, { t: "band", from: [78, 106], at: "aN" }],
    frames: [s({ ...hold }), s({ ...hold, legN: [2, -96], footN: -6 })],
  },
  band_side_leg: {
    view: "front", fix: "aF",
    props: [{ t: "band", from: [-62, 106], at: "aN" }],
    frames: [
      fr({ armN: HIPS, armF: HIPS, ...bothL([4, 4]) }),
      fr({ armN: HIPS, armF: HIPS, legN: [34, 34], legF: [1, 1] }),
    ],
  },

  // ---------------- СИНА ----------------
  wall_pushup: {
    fix: "tN",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ torso: 160, head: 162, ...arms([94, 94], 2), ...legs([-19, -19], 0) }),
      { ...s({ torso: 148, head: 152, ...legs([-29, -29], 0) }), armN: [-40, 120], armF: [-42, 118], keep: ["armN", "armF"] },
    ],
  },
  pushup_close: {
    fix: "tN",
    frames: [
      { ...pushTop(112), ...arms([-6, -6], 1) },
      { ...pushTop(97), armN: [-104, 42], armF: [-106, 40], keep: ["armN", "armF"] },
    ],
  },
  pushup_decline: {
    fix: "tN",
    props: [{ t: "bench", under: ["tN"], minW: 40 }],
    frames: [
      { ...pushTop(92), ground: { joint: "wN", y: VIEW.ground } },
      { ...pushTop(77), armN: [-120, 30], armF: [-122, 28], keep: ["armN", "armF"], ground: { joint: "tN", y: "prop" } },
    ],
  },
  floor_press_db: {
    fix: "hip", proj: ["armN", "armF"],
    props: [{ t: "db", at: "both" }],
    frames: [
      lie({ ...arms([180, 180], 0) }),
      lie({ ...arms([118, 180], 0), len: { armN: [0.5, 1], armF: [0.5, 1] } }),
    ],
  },
  incline_press_db: {
    fix: "hip",
    props: [{ t: "seat", under: "hip", back: -136 }, { t: "db", at: "both" }],
    frames: [
      s({ torso: -138, head: -146, ...arms([174, 180], 3), ...legs([86, -4], 2) }),
      s({ torso: -138, head: -146, ...arms([12, 176], 3), ...legs([86, -4], 2) }),
    ],
  },
  cable_fly_low: {
    view: "front", top: true, proj: ["armN", "armF"],
    props: [{ t: "cable", to: [74, 98], both: true }],
    frames: [
      fr({ ...both([46, 50]), ...bothL([8, 8]) }),
      fr({ ...both([24, -96]), ...bothL([8, 8]), len: { armN: [0.55, 0.78], armF: [0.55, 0.78] } }),
    ],
  },
  db_pullover: {
    fix: "aN",
    props: [{ t: "bench", under: ["hip", "sh", "head"] }, { t: "db", at: "N", look: "rod" }],
    frames: [
      { ...supine, ...arms([184, 176], 2), legN: [100, -10], legF: [98, -12] },
      { ...supine, ...arms([252, 244], 2), legN: [100, -10], legF: [98, -12] },
    ],
  },
  chest_press_machine: {
    fix: "hip",
    props: [{ t: "seat", under: "hip", back: -178 }, { t: "arm", to: [26, -58] }],
    frames: [
      sit({ torso: 182, ...arms([-34, 94], 3) }),
      sit({ torso: 182, ...arms([86, 92], 3) }),
    ],
  },
  pec_deck: {
    view: "front", fix: "hip", top: true, proj: ["armN", "armF"],
    props: [{ t: "chair" }, { t: "arm", to: [34, -52], both: true }],
    frames: [
      sitFr({ ...both([88, 104]) }),
      sitFr({ ...both([64, -112]), len: { legN: [0.42, 0.98], legF: [0.42, 0.98], armN: [0.5, 0.72], armF: [0.5, 0.72] } }),
    ],
  },
  cable_crossover: {
    view: "front", top: true, proj: ["armN", "armF"],
    props: [{ t: "cable", to: [78, -48], both: true }],
    frames: [
      fr({ ...both([84, 100]), ...bothL([8, 8]) }),
      fr({ ...both([26, -62]), ...bothL([8, 8]), len: { armN: [0.7, 0.72], armF: [0.7, 0.72] } }),
    ],
  },
  parallel_dips: {
    fix: "wN", ground: { joint: "wN", y: 90, center: true },
    props: [{ t: "bar", low: true }],
    frames: [
      s({ torso: 176, ...arms([-2, -2], 0), ...legs([14, -72], 3) }),
      s({ torso: 166, head: 172, armN: [-88, 12], armF: [-88, 12], ...legs([10, -76], 3), keep: ["armN", "armF"] }),
    ],
  },
  band_fly: {
    view: "front", top: true, proj: ["armN", "armF"],
    props: [{ t: "bandBehind" }],
    frames: [
      fr({ ...both([84, 96]), ...bothL([8, 8]) }),
      fr({ ...both([58, -104]), ...bothL([8, 8]), len: { armN: [0.5, 0.72], armF: [0.5, 0.72] } }),
    ],
  },

  // ---------------- ПУШТ ----------------
  floor_back_extension: {
    fix: "hip", dur: 5.2, pause: 0.3,
    frames: [
      { ...prone },
      { ...prone, torso: 96, head: 104, armN: [114, 114], legF: [-106, -106] },
      { ...prone },
      { ...prone, torso: 96, head: 104, armF: [112, 112], legN: [-108, -108] },
    ],
  },
  prone_ytw: {
    view: "front", fix: "hip", fromBack: true, top: true, dur: 5.4, pause: 0.35, ground: hipAt(102),
    props: [{ t: "mat" }],
    frames: [
      { torso: -90, head: -90, armN: [-94, -94], armF: [94, 94], legN: [86, 88], legF: [-86, -88] },
      { torso: -90, head: -90, armN: [-134, -134], armF: [134 - 90, 134 - 90], legN: [86, 88], legF: [-86, -88] },
      { torso: -90, head: -90, armN: [-180, -180], armF: [0, 0], legN: [86, 88], legF: [-86, -88] },
    ],
  },
  scapula_squeeze: {
    fix: "hip", ...slow, dur: 3.6,
    props: [{ t: "chair" }],
    frames: [
      sit({ torso: 176, head: 178, ...arms([18, 52], 3), shrug: [0, 2] }),
      sit({ torso: 183, head: 180, ...arms([-26, 40], 3), shrug: [-1, -4] }),
    ],
  },
  chin_up: {
    fix: "wN", ground: { joint: "wN", y: VIEW.bar, center: true },
    props: [{ t: "bar" }],
    frames: [
      s({ ...arms([176, 178], 0), ...legs([16, -64], 3) }),
      s({ torso: 186, head: 184, armN: [84, 176], armF: [82, 174], ...legs([22, -60], 3) }),
    ],
  },
  assisted_pullup: {
    fix: "wN", ground: { joint: "wN", y: VIEW.bar, center: true },
    props: [{ t: "bar" }, { t: "kneeLift" }],
    frames: [
      s({ ...arms([178, 178], 0), ...legs([4, -88], 2), footN: -88, footF: -88 }),
      s({ armN: [55, 160], armF: [53, 158], ...legs([4, -88], 2), footN: -88, footF: -88 }),
    ],
  },
  barbell_row: {
    props: [{ t: "plate", at: "wN" }],
    frames: [
      s({ torso: 118, head: 126, ...arms([-2, -2]), ...legs([24, -12], 2) }),
      s({ torso: 118, head: 126, ...arms([-122, 6]), ...legs([24, -12], 2) }),
    ],
  },
  high_row: {
    fix: "hip", proj: ["armN", "armF"],
    props: [{ t: "seat", under: "hip" }, { t: "cable", to: [92, -10] }, { t: "footplate", angle: 0 }],
    frames: [
      s({ torso: 172, head: 176, ...arms([94, 94], 2), ...legs([78, 58], 2) }),
      s({ torso: 184, head: 182, ...arms([-86, 96], 2), ...legs([78, 58], 2), len: { armN: [0.62, 0.94], armF: [0.62, 0.94] } }),
    ],
  },
  face_pull: {
    proj: ["armN", "armF"],
    props: [{ t: "cable", to: [96, -16] }],
    frames: [
      s({ ...arms([98, 98], 2), legN: [10, 4], legF: [-12, -14] }),
      s({ torso: 184, head: 180, ...arms([-104, 110], 2), legN: [10, 4], legF: [-12, -14], len: { armN: [0.5, 1], armF: [0.5, 1] } }),
    ],
  },
  hyperextension: {
    fix: "hip", ground: hipAt(104),
    props: [{ t: "roman" }],
    frames: [
      { torso: 62, head: 58, ...arms(rel(62, [24, 148]), 4), ...legs([-45, -45], 1), footN: 45, footF: 45 },
      { torso: 133, head: 136, ...arms(rel(133, [24, 148]), 4), ...legs([-45, -45], 1), footN: 45, footF: 45 },
    ],
  },
  chest_supported_row_db: {
    fix: "aN",
    props: [{ t: "pad", a: "hip", b: "sh", off: -15, ext: 6 }, { t: "db", at: "both" }],
    frames: [
      s({ torso: 138, head: 142, ...arms([2, 2]), ...legs([-22, -22], 2) }),
      s({ torso: 138, head: 142, ...arms([-108, 6]), ...legs([-22, -22], 2) }),
    ],
  },
  renegade_row: {
    fix: "tN",
    props: [{ t: "db", at: "both", look: "plate" }],
    frames: [
      { ...pushTop(113), legF: [-66, -66] },
      { ...pushTop(113), legF: [-66, -66], armN: [-120, 8] },
    ],
  },
  band_bent_row: {
    props: [{ t: "band", from: "tN", both: true }],
    frames: [
      s({ torso: 122, head: 130, ...arms([-2, -2]), ...legs([24, -12], 2) }),
      s({ torso: 122, head: 130, ...arms([-122, 8]), ...legs([24, -12], 2) }),
    ],
  },
  shrug_db: {
    view: "front", dur: 2.6,
    props: [{ t: "db", at: "both", look: "plate" }],
    frames: [fr({ ...both([12, 6]) }), fr({ ...both([10, 5]), shrug: [7, 0] })],
  },

  // ---------------- КИФТ ----------------
  front_raise: {
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([8, 10]) }), s({ ...arms([90, 92]) })],
  },
  reverse_fly: {
    proj: ["armN", "armF"],
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ torso: 116, head: 124, ...arms([4, 4]), ...legs([24, -12], 2) }),
      s({ torso: 116, head: 124, armN: [-68, -112], armF: [80, 128], ...legs([24, -12], 2), len: { armN: [0.72, 0.72], armF: [0.72, 0.72] } }),
    ],
  },
  barbell_overhead_press: {
    view: "front", top: true,
    props: [{ t: "barbell" }],
    frames: [fr({ ...both([28, 172]) }), fr({ ...both([166, 182]) })],
  },
  shoulder_press_machine: {
    fix: "hip",
    props: [{ t: "seat", under: "hip", back: -178 }, { t: "arm", to: [-34, -20] }],
    frames: [
      sit({ torso: 182, ...arms([26, 172], 3) }),
      sit({ torso: 182, ...arms([168, 182], 3) }),
    ],
  },
  push_press: {
    view: "front", top: true, dur: 2.8,
    props: [{ t: "barbell" }],
    frames: [
      fr({ ...both([28, 172]), ...bothL([22, -8]), len: { legN: [0.84, 0.9], legF: [0.84, 0.9] } }),
      fr({ ...both([168, 182]), ...bothL([5, 5]), len: { legN: [1, 1], legF: [1, 1] } }),
    ],
  },
  band_shoulder_press: {
    fix: "hip",
    props: [{ t: "chair" }, { t: "band", from: "tN", both: true }],
    frames: [sit({ ...arms([34, 170], 3) }), sit({ ...arms([168, 180], 3) })],
  },
  band_external_rotation: {
    view: "front", fix: "hip", top: true, proj: ["armN"],
    props: [{ t: "band", from: [-74, 24] }],
    frames: [
      fr({ armF: HIPS, armN: [6, -88], len: { armN: [1, 0.86] } }),
      fr({ armF: HIPS, armN: [6, -88], len: { armN: [1, -0.92] } }),
    ],
  },
  band_internal_rotation: {
    view: "front", fix: "hip", top: true, proj: ["armN"],
    props: [{ t: "band", from: [78, 24] }],
    frames: [
      fr({ armF: HIPS, armN: [6, -88], len: { armN: [1, -0.9] } }),
      fr({ armF: HIPS, armN: [6, -88], len: { armN: [1, 0.86] } }),
    ],
  },
  side_external_rotation: {
    view: "front", fix: "hip", top: true, proj: ["armN"],
    props: [{ t: "db", at: "N", look: "plate" }],
    frames: [
      lieSide({ armN: [84, 0], len: { armN: [1, 0.72] } }),
      lieSide({ armN: [84, 0], len: { armN: [1, -0.92] } }),
    ],
  },
  wall_slide: {
    props: [{ t: "wall", front: true }],
    frames: [
      s({ torso: 176, ...arms([58, 172], 2), legN: [-4, -8], legF: [-10, -14] }),
      s({ torso: 176, ...arms([132, 164], 2), legN: [-4, -8], legF: [-10, -14] }),
    ],
  },
  scaption: {
    view: "front",
    props: [{ t: "db", at: "both", look: "plate" }],
    frames: [fr({ ...both([10, 7]) }), fr({ ...both([94, 94]), len: { armN: [0.84, 0.84], armF: [0.84, 0.84] } })],
  },

  // ---------------- ДАСТҲО ----------------
  concentration_curl: {
    fix: "hip",
    props: [{ t: "bench", under: ["hip"], minW: 46 }, { t: "db", at: "N" }],
    frames: [
      s({ torso: 146, head: 134, armN: [12, 6], armF: [44, 0], ...legs([88, -2], 4) }),
      s({ torso: 146, head: 134, armN: [12, 146], armF: [44, 0], ...legs([88, -2], 4) }),
    ],
  },
  cable_curl: {
    props: [{ t: "cable", to: [52, 110] }],
    frames: [s({ ...arms([6, 22]) }), s({ ...arms([10, 154]) })],
  },
  preacher_curl: {
    fix: "hip",
    props: [{ t: "seat", under: "hip" }, { t: "pad", a: "sh", b: "eN", off: -11, ext: 5 }, { t: "db", at: "both" }],
    frames: [
      sit({ torso: 168, head: 162, ...arms([44, 50], 2) }),
      sit({ torso: 168, head: 162, ...arms([44, 166], 2) }),
    ],
  },
  incline_curl_db: {
    fix: "hip",
    props: [{ t: "seat", under: "hip", back: -146 }, { t: "db", at: "both" }],
    frames: [
      s({ torso: -148, head: -156, ...arms([0, 4], 3), ...legs([86, -4], 2) }),
      s({ torso: -148, head: -156, ...arms([4, 138], 3), ...legs([86, -4], 2) }),
    ],
  },
  barbell_curl: {
    view: "front", top: true, proj: ["armN", "armF"],
    props: [{ t: "barbell" }],
    frames: [
      fr({ ...both([10, 4]) }),
      fr({ ...both([10, 4]), len: { armN: [1, -0.84], armF: [1, -0.84] } }),
    ],
  },
  curl_to_press: {
    dur: 4.6, pause: 0.2,
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ ...arms([4, 6]) }),
      s({ ...arms([20, 162]) }),
      s({ ...arms([170, 180]) }),
      s({ ...arms([20, 162]) }),
    ],
  },
  triceps_pushdown: {
    props: [{ t: "cable", to: [26, -62] }],
    frames: [
      s({ torso: 174, head: 176, ...arms([4, 116]), legN: [8, 2], legF: [-6, -10] }),
      s({ torso: 174, head: 176, ...arms([2, 10]), legN: [8, 2], legF: [-6, -10] }),
    ],
  },
  cable_overhead_triceps: {
    props: [{ t: "cable", to: [-78, -16] }],
    frames: [
      s({ torso: 160, head: 160, ...arms([140, 270], 2), legN: [30, -4], legF: [-22, -28] }),
      s({ torso: 160, head: 160, ...arms([138, 142], 2), legN: [30, -4], legF: [-22, -28] }),
    ],
  },
  close_grip_bench: {
    fix: "aN",
    props: [{ t: "bench", under: ["hip", "sh", "head"] }, { t: "plate", at: "wN" }],
    frames: [
      { ...supine, ...arms([176, 180], 0), legN: [100, -10], legF: [98, -12] },
      { ...supine, ...arms([68, 184], 0), legN: [100, -10], legF: [98, -12] },
    ],
  },
  skull_crusher_db: {
    fix: "hip",
    props: [{ t: "db", at: "both" }],
    frames: [
      lie({ ...arms([184, 182], 2) }),
      lie({ ...arms([190, 282], 2) }),
    ],
  },
  band_triceps_kickback: {
    props: [{ t: "band", from: "tN" }],
    frames: [
      s({ torso: 130, head: 136, armN: [-66, 14], armF: [34, 10], ...legs([24, -12], 2) }),
      s({ torso: 130, head: 136, armN: [-66, -62], armF: [34, 10], ...legs([24, -12], 2) }),
    ],
  },
  chair_dip: {
    fix: "aN",
    props: [{ t: "chair", arms: true }],
    frames: [
      sit({ torso: 172, head: 174, armN: [-46, 40], armF: [-48, 38], ...legs([86, -4], 2), reach: { armN: [5, -17], armF: [3, -17] } }),
      sit({ torso: 172, head: 174, armN: [-4, 12], armF: [-6, 10], ...legs([64, -8], 2), keep: ["armN", "armF"] }),
    ],
  },
  wrist_curl: {
    fix: "hip", dur: 2.4,
    props: [{ t: "bench", under: ["hip"], minW: 46 }, { t: "db", at: "N", look: "rod" }],
    frames: [
      sit({ torso: 158, head: 146, ...arms([26, 82], 2), wrist: -46 }),
      sit({ torso: 158, head: 146, ...arms([26, 82], 2), wrist: 62 }),
    ],
  },
  wrist_extension: {
    fix: "hip", dur: 2.4,
    props: [{ t: "bench", under: ["hip"], minW: 46 }, { t: "db", at: "N", look: "plate" }],
    frames: [
      sit({ torso: 158, head: 146, ...arms([26, 82], 2), wrist: -58 }),
      sit({ torso: 158, head: 146, ...arms([26, 82], 2), wrist: 40 }),
    ],
  },
  ball_squeeze: {
    hold: true,
    props: [{ t: "ball", look: "tennis", r: 6.4, at: "wN", dx: 3, dy: -3, pulse: true }],
    frames: [s({ armN: [22, 112], armF: [-4, 4] })],
  },

  // ---------------- ШИКАМ ВА МУВОЗИНАТИ ТАНА ----------------
  crunch: {
    fix: "hip",
    frames: [
      lie({ ...arms([-248, -124], 4) }),
      lie({ torso: -113, head: -120, ...arms([-271, -147], 4) }),
    ],
  },
  reverse_crunch: {
    fix: "sh",
    frames: [
      { ...supine, ...arms([92, 92], 2), legN: [180, 90], legF: [178, 88] },
      { ...supine, torso: -72, head: -90, ...arms([92, 92], 2), legN: [226, 124], legF: [224, 122] },
    ],
  },
  oblique_crunch: {
    fix: "hip", dur: 4.6, pause: 0.16,
    frames: [
      lie({ torso: -94, head: -98, ...arms([-154, -42], 4) }),
      lie({ torso: -116, head: -124, armN: [-206, -58], armF: [-168, -62] }),
      lie({ torso: -94, head: -98, ...arms([-154, -42], 4) }),
      lie({ torso: -116, head: -124, armN: [-168, -62], armF: [-206, -58] }),
    ],
  },
  vertical_leg_crunch: {
    fix: "hip",
    frames: [
      { ...supine, torso: -92, head: -96, ...arms([-154, -42], 4), legN: [172, 186], legF: [170, 184] },
      { ...supine, torso: -114, head: -122, ...arms([-172, -62], 4), legN: [172, 186], legF: [170, 184] },
    ],
  },
  russian_twist: {
    view: "front", fix: "hip", top: true, dur: 4.6, pause: 0.12,
    frames: [0, 24, 0, -24].map((x) => fr({
      torso: 180 - x / 6, ...both([30, -100]), ...bothL([153, 6]),
      len: { legN: [0.56, 0.78], legF: [0.56, 0.78] }, reach: { armN: [x, -20], armF: [x, -20] },
    })),
  },
  pelvic_tilt: {
    fix: "sh", dur: 3.4,
    props: [{ t: "arrow", at: "hip", dx: -17, dy: -22, a: 0 }],
    frames: [lie({ torso: -86, head: -90, ...arms([92, 92], 2) }), lie({ torso: -91, head: -90, ...arms([92, 92], 2), legN: [131, 24], legF: [129, 22] })],
  },
  ab_bracing: {
    hold: true,
    props: [{ t: "glow", at: "hip", dx: -19, dy: -3, r: 8 }],
    frames: [lie({ ...arms([92, 92], 2) })],
  },
  pelvic_floor: {
    hold: true,
    props: [{ t: "chair" }, { t: "glow", at: "hip", dx: 1, dy: 1, r: 8 }],
    frames: [sit({ ground: seatY })],
  },
  knee_plank: {
    hold: true, fix: "kN",
    frames: [{ torso: 107.8, head: 108, armN: [-8, 90], armF: [-10, 88], ...legs([-72.2, -100], 1), footN: -86, footF: -86 }],
  },
  side_plank_knee: {
    hold: true, view: "front", fix: "kF",
    frames: [{ torso: -112, head: -112, armN: [22, 60], armF: [0, 86], legN: [70, 128], legF: [-70, -120], len: { armF: [1, 0.8], legN: [1, 0.6], legF: [1, 0.6] } }],
  },
  plank_shoulder_tap: {
    fix: "tN", dur: 4, pause: 0.12,
    frames: [
      pushTop(111),
      { ...pushTop(111), armN: [-22, 164] },
      pushTop(111),
      { ...pushTop(111), armF: [-24, 162] },
    ],
  },
  single_leg_ab_press: {
    hold: true,
    props: [{ t: "arrow", at: "kN", dx: 15, dy: -19, a: 90 }],
    frames: [lie({ torso: -92, head: -96, armN: [129, 129], armF: [92, 92], legN: [197, 100] })],
  },
  double_leg_ab_press: {
    hold: true,
    props: [{ t: "arrow", at: "kN", dx: 15, dy: -19, a: 90 }],
    frames: [{ ...supine, torso: -92, head: -96, armN: [129, 129], armF: [127, 127], legN: [197, 100], legF: [195, 98] }],
  },
  hanging_knee_raise: {
    fix: "wN", ground: { joint: "wN", y: VIEW.bar, center: true },
    props: [{ t: "bar" }],
    frames: [
      s({ ...arms([178, 178], 0), ...legs([10, -52], 3), footN: 30, footF: 28 }),
      s({ torso: 188, head: 184, ...arms([176, 178], 0), ...legs([112, 12], 3), footN: 70, footF: 68 }),
    ],
  },
  pallof_press: {
    view: "front", top: true, proj: ["armN", "armF"],
    props: [{ t: "band", from: [-82, 14], at: "wF" }],
    frames: [
      fr({ ...both([40, -122]), ...bothL([10, 6]) }),
      fr({ ...both([-6, -26]), ...bothL([10, 6]), len: { armN: [0.52, 0.5], armF: [0.52, 0.5] } }),
    ],
  },
  woodchop: {
    view: "front", fix: "hip", top: true, dur: 3.4, proj: ["armN", "armF"],
    props: [{ t: "cable", to: [66, -58] }],
    frames: [
      fr({ torso: 175, head: 176, armN: [119, 213.8], armF: [-108.7, -156.2], ...bothL([14, 6]) }),
      fr({ torso: 191, head: 188, armN: [-19.5, -43.1], armF: [40.1, -43.1], legN: [22, 4], legF: [24, -4], len: { legN: [0.92, 0.95], legF: [0.88, 0.95] } }),
    ],
  },
  ball_crunch: {
    fix: "aN",
    props: [{ t: "fitball", at: "hip", dx: -13, dy: 28, r: 22 }],
    frames: [
      { ...supine, torso: -86, head: -86, ...arms([-244, -120], 4), legN: [66, 0], legF: [64, -2] },
      { ...supine, torso: -116, head: -122, ...arms([-274, -150], 4), legN: [66, 0], legF: [64, -2] },
    ],
  },
  suitcase_carry: {
    fix: "hip", dur: 2, pause: 0,
    props: [{ t: "road", deg: 0 }, { t: "db", at: "N" }],
    frames: [
      s({ armN: [2, 2], armF: [20, 34], legN: [20, 8], legF: [-16, -30] }),
      s({ armN: [2, 2], armF: [-20, -8], legN: [-16, -30], legF: [20, 8] }),
    ],
  },
  knee_lift_cross: {
    view: "front", fix: "aF", top: true, proj: ["legN", "legF"], dur: 4, pause: 0.1,
    frames: [
      fr({ ...both([60, 70]) }),
      fr({ torso: 182, armN: [70, 90], armF: [-26, -40], legN: [-24, 3], legF: [6, 6], len: { legN: [0.34, 0.92] }, reach: { armF: [3, 2] } }),
      fr({ ...both([60, 70]) }),
      fr({ torso: 178, armF: [70, 90], armN: [-26, -40], legF: [-24, 3], legN: [6, 6], len: { legF: [0.34, 0.92] }, reach: { armN: [-3, 2] }, fix: "aN" }),
    ],
  },

  // ---------------- ТАМОМИ БАДАН ----------------
  farmer_carry: {
    fix: "hip", dur: 2, pause: 0,
    props: [{ t: "road", deg: 0 }, { t: "db", at: "both" }],
    frames: [
      s({ armN: [2, 2], armF: [6, 6], legN: [20, 8], legF: [-16, -30] }),
      s({ armN: [6, 6], armF: [2, 2], legN: [-16, -30], legF: [20, 8] }),
    ],
  },
  bear_crawl: {
    fix: "hip", ground: hipAt(121), dur: 2.6, pause: 0,
    props: [{ t: "road", deg: 0 }],
    frames: ([
      [[56, 43.8], [37, 43.8], [-26, 35.6], [-8, 35.6]],
      [[46, 43.8], [47, 36], [-17, 29], [-17, 35.6]],
      [[37, 43.8], [56, 43.8], [-8, 35.6], [-26, 35.6]],
      [[47, 36], [46, 43.8], [-17, 35.6], [-17, 29]],
    ] as [number, number][][]).map(([aN, aF, lN, lF]): Frame => ({
      torso: 92, head: 98, ...arms([-20, 16], 2), ...legs([30, -76], 2), footN: 32, footF: 32,
      reach: { armN: aN, armF: aF, legN: lN, legF: lF },
    })),
  },
  inchworm: {
    fix: "tN", dur: 7.5, pause: 0.12,
    frames: [
      s({ ...arms([6, 8]) }),
      s({ torso: 58, head: 46, ...arms([10, 10]), ...legs([10, -10], 1), reach: { armN: [43, 64.6], armF: [41, 64.6] } }),
      { torso: 72, head: 66, ...arms([10, 10]), ...legs([-22, -26], 0), footN: 62, footF: 62, reach: { armN: [58, 60.6], armF: [38, 60.6] } },
      pushTop(111),
      { torso: 72, head: 66, ...arms([10, 10]), ...legs([-22, -26], 0), footN: 62, footF: 62, reach: { armN: [38, 60.6], armF: [58, 60.6] } },
      s({ torso: 58, head: 46, ...arms([10, 10]), ...legs([10, -10], 1), reach: { armN: [43, 64.6], armF: [41, 64.6] } }),
    ],
  },
  squat_to_press_db: {
    dur: 4.4, pause: 0.16,
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ ...arms([30, 168], 3) }),
      s({ torso: 152, head: 160, ...arms([44, 172], 3), ...legs([84, -26], 2) }),
      s({ ...arms([168, 180], 3) }),
    ],
  },
  lunge_twist: {
    view: "front", fix: "aN", top: true, proj: ["legN", "legF"], dur: 3.6,
    frames: [
      fr({ ...both([30, -110]), ...bothL([5, 5]), reach: { armN: [0, -26], armF: [0, -26] } }),
      fr({ torso: 176, ...both([30, -110]), legN: [18, 2], legF: [4, 6], len: { legN: [0.36, 0.97], legF: [0.96, 0.36] }, reach: { armN: [26, -26], armF: [26, -26] } }),
    ],
  },

  // ---------------- КАРДИО ----------------
  march_in_place: { ...FIGURES.wu_march, dur: 1.5 },
  heel_dig: {
    fix: "hip", dur: 2.4, pause: 0.06,
    frames: [
      s({ ...arms([24, 150], 6), ...legs([12, -14], 1) }),
      s({ ...arms([82, 90], 4), legN: [28, 26], footN: 122, legF: [16, -26] }),
      s({ ...arms([24, 150], 6), ...legs([12, -14], 1) }),
      s({ ...arms([82, 90], 4), legF: [28, 26], footF: 122, legN: [16, -26] }),
    ],
  },
  step_jack: {
    view: "front", dur: 2.6, pause: 0.06,
    frames: [
      fr({ ...bothL([4, 4]), fix: "aN" }),
      fr({ ...both([146, 158]), legN: [23, 20], legF: [9, 2], len: { legF: [0.93, 0.95] }, fix: "aF" }),
      fr({ ...bothL([4, 4]), fix: "aF" }),
      fr({ ...both([146, 158]), legF: [23, 20], legN: [9, 2], len: { legN: [0.93, 0.95] }, fix: "aN" }),
    ],
  },
  jog_in_place: {
    dur: 0.9, pause: 0, fix: "hip",
    frames: [
      s({ torso: 177, armN: [-44, 46], armF: [34, 126], legN: [44, -52], footN: 30, legF: [3, -5] }),
      s({ torso: 177, armN: [34, 126], armF: [-44, 46], legN: [3, -5], legF: [44, -52], footF: 30 }),
    ],
  },
  squat_knee_drive: {
    dur: 3.6, pause: 0.1,
    frames: [
      s({ torso: 142, head: 154, ...arms([92, 96]), ...legs([82, -28], 2) }),
      s({ armN: [-30, 60], armF: [40, 130], legN: [104, -8], footN: 66, legF: [0, 0], fix: "aF" }),
      s({ torso: 142, head: 154, ...arms([92, 96]), ...legs([82, -28], 2), fix: "aF" }),
      s({ armN: [40, 130], armF: [-30, 60], legN: [0, 0], legF: [104, -8], footF: 66 }),
    ],
  },
  shadow_boxing: {
    fix: "aF", dur: 2, pause: 0.06,
    frames: [
      s({ torso: 174, ...GUARD, legN: [-10, -24], legF: [22, -4] }),
      s({ torso: 168, armN: [84, 90], armF: [26, 150], legN: [-12, -28], footN: 62, legF: [26, -8] }),
      s({ torso: 174, ...GUARD, legN: [-10, -24], legF: [22, -4] }),
      s({ torso: 171, armN: [30, 156], armF: [86, 92], legN: [-10, -24], legF: [24, -6] }),
    ],
  },
  punching_bag: {
    fix: "aF", dur: 2.2, pause: 0.08,
    props: [{ t: "bag", key: 1 }],
    frames: [
      s({ torso: 174, ...GUARD, legN: [-10, -24], legF: [22, -4] }),
      s({ torso: 168, armN: [84, 90], armF: [26, 150], legN: [-12, -28], footN: 62, legF: [26, -8] }),
      s({ torso: 174, ...GUARD, legN: [-10, -24], legF: [22, -4] }),
      s({ torso: 168, armN: [30, 156], armF: [84, 90], legN: [-10, -24], legF: [26, -8] }),
    ],
  },
  step_aerobics: {
    dur: 2.2, pause: 0.08,
    props: [{ t: "box", under: "aN", w: 48, dx: 4 }],
    frames: [
      s({ torso: 174, armN: [-26, 24], armF: [30, 96], legN: [40, -20], legF: [-4, -8] }),
      s({ torso: 178, armN: [30, 96], armF: [-26, 24], legN: [1, -1], legF: [52, -34], footF: 48, ground: { joint: "aN", y: "prop" } }),
    ],
  },
  aerobic_dance: {
    view: "front", dur: 2.8, pause: 0.05, top: true,
    frames: [
      fr({ ...both([34, -70]), ...bothL([5, 5]), fix: "aN" }),
      fr({ torso: 177, head: 174, armN: [120, 160], armF: [78, 60], legN: [24, 20], legF: [11, 2], len: { legF: [0.92, 0.95] }, fix: "aF" }),
      fr({ ...both([34, -70]), ...bothL([5, 5]), fix: "aF" }),
      fr({ torso: 183, head: 186, armF: [120, 160], armN: [78, 60], legF: [24, 20], legN: [11, 2], len: { legN: [0.92, 0.95] }, fix: "aN" }),
    ],
  },
  folk_dance: {
    view: "front", fix: "hip", dur: 4.4, pause: 0.03, top: true,
    frames: [
      fr({ torso: 178, head: 172, armN: [126, 196], armF: [84, 112], legN: [5, 4], legF: [15, -8], len: { legF: [0.96, 0.94] } }),
      fr({ head: 180, armN: [100, 152], armF: [100, 152], legN: [9, 5], legF: [9, 5] }),
      fr({ torso: 182, head: 188, armF: [126, 196], armN: [84, 112], legF: [5, 4], legN: [15, -8], len: { legN: [0.96, 0.94] } }),
      fr({ head: 180, armN: [100, 152], armF: [100, 152], legN: [9, 5], legF: [9, 5] }),
    ],
  },
  nordic_walk: {
    dur: 1.7, pause: 0, fix: "hip",
    props: [{ t: "road", deg: 0 }, { t: "poles" }],
    frames: walk({ torso: 174 }, [26, 10], [-20, -36], [34, 78], [-34, -10]),
  },
  easy_walk: {
    dur: 2.2, pause: 0, fix: "hip",
    props: [{ t: "road", deg: 0 }],
    frames: walk({}, [18, 8], [-14, -26], [18, 26], [-18, -8]),
  },
  interval_walk: {
    dur: 1.3, pause: 0, fix: "hip",
    props: [{ t: "road", deg: 0 }, { t: "watch", dx: 42, dy: -6 }],
    frames: walk({ torso: 176 }, [26, 10], [-20, -40], [34, 104], [-34, 36]),
  },
  jog_walk: {
    dur: 1.02, pause: 0, fix: "hip",
    props: [{ t: "road", deg: 0 }, { t: "watch", dx: 42, dy: -6 }],
    frames: walk({ torso: 174, head: 176 }, [48, -18], [-14, -62], [32, 122], [-44, 40]),
  },
  treadmill_walk: {
    fix: "hip", ground: hipAt(101), dur: 1.7, pause: 0,
    props: [{ t: "treadmill", flat: true }],
    frames: walk({ torso: 177 }, [24, 8], [-17, -32], [28, 70], [-26, 6]),
  },
  hiking: { ...FIGURES.uphill_walk, dur: 2.1, props: [{ t: "road", deg: 10 }, { t: "pack" }] },
  swimming: {
    fix: "hip", ground: hipAt(92), dur: 2.6, pause: 0, spin: true,
    props: [{ t: "water", y: 88 }],
    frames: ([[90, 92], [0, 26], [-90, -74], [-180, -140]] as Limb[]).map((a, i, all): Frame => ({
      torso: 96, head: 104, armN: a, armF: all[(i + 2) % 4],
      legN: i % 2 ? [-80, -92] : [-98, -100], legF: i % 2 ? [-98, -100] : [-80, -92], footN: -96, footF: -96,
    })),
  },
  water_aerobics: {
    fix: "hip", ground: hipAt(100), dur: 2.4, pause: 0.05,
    props: [{ t: "water", y: 70 }],
    frames: [
      s({ armN: [-40, 30], armF: [62, 96], legN: [74, -14], footN: 60, legF: [2, 0] }),
      s({ armN: [62, 96], armF: [-40, 30], legN: [2, 0], legF: [74, -14], footF: 60 }),
    ],
  },
  rowing_machine: {
    fix: "aN", ground: hipAt(133), dur: 3.4, pause: 0.03,
    props: [{ t: "rower" }],
    frames: [
      { torso: 158, head: 164, ...arms([74, 76], 1), ...legs([138, 26], 1), footN: 150, footF: 150, reach: { legN: [34, 12], legF: [33, 12] } },
      { torso: 170, head: 172, ...arms([74, 76], 1), ...legs([92, 70], 1), footN: 150, footF: 150, reach: { legN: [62, 12], legF: [61, 12] } },
      { torso: 200, head: 190, ...arms([-46, 88], 1), ...legs([92, 70], 1), footN: 150, footF: 150, reach: { legN: [62, 12], legF: [61, 12] } },
      { torso: 170, head: 172, ...arms([74, 76], 1), ...legs([92, 70], 1), footN: 150, footF: 150, reach: { legN: [62, 12], legF: [61, 12] } },
    ],
  },
  football: {
    fix: "aF", dur: 3, pause: 0,
    props: [{ t: "ball", look: "foot", r: 8, pts: [[30, 8], [54, 11], [104, 40], [66, 8]] }],
    frames: [
      s({ torso: 172, armN: [40, 60], armF: [-50, -20], legN: [-34, -86], footN: -10, legF: [8, 0] }),
      s({ torso: 182, armN: [-46, -16], armF: [46, 70], legN: [52, 44], footN: 104, legF: [6, -4] }),
      s({ torso: 186, armN: [-60, -30], armF: [58, 84], legN: [72, 60], footN: 122, legF: [4, -6] }),
      s({ torso: 176, armN: [-10, 20], armF: [16, 40], legN: [-2, -10], legF: [8, 0] }),
    ],
  },
  volleyball: {
    dur: 2, pause: 0,
    props: [{ t: "ball", look: "volley", r: 9.5, pts: [[62, 146], [52, 106]] }],
    frames: [
      s({ torso: 160, head: 172, ...arms([58, 62], 2), ...legs([50, -30], 3) }),
      s({ torso: 164, head: 170, ...arms([70, 74], 2), ...legs([34, -22], 3) }),
    ],
  },
  badminton: {
    fix: "aF", dur: 2.6, pause: 0,
    props: [{ t: "racket", look: "badminton" }, { t: "ball", look: "shuttle", r: 6, pts: [[74, 176], [42, 194], [116, 120], [128, 154]] }],
    frames: [
      s({ torso: 184, head: 190, armN: [-116, -196], armF: [100, 130], legN: [-14, -20], legF: [20, 0] }),
      s({ torso: 178, head: 188, armN: [-198, -192], armF: [60, 60], legN: [-14, -22], legF: [22, 0] }),
      s({ torso: 166, head: 172, armN: [-282, -296], armF: [20, 30], legN: [-10, -30], legF: [26, -4] }),
      s({ torso: 178, head: 184, armN: [-250, -250], armF: [50, 90], legN: [-12, -20], legF: [20, 0] }),
    ],
  },
  table_tennis: {
    fix: "aF", dur: 2.2, pause: 0,
    props: [{ t: "table", dx: 66 }, { t: "racket", look: "table" }, { t: "ball", look: "tennis", r: 3.6, pts: [[60, 86], [104, 84], [130, 66], [100, 92]] }],
    frames: [
      s({ torso: 162, head: 170, armN: [38, 100], armF: [30, 80], ...legs([30, -22], 4) }),
      s({ torso: 160, head: 170, armN: [58, 130], armF: [30, 80], ...legs([30, -22], 4) }),
      s({ torso: 164, head: 172, armN: [16, 96], armF: [30, 80], ...legs([28, -20], 4) }),
      s({ torso: 164, head: 172, armN: [4, 76], armF: [30, 80], ...legs([28, -20], 4) }),
    ],
  },
  basketball: {
    dur: 1, pause: 0,
    props: [{ t: "ball", look: "basket", r: 10, pts: [[40, 62], [44, 10]] }],
    frames: [
      s({ torso: 162, head: 172, armN: [30, 96], armF: [30, 50], legN: [36, -24], legF: [18, -20] }),
      s({ torso: 160, head: 172, armN: [26, 58], armF: [30, 50], legN: [38, -26], legF: [20, -22] }),
    ],
  },

  // ---------------- КАШИШ ----------------
  calf_stretch: {
    ...slow, fix: "aN",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ torso: 172, ...arms([70, 104], 2), legN: [-23, -23], legF: [34, -16] }),
      s({ torso: 166, ...arms([60, 116], 2), legN: [-32, -32], legF: [44, -10], keep: ["armN", "armF", "legF"] }),
    ],
  },
  soleus_stretch: {
    ...slow, fix: "aN",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ torso: 174, ...arms([70, 104], 2), legN: [-12, -24], legF: [34, -14] }),
      s({ torso: 172, ...arms([60, 116], 2), legN: [8, -40], legF: [50, -20], keep: ["armN", "armF", "legF"] }),
    ],
  },
  hip_flexor_stretch: {
    ...slow, fix: "kN",
    props: [{ t: "towel", at: "kN" }],
    frames: [
      s({ ...arms([24, 60]), legN: [0, -90], footN: -88, legF: [86, 0] }),
      s({ torso: 182, ...arms([30, 66]), legN: [-32, -92], footN: -88, legF: [96, -20], keep: ["legF"] }),
    ],
  },
  quad_stretch: {
    ...slow, fix: "aF",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ armN: [-6, 6], armF: [80, 92], legN: [2, -20], footN: 40, legF: [0, 0] }),
      s({ armN: [-20, 0], armF: [80, 92], legN: [-6, -166], footN: -150, legF: [0, 0], reach: { armN: [-15, -2] } }),
    ],
  },
  hamstring_stretch_stand: {
    ...slow, fix: "aF",
    frames: [
      s({ ...arms([10, 20]), legN: [34, 34], footN: 122, legF: [10, -28] }),
      s({ torso: 138, head: 138, ...arms([4, 44]), legN: [40, 40], footN: 128, legF: [26, -40] }),
    ],
  },
  supine_hamstring: {
    ...slow, fix: "hip",
    frames: [
      lie({ torso: -94, head: -96, ...arms([118, 118], 2), legN: [186, 92], reach: { armN: [-4, -21], armF: [-5, -21] } }),
      lie({ torso: -94, head: -96, ...arms([118, 118], 2), legN: [187, 172], reach: { armN: [-4, -21], armF: [-5, -21] } }),
    ],
  },
  seated_hamstring: {
    ...slow, fix: "hip", ground: seatY,
    props: [{ t: "chair" }],
    frames: [
      sit({ torso: 176, ...arms([22, 50]), legN: [60.5, 60.5], footN: 156, legF: [90, 0] }),
      sit({ torso: 142, head: 140, ...arms([18, 60]), legN: [60.5, 60.5], footN: 160, legF: [90, 0] }),
    ],
  },
  figure_four: {
    ...slow, fix: "hip",
    frames: [
      lie({ torso: -92, head: -94, ...arms([112, 112], 2), legF: [152, 40], legN: [120, 190], len: { legN: [0.86, 0.5] }, reach: { legN: [14, -31] } }),
      lie({ torso: -94, head: -98, ...arms([118, 118], 2), legF: [200, 110], legN: [150, 230], len: { legN: [0.86, 0.5] }, reach: { legN: [-9, -36], armN: [-8, -20], armF: [-9, -20] } }),
    ],
  },
  butterfly: {
    ...slow, view: "front", fix: "hip", top: true, ground: hipAt(155), proj: ["legN", "legF"],
    frames: ([[[104, -62], [0.82, 1.03]], [[82, -81.7], [0.92, 1.04]]] as [Limb, [number, number]][]).map(([a, len]) => fr({
      ...both([14, -20]), ...bothL(a), len: { legN: len, legF: len }, reach: { armN: [6, 3], armF: [-6, 3] },
    })),
  },
  side_inner_thigh: {
    ...slow, view: "front", fix: "aF", top: true,
    frames: [
      fr({ ...both(HIPS), ...bothL([26, 26]) }),
      fr({ torso: 178, ...both(HIPS), legN: [54, 0], legF: [43, 43], len: { legN: [0.94, 0.94] } }),
    ],
  },
  it_band_stretch: {
    ...slow, view: "front", fix: "aF",
    props: [{ t: "wall", front: true }],
    frames: [
      fr({ armN: [84, 92], armF: HIPS, legN: [-14, -10], legF: [4, 4] }),
      fr({ torso: 189, head: 184, armN: [84, 92], armF: HIPS, legN: [-24, -22], legF: [16, 16], keep: ["armN", "legN"] }),
    ],
  },
  knee_to_chest: {
    ...slow, fix: "hip",
    frames: [
      lie({ ...arms([96, 100], 2) }),
      lie({ torso: -93, head: -96, ...arms([126, 100], 2), legN: [222, 128], reach: { armN: [-14, -30], armF: [-15, -30] } }),
    ],
  },
  both_knees_to_chest: {
    ...slow, fix: "hip",
    frames: [
      lie({ ...arms([96, 100], 2) }),
      { ...supine, torso: -93, head: -96, ...arms([126, 100], 2), legN: [224, 132], legF: [222, 130], reach: { armN: [-14, -30], armF: [-15, -30] } },
    ],
  },
  knee_rolls: {
    view: "front", fix: "hip", top: true, proj: ["legN", "legF"], dur: 6, pause: 0.25, ground: hipAt(102),
    props: [{ t: "mat" }],
    frames: ([[[90, 90], [0.45, 0.86]], [[150, 62], [0.95, 0.94]], [[90, 90], [0.45, 0.86]], [[30, 118], [0.95, 0.94]]] as [Limb, [number, number]][]).map(([a, len]): Frame => ({
      torso: -90, head: -90, armN: [-176, -170], armF: [-4, -10], legN: a, legF: [-a[0], -a[1]], len: { legN: len, legF: len },
    })),
  },
  cat_cow: {
    fix: "kN", dur: 5, pause: 0.3,
    frames: [
      { ...quad, torso: 104, head: 52, hump: 1 },
      { ...quad, torso: 109, head: 140, hump: -1 },
    ],
  },
  child_pose: { ...FIGURES.cd_child },
  cobra: {
    ...slow, fix: "hip", ground: hipAt(162),
    frames: [
      { ...prone, footN: -92, footF: -92, torso: 92, head: 96, ...arms([-96, 84], 2), reach: { armN: [40, 2.6], armF: [38, 2.6] } },
      { ...prone, footN: -92, footF: -92, torso: 128, head: 142, ...arms([-50, 40], 2), reach: { armN: [40, 2.6], armF: [38, 2.6] } },
    ],
  },
  downward_dog: {
    ...slow, fix: "wN",
    frames: [
      { torso: 78, head: 80, ...arms([14, 14], 2), ...legs([-4, -50], 0), footN: 24, footF: 24 },
      { torso: 52, head: 40, ...arms([52, 52], 2), ...legs([-28, -28], 0), footN: 72, footF: 72 },
    ],
  },
  rock_back: {
    fix: "kN", dur: 4.2,
    frames: [
      { ...quad },
      { torso: 112, head: 100, ...arms([34, 34], 1), ...legs([50, -90], 0), footN: -90, footF: -90, reach: { armN: [69, 22], armF: [68, 22] } },
    ],
  },
  seated_twist: {
    view: "front", fix: "hip", top: true, dur: 6, pause: 0.25,
    props: [{ t: "chair" }, { t: "turn", at: "head", dx: 0, dy: 4, r: 21, from: 128, to: 232, both: true }],
    frames: [0, 1, 0, -1].map((k) => sitFr({
      torso: 180 - k, look: k, ...both([10, -150]), reach: { armN: [-9 + 7 * k, -40], armF: [9 + 7 * k, -40] },
    })),
  },
  seated_forward_fold: {
    ...slow, fix: "hip", ground: seatY,
    props: [{ t: "chair" }],
    frames: [
      sit({ torso: 176, ...arms([26, 58]) }),
      sit({ torso: 108, head: 92, ...arms([-8, -6]) }),
    ],
  },
  side_bend: {
    view: "front", fix: "hip", dur: 5.6, pause: 0.22,
    frames: [
      fr({ ...both([8, 5]), ...bothL([9, 9]) }),
      fr({ torso: 158, head: 156, armN: [2, -2], armF: [24, 26], ...bothL([9, 9]) }),
      fr({ ...both([8, 5]), ...bothL([9, 9]) }),
      fr({ torso: 202, head: 204, armF: [2, -2], armN: [24, 26], ...bothL([9, 9]) }),
    ],
  },
  neck_side: {
    ...slow, view: "front", fix: "hip", top: true,
    props: [{ t: "chair" }],
    frames: [
      sitFr({ armN: [16, 4], armF: [4, -140], head: 180, reach: { armF: [9, -47] } }),
      sitFr({ armN: [16, 4], armF: [4, -140], head: 206, reach: { armF: [9, -47] } }),
    ],
  },
  neck_rotation: {
    view: "front", fix: "hip", top: true, dur: 6, pause: 0.25,
    props: [{ t: "chair" }, { t: "turn", at: "head", dx: 0, dy: 4, r: 21, from: 128, to: 232, both: true }],
    frames: [0, 1, 0, -1].map((k) => sitFr({ look: k, ...both([18, -2]) })),
  },
  shoulder_rolls: {
    fix: "hip", dur: 2.8, pause: 0,
    props: [{ t: "turn", at: "sh", dx: 0, dy: 0, r: 17, from: 30, to: 250 }],
    frames: ([[0, 5], [6, 0], [0, -5], [-3, 0]] as [number, number][]).map((shrug, i) => s({
      ...arms([4, 10], 6), shrug, legN: i === 1 ? [24, -26] : [0, 0], legF: i === 3 ? [24, -26] : [2, 2], footN: i === 1 ? 60 : 90, footF: i === 3 ? 60 : 90,
    })),
  },
  shoulder_cross_stretch: {
    ...slow, view: "front", fix: "hip", top: true,
    frames: [
      fr({ armN: [-60, -84], armF: [22, -170], len: { armN: [0.8, 1] } }),
      fr({ armN: [-90, -92], armF: [16, -176], len: { armN: [0.9, 1] } }),
    ],
  },
  doorway_chest: {
    ...slow, view: "front", fix: "aN", top: true,
    props: [{ t: "posts" }],
    frames: [
      fr({ ...both([88, 178]), ...bothL([6, 6]) }),
      fr({ ...both([104, 178]), legN: [10, 2], legF: [6, 6], len: { legN: [0.9, 0.96], legF: [0.94, 0.94] }, keep: ["armN", "armF"] }),
    ],
  },
  chest_stretch_sit: {
    ...slow, view: "front", fix: "hip", top: true,
    props: [{ t: "chair" }],
    frames: [
      sitFr({ ...both([18, -4]) }),
      sitFr({ ...both([72, 88]), shrug: [-2, 0] }),
    ],
  },
  towel_shoulder_stretch: {
    ...slow, view: "front", fix: "hip", fromBack: true, top: true,
    props: [{ t: "strap", from: "wN", to: "wF" }],
    frames: [
      fr({ armN: [160, -42], armF: [26, -96] }),
      fr({ armN: [172, -30], armF: [36, -124] }),
    ],
  },
  sleeper_stretch: {
    ...slow, view: "front", fix: "hip", top: true, proj: ["armF"], ground: hipAt(142),
    frames: [
      lieSide({ armF: [0, 180], armN: [10, -120], len: { armF: [0.4, 0.92] }, reach: { armN: [-46, 0] } }),
      lieSide({ armF: [0, 180], armN: [10, -120], len: { armF: [0.4, 0.22] }, reach: { armN: [-46, 15] } }),
    ],
  },
  pendulum: {
    fix: "hip", dur: 2.6, pause: 0,
    props: [{ t: "chairHold", at: "wF" }],
    frames: [
      s({ torso: 118, head: 122, armN: [-24, -26], armF: [48, 56], legN: [-6, -14], legF: [20, -4] }),
      s({ torso: 118, head: 122, armN: [20, 24], armF: [48, 56], legN: [-6, -14], legF: [20, -4] }),
    ],
  },
  wrist_stretch: {
    fix: "hip", dur: 7, pause: 0.45,
    frames: [
      s({ armN: [86, 88], armF: [62, 116], wrist: -72 }),
      s({ armN: [86, 88], armF: [62, 116], wrist: 72 }),
    ],
  },
  ankle_pumps: {
    fix: "hip", dur: 2.6,
    props: [{ t: "pillow", at: "aN", dx: -10, dy: 7 }],
    frames: [
      { ...supine, legN: [94, 94], legF: [93, 93], footN: 214, footF: 214 },
      { ...supine, legN: [94, 94], legF: [93, 93], footN: 124, footF: 124 },
    ],
  },
  ankle_circles: {
    fix: "hip", ground: seatY, dur: 3.2, pause: 0,
    props: [{ t: "chair" }, { t: "turn", at: "aN", dx: 8, dy: 4, r: 15, from: -30, to: 220 }],
    frames: [150, 122, 74, 104].map((footN) => sit({ ...arms([-8, 34]), legN: [92, 40], footN, legF: [90, 0] })),
  },
  towel_foot_stretch: {
    ...slow, fix: "hip",
    props: [{ t: "strap", from: "wN", to: "tN" }],
    frames: [
      s({ torso: 178, ...arms([44, 74], 2), legN: [91, 91], footN: 168, legF: [89, 90] }),
      s({ torso: 186, ...arms([20, 84], 2), legN: [91, 91], footN: 206, legF: [89, 90] }),
    ],
  },
  towel_curl: {
    fix: "hip", ground: seatY, dur: 2.6,
    props: [{ t: "chair" }, { t: "towel", at: "aN" }],
    frames: [
      sit({ ...arms([-8, 34]), footN: 112 }),
      sit({ ...arms([-8, 34]), footN: 72 }),
    ],
  },
  foot_ball_roll: {
    fix: "hip", ground: seatY, dur: 2.8, pause: 0.05,
    props: [{ t: "chair" }, { t: "ball", look: "tennis", r: 5, pts: [[32, 5], [48, 5]] }],
    frames: [
      sit({ ...arms([-8, 34]), legN: [104, 0], footN: 90, reach: { legN: [28, 21] } }),
      sit({ ...arms([-8, 34]), legN: [96, 26], footN: 96, reach: { legN: [46, 21] } }),
    ],
  },
  thread_the_needle: {
    ...slow, fix: "kN",
    frames: [
      { ...quad },
      { ...quad, torso: 70, head: 66, armN: [-60, -88], armF: [96, 60], legN: [-6, -90], legF: [-6, -90], reach: { armF: [66, 28] } },
    ],
  },

  // ---------------- МУВОЗИНАТ ----------------
  one_leg_stand: {
    ...slow, fix: "aF",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ ...arms([64, 104], 2), legN: [0, 0], legF: [3, -5] }),
      s({ ...arms([64, 104], 2), legN: [52, -36], footN: 54, legF: [3, -5] }),
    ],
  },
  heel_toe_walk: {
    fix: "hip", ground: hipAt(100), dur: 4.4, pause: 0.08,
    props: [{ t: "road", deg: 0 }],
    frames: ([[7, 64, -7, 64], [0, 64, 6, 57], [-7, 64, 7, 64], [6, 57, 0, 64]] as number[][]).map(([a, b, c, d]) => s({
      armN: [30, 36], armF: [-30, -36], legN: [8, 0], legF: [8, 0], footN: 90, footF: 90, reach: { legN: [a, b], legF: [c, d] },
    })),
  },
  sideways_walk: {
    view: "front", dur: 3.2, pause: 0.12, top: true,
    props: [{ t: "arrow", at: "hip", dx: 52, dy: 8, a: 90 }],
    frames: [
      fr({ ...both(HIPS), ...bothL([4, 2]), len: { legN: [0.96, 0.96], legF: [0.96, 0.96] }, fix: "aF" }),
      fr({ ...both(HIPS), legN: [22, 14], legF: [8, 2], len: { legN: [0.98, 0.96], legF: [0.93, 0.94] }, fix: "aF" }),
    ],
  },
  grapevine: {
    view: "front", fix: "hip", dur: 4, pause: 0.08, top: true,
    props: [{ t: "line" }],
    frames: [
      fr({ ...both([64, 80]), ...bothL([14, 10]) }),
      fr({ ...both([64, 80]), legN: [-20, -14], legF: [4, 2], len: { legN: [1, 0.98], legF: [0.96, 0.97] } }),
      fr({ ...both([64, 80]), ...bothL([14, 10]) }),
      fr({ ...both([64, 80]), legF: [-20, -14], legN: [4, 2], len: { legF: [1, 0.98], legN: [0.96, 0.97] } }),
    ],
  },
  tandem_stand: {
    ...slow, fix: "aN",
    props: [{ t: "chairHold" }],
    frames: [
      s({ ...hold, legN: [4, 2], legF: [-2, -4] }),
      s({ ...hold, legN: [8, 4], legF: [-6, -7], keep: ["armN", "armF"] }),
    ],
  },
  backwards_walk: {
    fix: "hip", dur: 2.8, pause: 0,
    props: [{ t: "road", deg: 0, back: true }, { t: "arrow", at: "hip", dx: -50, dy: -26, a: -90 }],
    frames: [
      s({ torso: 182, armN: [-12, -4], armF: [14, 22], legN: [12, 0], legF: [-14, -26], footF: 62 }),
      s({ torso: 182, armN: [14, 22], armF: [-12, -4], legN: [-14, -26], footN: 62, legF: [12, 0] }),
    ],
  },
  heel_walk: {
    fix: "hip", dur: 2.4, pause: 0,
    props: [{ t: "road", deg: 0 }],
    frames: [
      s({ armN: [30, 40], armF: [-28, -34], legN: [15, 10], legF: [-10, -16], footN: 128, footF: 118 }),
      s({ armN: [30, 40], armF: [-28, -34], legN: [-10, -16], legF: [15, 10], footN: 118, footF: 128 }),
    ],
  },
  toe_walk: {
    fix: "hip", dur: 2.4, pause: 0,
    props: [{ t: "road", deg: 0 }],
    frames: [
      s({ armN: [30, 40], armF: [-28, -34], legN: [14, 6], legF: [-9, -16], footN: 46, footF: 34 }),
      s({ armN: [30, 40], armF: [-28, -34], legN: [-9, -16], legF: [14, 6], footN: 34, footF: 46 }),
    ],
  },
  figure_eight_walk: {
    fix: "hip", dur: 2.2, pause: 0,
    props: [{ t: "eight" }, { t: "cones", dx: 42 }],
    frames: walk({}, [18, 8], [-14, -26], [18, 26], [-18, -8]),
  },
  tai_chi: {
    view: "front", fix: "aN", dur: 9, pause: 0.03, top: true,
    frames: [
      fr({ torso: 180, ...both([44, 92]), ...bothL([28, 14]), len: { legN: [0.95, 0.96], legF: [0.95, 0.96] } }),
      fr({ torso: 178, head: 176, armN: [74, 128], armF: [34, -28], legN: [44, 2], legF: [38, 32], len: { legN: [0.94, 0.95] } }),
      fr({ torso: 180, ...both([80, 104]), ...bothL([28, 14]), len: { legN: [0.95, 0.96], legF: [0.95, 0.96] } }),
      fr({ torso: 182, head: 184, armF: [74, 128], armN: [34, -28], legF: [44, 2], legN: [38, 32], len: { legF: [0.94, 0.95] } }),
    ],
  },
  seated_march: {
    fix: "hip", ground: seatY, dur: 2.4, pause: 0.12,
    props: [{ t: "chair" }],
    frames: [
      sit({ ...arms([-10, 20]), legN: [118, 8], footN: 84 }),
      sit({ ...arms([-10, 20]), legF: [116, 6], footF: 84 }),
    ],
  },
  seated_arm_raise: {
    view: "front", fix: "hip", top: true, dur: 7, pause: 0.25,
    props: [{ t: "chair" }],
    frames: [
      sitFr({ ...both([16, 0]) }),
      sitFr({ armN: [90, 90], armF: [16, 0] }),
      sitFr({ armN: [16, 0], armF: [90, 90] }),
      sitFr({ ...both([168, 178]) }),
    ],
  },
};
