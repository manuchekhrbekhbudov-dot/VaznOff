import { VIEW, type Figure, type Frame, type Limb } from "./model";

/**
 * Ҳолатҳои машқҳо (аз паҳлӯ, рӯй ба рост). Ҳар машқ 2+ кадр дорад: аввал → охир.
 * Кунҷҳо: 0 поён, 90 пеш, 180 боло, -90 қафо.
 */

const stand: Frame = { torso: 180, armN: [4, 4], armF: [-4, -4], legN: [0, 0], legF: [2, 2] };
const s = (o: Partial<Frame>): Frame => ({ ...stand, ...o });
const two = (a: Limb, d = 3): { N: Limb; F: Limb } => ({ N: a, F: [a[0] - d, a[1] - d] });
const arms = (a: Limb, d = 3) => { const t = two(a, d); return { armN: t.N, armF: t.F }; };
const legs = (a: Limb, d = 3) => { const t = two(a, d); return { legN: t.N, legF: t.F }; };

// Хобида ба пушт, сар ба чап
const supine: Frame = { torso: -90, head: -90, armN: [90, 90], armF: [88, 88], legN: [90, 90], legF: [88, 88] };
// Хобида ба шикам, сар ба рост
const prone: Frame = { torso: 90, head: 95, armN: [92, 92], armF: [90, 90], legN: [-90, -90], legF: [-88, -88] };

// Педали велосипед (нисбат ба кос): марказ (16, 40), радиус 12
const pedal = (deg: number): [number, number] => [16 + 12 * Math.sin((deg * Math.PI) / 180), 40 + 12 * Math.cos((deg * Math.PI) / 180) - 4];

// Эллипсоид: пой дар байзаи паст мегардад
const glide = (deg: number): [number, number] => [3 + 19 * Math.sin((deg * Math.PI) / 180), 57 + 5 * Math.cos((deg * Math.PI) / 180)];

// Отжимание: болои / поёни
const pushTop = (torso: number): Frame => ({ torso, head: torso, ...arms([0, 0], 2), ...legs([torso - 180, torso - 180], 0) });

export const FIGURES: Record<string, Figure> = {
  // ---------------- ПОЙҲО ----------------
  squat_bw: {
    frames: [s({ ...arms([10, 10]) }), s({ torso: 142, ...arms([96, 96]), ...legs([82, -28], 2) })],
  },
  goblet_squat: {
    props: [{ t: "db", at: "N", look: "rod" }],
    frames: [s({ ...arms([18, 168], 2) }), s({ torso: 150, ...arms([48, 176], 2), ...legs([82, -28], 2) })],
  },
  lunge_bw: {
    fix: "tF",
    frames: [s({ armN: [4, 4], armF: [-4, -4] }), s({ legN: [80, 2], legF: [-12, -84], footF: 76, armN: [2, 2], armF: [-2, -2] })],
  },
  lunge_db: {
    fix: "tF",
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([2, 2], 0) }), s({ legN: [80, 2], legF: [-12, -84], footF: 76, ...arms([2, 2], 0) })],
  },
  rdl_db: {
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([2, 2], 0) }), s({ torso: 108, head: 115, ...arms([0, 0], 0), ...legs([14, -6], 1) })],
  },
  glute_bridge: {
    fix: "sh",
    frames: [
      { ...supine, legN: [128, 22], legF: [126, 20] },
      { ...supine, torso: -55, head: -80, legN: [112, 10], legF: [110, 8], keep: ["legN", "legF"] },
    ],
  },
  step_up: {
    props: [{ t: "box", under: "aN" }],
    frames: [
      s({ torso: 172, legN: [62, -12], legF: [0, 0] }),
      s({ legN: [0, 0], legF: [6, -20], ground: { joint: "aN", y: "prop" } }),
    ],
  },
  leg_press: {
    fix: "hip",
    ground: { joint: "hip", y: 128, center: true },
    props: [{ t: "seat", under: "hip", back: -130 }, { t: "footplate", angle: 45 }],
    frames: [
      { torso: -135, head: -150, armN: [40, 70], armF: [38, 68], legN: [168, 100], legF: [166, 98], footN: 225, footF: 223 },
      { torso: -135, head: -150, armN: [40, 70], armF: [38, 68], legN: [140, 134], legF: [138, 132], footN: 225, footF: 223 },
    ],
  },
  barbell_squat: {
    props: [{ t: "plate", at: "sh" }],
    frames: [s({ ...arms([-28, 150], 2) }), s({ torso: 140, armN: [0, 120], armF: [-2, 118], ...legs([82, -28], 2) })],
  },
  calf_raise: {
    frames: [s({ ...arms([2, 2]) }), s({ ...arms([2, 2]), footN: 45, footF: 47 })],
    dur: 2.4,
  },
  sumo_squat_db: {
    view: "front",
    props: [{ t: "db", at: "N", look: "rod" }],
    frames: [
      { torso: 180, armN: [-12, -12], armF: [-12, -12], legN: [28, 28], legF: [28, 28] },
      { torso: 180, armN: [-12, -12], armF: [-12, -12], legN: [70, 4], legF: [70, 4] },
    ],
  },
  wall_sit: {
    hold: true,
    props: [{ t: "wall" }],
    frames: [s({ ...legs([90, 0], 0), ...arms([88, 88]) })],
  },

  // ---------------- СИНА ----------------
  pushup: {
    fix: "tN",
    frames: [pushTop(111), { ...pushTop(96), armN: [-120, 30], armF: [-122, 28], keep: ["armN", "armF"] }],
  },
  pushup_knee: {
    fix: "kN",
    frames: [
      { torso: 126, head: 126, ...arms([0, 0], 2), ...legs([-54, -150], 0), footN: -70, footF: -70 },
      { torso: 104, head: 104, armN: [-120, 30], armF: [-122, 28], ...legs([-76, -150], 0), footN: -70, footF: -70, keep: ["armN", "armF"] },
    ],
  },
  pushup_incline: {
    fix: "tN",
    props: [{ t: "bench", under: ["wN"], minW: 40 }],
    frames: [pushTop(128), { ...pushTop(110), armN: [-120, 30], armF: [-122, 28], keep: ["armN", "armF"] }],
  },
  db_bench_press: {
    fix: "aN",
    props: [{ t: "bench", under: ["hip", "sh", "head"] }, { t: "db", at: "both" }],
    frames: [
      { ...supine, ...arms([180, 180], 0), legN: [100, -10], legF: [98, -12] },
      { ...supine, armN: [-8, 178], armF: [-10, 176], legN: [100, -10], legF: [98, -12] },
    ],
  },
  bench_press: {
    fix: "aN",
    props: [{ t: "bench", under: ["hip", "sh", "head"] }, { t: "plate", at: "wN" }],
    frames: [
      { ...supine, ...arms([180, 180], 0), legN: [100, -10], legF: [98, -12] },
      { ...supine, armN: [-12, 172], armF: [-14, 170], legN: [100, -10], legF: [98, -12] },
    ],
  },
  db_fly: {
    fix: "aN",
    props: [{ t: "bench", under: ["hip", "sh", "head"] }, { t: "db", at: "both" }],
    frames: [
      { ...supine, armN: [176, 182], armF: [174, 180], legN: [100, -10], legF: [98, -12] },
      { ...supine, armN: [100, 80], armF: [-100, -80], legN: [100, -10], legF: [98, -12] },
    ],
  },
  band_chest_press: {
    props: [{ t: "band", from: [-46, 8], both: true }],
    frames: [s({ armN: [-40, 92], armF: [-44, 88] }), s({ ...arms([90, 90]) })],
  },

  // ---------------- ПУШТ ----------------
  db_row_one_arm: {
    props: [{ t: "bench", under: ["kF", "wF"] }, { t: "db", at: "N" }],
    frames: [
      { torso: 98, head: 100, armN: [0, 0], armF: [4, 4], legN: [12, -2], legF: [0, -90], footF: -90 },
      { torso: 98, head: 100, armN: [-130, 6], armF: [4, 4], legN: [12, -2], legF: [0, -90], footF: -90 },
    ],
  },
  db_row_bent: {
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ torso: 118, head: 125, ...arms([0, 0]), ...legs([22, -10], 2) }),
      s({ torso: 118, head: 125, ...arms([-125, 10]), ...legs([22, -10], 2) }),
    ],
  },
  pullup: {
    fix: "wN",
    ground: { joint: "wN", y: VIEW.bar, center: true },
    props: [{ t: "bar" }],
    frames: [
      s({ ...arms([178, 178], 0), ...legs([20, -60], 2) }),
      s({ armN: [55, 160], armF: [53, 158], ...legs([20, -60], 2) }),
    ],
  },
  inverted_row: {
    fix: "aN",
    props: [{ t: "bar", low: true }],
    frames: [
      { torso: -112, head: -112, ...arms([180, 180], 0), ...legs([68, 68], 0) },
      { torso: -126, head: -122, armN: [-20, 175], armF: [-22, 173], ...legs([54, 54], 0), keep: ["armN", "armF"] },
    ],
  },
  lat_pulldown: {
    props: [{ t: "seat", under: "hip" }, { t: "cable", to: [10, -76] }],
    frames: [
      s({ ...arms([172, 172], 2), ...legs([90, 0], 2) }),
      s({ armN: [30, 170], armF: [28, 168], ...legs([90, 0], 2) }),
    ],
  },
  cable_row: {
    fix: "hip",
    props: [{ t: "seat", under: "hip" }, { t: "cable", to: [110, 26] }, { t: "footplate", angle: 0 }],
    frames: [
      { torso: 160, head: 165, ...arms([92, 92], 2), ...legs([80, 98], 2) },
      { torso: 184, head: 180, armN: [-35, 100], armF: [-37, 98], ...legs([80, 98], 2) },
    ],
  },
  band_row: {
    props: [{ t: "band", from: [70, 20], both: true }],
    frames: [s({ ...arms([86, 86]) }), s({ armN: [-35, 96], armF: [-38, 93] })],
  },
  superman: {
    fix: "hip",
    frames: [prone, { ...prone, torso: 98, head: 108, armN: [110, 112], armF: [108, 110], legN: [-102, -104], legF: [-100, -102] }],
  },

  // ---------------- КИФТ ----------------
  db_shoulder_press: {
    view: "front",
    props: [{ t: "db", at: "both" }],
    frames: [
      { torso: 180, armN: [92, 178], armF: [92, 178], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [168, 186], armF: [168, 186], legN: [6, 6], legF: [6, 6] },
    ],
  },
  lateral_raise: {
    view: "front",
    props: [{ t: "db", at: "both", look: "plate" }],
    frames: [
      { torso: 180, armN: [10, 6], armF: [10, 6], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [86, 82], armF: [86, 82], legN: [6, 6], legF: [6, 6] },
    ],
  },
  band_pull_apart: {
    view: "front",
    props: [{ t: "bandBetween" }],
    frames: [
      { torso: 180, armN: [40, -80], armF: [40, -80], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [90, 90], armF: [90, 90], legN: [6, 6], legF: [6, 6] },
    ],
  },
  pike_pushup: {
    fix: "tN",
    frames: [
      { torso: 50, head: 40, ...arms([44, 44], 2), ...legs([-40, -40], 0), footN: 30, footF: 30 },
      { torso: 38, head: 28, armN: [-40, 60], armF: [-42, 58], ...legs([-40, -40], 0), footN: 30, footF: 30, keep: ["armN", "armF"] },
    ],
  },

  // ---------------- ДАСТҲО ----------------
  db_curl: {
    props: [{ t: "db", at: "both" }],
    frames: [s({ ...arms([4, 4]) }), s({ ...arms([10, 160]) })],
  },
  hammer_curl: {
    props: [{ t: "db", at: "both", look: "rod" }],
    frames: [s({ ...arms([4, 4]) }), s({ ...arms([10, 160]) })],
  },
  overhead_triceps: {
    props: [{ t: "db", at: "N", look: "rod" }],
    frames: [s({ ...arms([172, 10], 2) }), s({ ...arms([172, 178], 2) })],
  },
  triceps_kickback: {
    props: [{ t: "db", at: "both" }],
    frames: [
      s({ torso: 125, head: 130, armN: [-70, 10], armF: [-73, 7], ...legs([22, -10], 2) }),
      s({ torso: 125, head: 130, armN: [-70, -66], armF: [-73, -69], ...legs([22, -10], 2) }),
    ],
  },
  bench_dips: {
    fix: "aN",
    props: [{ t: "bench", under: ["wN"], minW: 26 }],
    frames: [
      { torso: 180, ...arms([-28, -28], 0), legN: [70, 10], legF: [68, 8] },
      { torso: 176, armN: [-120, 10], armF: [-120, 10], legN: [96, 20], legF: [94, 18], keep: ["armN", "armF"] },
    ],
  },
  band_curl: {
    props: [{ t: "band", from: "tN", both: true }],
    frames: [s({ ...arms([4, 4]) }), s({ ...arms([10, 160]) })],
  },

  // ---------------- МИЁН ----------------
  plank: {
    hold: true,
    fix: "tN",
    frames: [{ torso: 98, head: 100, armN: [-10, 90], armF: [-12, 88], ...legs([-82, -82], 0) }],
  },
  side_plank: {
    hold: true,
    view: "front",
    fix: "aN",
    frames: [{ torso: -112, head: -112, armN: [180, 180], armF: [0, 0], legN: [68, 68], legF: [-68, -68] }],
  },
  bicycle_crunch: {
    fix: "hip",
    dur: 2.2,
    frames: [
      { ...supine, torso: -110, head: -120, armN: [-160, 20], armF: [-162, 18], legN: [140, 52], legF: [100, 85] },
      { ...supine, torso: -112, head: -120, armN: [-160, 20], armF: [-162, 18], legN: [100, 85], legF: [140, 52] },
    ],
  },
  leg_raise: {
    fix: "hip",
    frames: [
      { ...supine, armN: [92, 92], armF: [90, 90], legN: [96, 96], legF: [95, 95] },
      { ...supine, armN: [92, 92], armF: [90, 90], legN: [175, 175], legF: [174, 174] },
    ],
  },
  dead_bug: {
    fix: "hip",
    frames: [
      { ...supine, armN: [180, 180], armF: [180, 180], legN: [180, 90], legF: [180, 90] },
      { ...supine, armN: [180, 180], armF: [-95, -95], legN: [110, 100], legF: [180, 90] },
    ],
  },
  bird_dog: {
    fix: "kF",
    frames: [
      { torso: 90, head: 95, ...arms([0, 0], 0), ...legs([0, -90], 0), footN: -90, footF: -90 },
      { torso: 90, head: 98, armN: [0, 0], armF: [90, 90], legN: [-90, -90], legF: [0, -90], footN: -70, footF: -90 },
    ],
  },
  mountain_climber: {
    fix: "wN",
    dur: 1.4,
    pause: 0.15,
    frames: [
      { torso: 108, head: 108, ...arms([0, 0], 2), legN: [60, -40], legF: [-72, -72], footN: 20 },
      { torso: 108, head: 108, ...arms([0, 0], 2), legN: [-72, -72], legF: [60, -40], footF: 20 },
    ],
  },

  // ---------------- ТАМОМИ БАДАН ----------------
  burpee: {
    dur: 4,
    pause: 0.25,
    frames: [
      s({ ...arms([4, 4]) }),
      s({ torso: 130, head: 120, ...arms([20, 20], 2), ...legs([120, -20], 2), fix: "aN", reach: { armN: [26, 14], armF: [24, 14] } }),
      { ...pushTop(110), fix: "wN" },
      s({ torso: 130, head: 120, ...arms([20, 20], 2), ...legs([120, -20], 2), fix: "wN", reach: { armN: [26, 14], armF: [24, 14] } }),
      s({ ...arms([170, 170], 4), lift: 10, fix: "aN" }),
    ],
  },
  jumping_jack: {
    view: "front",
    dur: 1.1,
    pause: 0.1,
    frames: [
      { torso: 180, armN: [10, 8], armF: [10, 8], legN: [4, 4], legF: [4, 4] },
      { torso: 180, armN: [150, 160], armF: [150, 160], legN: [22, 22], legF: [22, 22], fix: "hip", lift: 0 },
    ],
    fix: "hip",
  },
  jump_squat: {
    dur: 2,
    frames: [
      s({ torso: 145, ...arms([-35, -30]), ...legs([82, -28], 2) }),
      s({ ...arms([160, 160]), lift: 12, footN: 40, footF: 42 }),
    ],
  },
  high_knees: {
    dur: 0.9,
    pause: 0.1,
    fix: "hip",
    frames: [
      s({ armN: [-40, 60], armF: [40, 140], legN: [92, -10], legF: [0, 0], footN: 60 }),
      s({ armN: [40, 140], armF: [-40, 60], legN: [0, 0], legF: [92, -10], footF: 60 }),
    ],
  },
  brisk_walk: {
    dur: 1.4,
    pause: 0,
    fix: "hip",
    frames: [
      s({ armN: [-30, 10], armF: [30, 70], legN: [25, 10], legF: [-20, -40] }),
      s({ armN: [30, 70], armF: [-30, 10], legN: [-20, -40], legF: [25, 10] }),
    ],
  },
  stationary_bike: {
    fix: "hip",
    ground: { joint: "hip", y: 98, center: true },
    props: [{ t: "bike" }],
    dur: 1.6,
    pause: 0,
    frames: [0, 90, 180, 270].map((a) => ({
      torso: 158, head: 160, ...arms([70, 90], 2), legN: [70, -10], legF: [70, -10],
      reach: { legN: pedal(a), legF: pedal(a + 180) },
    })),
  },
  treadmill_incline: {
    fix: "hip",
    props: [{ t: "treadmill" }],
    ground: { joint: "hip", y: 98, center: true },
    dur: 1.5,
    pause: 0,
    frames: [
      s({ torso: 172, armN: [-25, 15], armF: [30, 80], legN: [30, 10], legF: [-18, -30] }),
      s({ torso: 172, armN: [30, 80], armF: [-25, 15], legN: [-18, -30], legF: [30, 10] }),
    ],
  },
  jump_rope: {
    view: "front",
    dur: 0.95,
    pause: 0,
    fix: "hip",
    props: [{ t: "rope" }],
    frames: [
      { torso: 180, armN: [14, 62], armF: [14, 62], legN: [3, 3], legF: [3, 3], lift: 11 },
      { torso: 180, armN: [18, 66], armF: [18, 66], legN: [9, -3], legF: [9, -3], lift: 0 },
    ],
  },
  kettlebell_swing: {
    dur: 2,
    pause: 0.12,
    props: [{ t: "kettlebell" }],
    frames: [
      s({ torso: 116, head: 126, ...arms([-30, -34], 3), ...legs([34, -20], 2) }),
      s({ ...arms([88, 90], 2), ...legs([1, 0], 2) }),
    ],
  },
  running: {
    dur: 0.86,
    pause: 0,
    fix: "hip",
    props: [{ t: "road", deg: 0 }],
    frames: [
      s({ torso: 171, head: 174, armN: [-52, 40], armF: [34, 128], legN: [66, -34], legF: [-20, -72], footN: 62 }),
      s({ torso: 171, head: 174, armN: [34, 128], armF: [-52, 40], legN: [-20, -72], legF: [66, -34], footF: 62 }),
    ],
  },
  uphill_walk: {
    dur: 1.7,
    pause: 0,
    fix: "hip",
    ground: { joint: "hip", y: 100, center: true },
    props: [{ t: "road", deg: 10 }],
    frames: [
      s({ torso: 168, head: 172, armN: [-32, 8], armF: [30, 78], legN: [36, 2], legF: [-14, -32], footN: 98, footF: 72, reach: { legN: [20, 60], legF: [-22, 62] } }),
      s({ torso: 168, head: 172, armN: [0, 40], armF: [0, 40], legN: [10, -4], legF: [40, -52], footN: 98, footF: 74, reach: { legN: [-1, 64] } }),
      s({ torso: 168, head: 172, armN: [30, 78], armF: [-32, 8], legN: [-14, -32], legF: [36, 2], footN: 72, footF: 98, reach: { legN: [-22, 62], legF: [20, 60] } }),
      s({ torso: 168, head: 172, armN: [0, 40], armF: [0, 40], legN: [40, -52], legF: [10, -4], footN: 74, footF: 98, reach: { legF: [-1, 64] } }),
    ],
  },
  stair_climb: {
    dur: 1.3,
    pause: 0,
    fix: "hip",
    ground: { joint: "hip", y: 90, center: true },
    props: [{ t: "stairs" }],
    frames: [
      s({ torso: 170, head: 174, armN: [-40, 34], armF: [34, 118], legN: [62, -12], legF: [-6, -16], footF: 74, reach: { legN: [22, 47], legF: [-12, 63.6] } }),
      s({ torso: 170, head: 174, armN: [0, 80], armF: [0, 80], legN: [28, -12], legF: [54, -52], footF: 66, reach: { legN: [5, 55.3] } }),
      s({ torso: 170, head: 174, armN: [34, 118], armF: [-40, 34], legN: [-6, -16], legF: [62, -12], footN: 74, reach: { legN: [-12, 63.6], legF: [22, 47] } }),
      s({ torso: 170, head: 174, armN: [0, 80], armF: [0, 80], legN: [54, -52], legF: [28, -12], footN: 66, reach: { legF: [5, 55.3] } }),
    ],
  },
  elliptical: {
    fix: "hip",
    ground: { joint: "hip", y: 95, center: true },
    props: [{ t: "elliptical" }],
    dur: 1.8,
    pause: 0,
    frames: [0, 90, 180, 270].map((a) => {
      const k = Math.sin((a * Math.PI) / 180);
      return s({
        torso: 176, armN: [18 - 22 * k, 78 - 14 * k], armF: [18 + 22 * k, 78 + 14 * k], legN: [20, -8], legF: [20, -8],
        reach: { legN: glide(a), legF: glide(a + 180) },
      });
    }),
  },
  bike_outdoor: {
    fix: "hip",
    ground: { joint: "hip", y: 98, center: true },
    props: [{ t: "bicycle" }],
    dur: 1.5,
    pause: 0,
    frames: [0, 90, 180, 270].map((a) => ({
      torso: 150, head: 162, ...arms([60, 74], 2), legN: [70, -10], legF: [70, -10],
      reach: { legN: pedal(a), legF: pedal(a + 180) },
    })),
  },
  // ---------------- ГАРМКУНӢ ВА КАШИШ (қадамҳои тренировка) ----------------
  wu_march: {
    dur: 1.3,
    pause: 0.1,
    fix: "hip",
    frames: [
      s({ armN: [-30, 30], armF: [30, 100], legN: [70, -20], legF: [0, 0], footN: 50 }),
      s({ armN: [30, 100], armF: [-30, 30], legN: [0, 0], legF: [70, -20], footF: 50 }),
    ],
  },
  wu_arm_circles: {
    view: "front",
    dur: 2.4,
    pause: 0,
    fix: "hip",
    frames: [
      { torso: 180, armN: [12, 12], armF: [12, 12], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [90, 90], armF: [90, 90], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [168, 168], armF: [168, 168], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [90, 90], armF: [90, 90], legN: [6, 6], legF: [6, 6] },
    ],
  },
  wu_hip_circles: {
    view: "front",
    dur: 2.4,
    pause: 0,
    fix: "aN",
    frames: [
      { torso: 172, armN: [40, -40], armF: [40, -40], legN: [10, 10], legF: [10, 10] },
      { torso: 188, armN: [40, -40], armF: [40, -40], legN: [10, 10], legF: [10, 10] },
    ],
  },
  wu_wall_push: {
    fix: "tN",
    props: [{ t: "wall", front: true }],
    frames: [
      s({ torso: 160, head: 165, ...arms([96, 96], 2), ...legs([-18, -18], 0) }),
      { ...s({ torso: 150, head: 155, ...legs([-26, -26], 0) }), armN: [-60, 110], armF: [-62, 108], keep: ["armN", "armF"] },
    ],
  },
  wu_leg_swings: {
    fix: "aF",
    dur: 1.6,
    pause: 0.05,
    frames: [
      s({ armN: [60, 60], armF: [-6, -6], legN: [55, 55], footN: 70 }),
      s({ armN: [60, 60], armF: [-6, -6], legN: [-30, -30], footN: 10 }),
    ],
  },
  cd_walk: {
    dur: 2.4,
    pause: 0,
    fix: "hip",
    frames: [
      s({ armN: [-18, -8], armF: [18, 26], legN: [18, 8], legF: [-14, -26] }),
      s({ armN: [18, 26], armF: [-18, -8], legN: [-14, -26], legF: [18, 8] }),
    ],
  },
  cd_hamstring: {
    fix: "aF",
    dur: 4,
    pause: 0.5,
    frames: [
      s({ legN: [30, 30], footN: 100, legF: [-4, -4], ...arms([4, 4]) }),
      s({ torso: 128, head: 120, legN: [30, 30], footN: 100, legF: [-4, -6], ...arms([40, 40]) }),
    ],
  },
  cd_quad: {
    fix: "aN",
    dur: 4,
    pause: 0.5,
    frames: [
      s({ legN: [0, 0], legF: [0, 0], armN: [60, 60], armF: [-8, -8] }),
      s({ legN: [0, 0], legF: [-8, -170], footF: -150, armN: [60, 60], armF: [-35, -10] }),
    ],
  },
  cd_chest: {
    dur: 4,
    pause: 0.5,
    frames: [
      s({ armN: [-60, -60], armF: [-4, -4] }),
      s({ torso: 176, armN: [-96, -96], armF: [-4, -4] }),
    ],
  },
  cd_shoulder: {
    view: "front",
    dur: 4,
    pause: 0.5,
    fix: "hip",
    frames: [
      { torso: 180, armN: [10, 10], armF: [10, 8], legN: [6, 6], legF: [6, 6] },
      { torso: 180, armN: [-86, -86], armF: [-40, -120], legN: [6, 6], legF: [6, 6] },
    ],
  },
  cd_child: {
    hold: true,
    fix: "kN",
    frames: [{ torso: 74, head: 64, armN: [70, 70], armF: [68, 68], legN: [40, -90], legF: [38, -92], footN: -90, footF: -90 }],
  },
};
