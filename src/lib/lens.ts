/**
 * Линзаи менюи поён дар зери ангушт: ҳисоби тоза, бе DOM.
 * Воҳид: паҳнои як тугма (0 — канори чапи тугмаи якум, 1 — канори ростааш).
 *
 * Линза ду канор дорад ва ҳар канор фанари худро: канори пеш сахт, канори қафо нарм. Бинобар ин ҳангоми тез
 * кашидан линза мисли қатраи об дароз мешавад, ва вақте ангушт меистад, каме меларзад ва ба худ меояд.
 */
export type Lens = { a: number; b: number; va: number; vb: number };

const STIFF = 1500, SOFT = 520, DAMP = 0.7;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Линзаи ором бо миёна дар c */
export const lensAt = (c: number): Lens => ({ a: c - 0.5, b: c + 0.5, va: 0, vb: 0 });

function spring(x: number, v: number, to: number, k: number, dt: number): [number, number] {
  const next = v + (k * (to - x) - 2 * DAMP * Math.sqrt(k) * v) * dt;
  return [x + next * dt, next];
}

/** Як кадр ба сӯи миёнаи c. dt — сония. Кадри дароз ба қисмҳои хурд тақсим мешавад, то фанар «напарад». */
export function stepLens(l: Lens, c: number, dt: number): Lens {
  let { a, b, va, vb } = l;
  const time = clamp(dt, 0, 0.1), n = Math.max(1, Math.ceil(time / 0.008)), h = time / n;
  for (let i = 0; i < n; i++) {
    const right = c > (a + b) / 2;
    [a, va] = spring(a, va, c - 0.5, right ? SOFT : STIFF, h);
    [b, vb] = spring(b, vb, c + 0.5, right ? STIFF : SOFT, h);
  }
  return { a, b, va, vb };
}

/** Линза ба ҷояш расид ва намеҷунбад: ҳисобро қатъ кардан мумкин аст */
export const isStill = (l: Lens, c: number) =>
  Math.abs(l.a - c + 0.5) + Math.abs(l.b - c - 0.5) < 0.004 && Math.abs(l.va) + Math.abs(l.vb) < 0.04;

/** Миёнаи линза барои ҷои ангушт. Берун аз меню мисли резин: каме меояд, вале аз меню намебарояд. */
export function reach(x: number, n: number): number {
  const c = clamp(x, 0.5, n - 0.5), over = x - c;
  return c + Math.sign(over) * 0.06 * (1 - Math.exp(-Math.abs(over) / 0.5));
}

/** Худи меню чанд пиксел аз паси ангушт меояд, вақте ангушт аз канораш гузашт */
export function barPull(x: number, n: number): number {
  const over = x < 0 ? x : x > n ? x - n : 0;
  return Math.sign(over) * 6 * (1 - Math.exp(-Math.abs(over) / 0.4));
}

/** Тугмаи зери ангушт. Дар сарҳад каме часпак аст, то байни ду тугма пайваста иваз нашавад. */
export function overTab(x: number, n: number, prev: number | null): number {
  const i = clamp(Math.floor(x), 0, n - 1);
  if (prev === null || i === prev) return i;
  return Math.abs(x - (i > prev ? prev + 1 : prev)) < 0.08 ? prev : i;
}

/** Ҷои ангушт дар чанд лаҳзаи охир: [вақт дар мс, ҷо] */
export type Trail = [t: number, x: number][];

/** Суръат, тугма дар сония. Агар ангушт пеш аз раҳо кардан истода бошад — 0. */
export function speed(trail: Trail, now: number): number {
  const last = trail.filter(([t]) => now - t < 90);
  if (last.length < 2) return 0;
  const [t0, x0] = last[0], [t1, x1] = last[last.length - 1];
  return t1 - t0 < 8 ? 0 : ((x1 - x0) / (t1 - t0)) * 1000;
}

/** Кадом тугма кушода мешавад: зери ангушт, ва агар онро бо суръат партоед — каме пештар аз рӯи самт */
export const landOn = (x: number, v: number, n: number) => clamp(Math.floor(x + clamp(v * 0.07, -1, 1)), 0, n - 1);
