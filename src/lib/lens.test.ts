import { describe, expect, it } from "vitest";
import { barPull, isStill, landOn, lensAt, overTab, reach, speed, stepLens, type Lens } from "./lens";

const run = (l: Lens, c: number, seconds: number, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) l = stepLens(l, c, dt);
  return l;
};
const width = (l: Lens) => l.b - l.a;

describe("линзаи меню: фанар", () => {
  it("дар зери ангушт ором мешавад ва паҳнои худро бармегардонад", () => {
    const l = run(lensAt(0.5), 3.5, 1);
    expect(isStill(l, 3.5)).toBe(true);
    expect(l.a).toBeCloseTo(3, 2);
    expect(width(l)).toBeCloseTo(1, 2);
  });

  it("ҳангоми тез кашидан дароз мешавад: канори пеш аввал меравад", () => {
    const right = run(lensAt(0.5), 4.5, 0.05), left = run(lensAt(4.5), 0.5, 0.05);
    expect(width(right)).toBeGreaterThan(1.3);
    expect(width(left)).toBeCloseTo(width(right), 1);
    expect(right.b - 1).toBeGreaterThan(right.a); // канори рост дуртар рафт
  });

  it("баъди кадри дароз (телефони банд) намепарад", () => {
    let l = lensAt(0.5);
    for (let i = 0; i < 40; i++) {
      l = stepLens(l, i % 2 ? 0.5 : 4.5, 0.5);
      expect(Math.abs(l.a) + Math.abs(l.b)).toBeLessThan(14);
    }
  });

  it("кадри бе вақт ҳеҷ чизро иваз намекунад", () => {
    expect(stepLens(lensAt(2.5), 4.5, 0)).toEqual(lensAt(2.5));
    expect(stepLens(lensAt(2.5), 4.5, -1)).toEqual(lensAt(2.5));
  });
});

describe("линзаи меню: ангушт куҷост", () => {
  it("берун аз меню мисли резин: каме меояд, дур намеравад", () => {
    expect(reach(2.2, 5)).toBe(2.2);
    expect(reach(-3, 5)).toBeGreaterThan(0.43);
    expect(reach(-3, 5)).toBeLessThan(0.5);
    expect(reach(99, 5)).toBeLessThan(4.57);
    expect(barPull(2, 5)).toBe(0);
    expect(barPull(6, 5)).toBeGreaterThan(4);
    expect(barPull(-40, 5)).toBeGreaterThanOrEqual(-6);
  });

  it("дар сарҳади ду тугма намеларзад", () => {
    expect(overTab(1.02, 5, 0)).toBe(0); // ҳоло тугмаи пештара
    expect(overTab(1.2, 5, 0)).toBe(1);
    expect(overTab(0.95, 5, 1)).toBe(1);
    expect(overTab(0.8, 5, 1)).toBe(0);
    expect(overTab(3.4, 5, 0)).toBe(3); // аз болои тугмаҳо зуд гузашт
    expect(overTab(-2, 5, null)).toBe(0);
    expect(overTab(9, 5, null)).toBe(4);
  });

  it("тугма зери ангушт кушода мешавад, ҳангоми партофтан — тугмаи навбатӣ", () => {
    expect(landOn(2.5, 0, 5)).toBe(2);
    expect(landOn(2.6, 9, 5)).toBe(3);
    expect(landOn(2.4, -9, 5)).toBe(1);
    expect(landOn(4.8, 60, 5)).toBe(4);
    expect(landOn(-1, 0, 3)).toBe(0);
  });

  it("суръат: танҳо 90 мс-и охир; агар ангушт истода бошад, 0", () => {
    expect(speed([[0, 1], [40, 1.4]], 45)).toBeCloseTo(10);
    expect(speed([[0, 1], [40, 1.4]], 400)).toBe(0);
    expect(speed([[0, 1]], 5)).toBe(0);
    expect(speed([[0, 1], [2, 3]], 5)).toBe(0); // ду нуқта дар як лаҳза: суръати бемаънӣ нест
  });
});
