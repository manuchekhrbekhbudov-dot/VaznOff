import type { Frame, Ground, Limb } from "./model";

/** Ҳолатҳои асосӣ, ки ҳар ду файли расмҳо (poses.ts, poses-more.ts) истифода мебаранд. Кунҷҳо: 0 поён, 90 пеш, 180 боло, -90 қафо. */
export const stand: Frame = { torso: 180, armN: [4, 4], armF: [-4, -4], legN: [0, 0], legF: [2, 2] };
export const s = (o: Partial<Frame> = {}): Frame => ({ ...stand, ...o });
const two = (a: Limb, d = 3): { N: Limb; F: Limb } => ({ N: a, F: [a[0] - d, a[1] - d] });
export const arms = (a: Limb, d = 3) => { const t = two(a, d); return { armN: t.N, armF: t.F }; };
export const legs = (a: Limb, d = 3) => { const t = two(a, d); return { legN: t.N, legF: t.F }; };

/** Хобида ба пушт, сар ба чап */
export const supine: Frame = { torso: -90, head: -90, armN: [90, 90], armF: [88, 88], legN: [90, 90], legF: [88, 88] };
/** Хобида ба шикам, сар ба рост */
export const prone: Frame = { torso: 90, head: 95, armN: [92, 92], armF: [90, 90], legN: [-90, -90], legF: [-88, -88] };
/** Отжимание: болои */
export const pushTop = (torso: number): Frame => ({ torso, head: torso, ...arms([0, 0], 2), ...legs([torso - 180, torso - 180], 0) });

// ---- барои машқҳои нав ----
/** Рӯ ба рӯ истода: N — тарафи рости экран, F — чап; кунҷи мусбат = ба берун */
export const fr = (o: Partial<Frame> = {}): Frame => ({ torso: 180, armN: [10, 8], armF: [10, 8], legN: [6, 6], legF: [6, 6], ...o });
export const both = (a: Limb) => ({ armN: a, armF: a });
export const bothL = (a: Limb) => ({ legN: a, legF: a });
/** Дастҳо дар миён (рӯ ба рӯ) */
export const HIPS: Limb = [40, -40];
/** Нишаста дар курсӣ (аз паҳлӯ) */
export const sit = (o: Partial<Frame> = {}): Frame => s({ ...legs([90, 0], 2), ...arms([24, 62]), ...o });
/** Нишаста дар курсӣ (рӯ ба рӯ): рон ба тарафи бинанда, барои ҳамин кӯтоҳ менамояд */
export const sitFr = (o: Partial<Frame> = {}): Frame => fr({ ...bothL([34, 2]), len: { legN: [0.42, 0.98], legF: [0.42, 0.98] }, ...o });
/** Чор такя */
export const quad: Frame = { torso: 107, head: 100, ...arms([0, 0], 0), ...legs([0, -90], 0), footN: -90, footF: -90 };
/** Ба паҳлӯ хобида (намои рӯ ба рӯ, сар ба чап): N — тарафи боло */
export const lieSide = (o: Partial<Frame> = {}): Frame => ({ torso: -90, head: -96, armN: [24, 66], armF: [92, 178], legN: [90, 90], legF: [-90, -90], ...o });
/** Кунҷҳои даст нисбат ба тана (мисли он ки одам рост истодааст) */
export const rel = (torso: number, a: Limb): Limb => [a[0] + torso - 180, a[1] + torso - 180];
/** Дастҳо дар сина салибвор */
export const crossed = (torso: number) => arms(rel(torso, [22, 146]), 4);
/** Дастҳо паси сар */
export const behindHead = (torso: number) => arms(rel(torso, [120, -128]), 4);
export const hipAt = (y: number): Ground => ({ joint: "hip", y, center: true });
