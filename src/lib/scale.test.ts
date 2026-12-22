import { describe, expect, it } from "vitest";
import { weightAxis } from "./chart";
import { scaleMarks, scalePercent, scaleTicks, timeTicks } from "./scale";

describe("«Хати тарозу»", () => {
  it("роҳ аз вазни аввал то мақсад", () => {
    expect([98, 90, 82].map((kg) => scalePercent(98, kg, 82))).toEqual([0, 50, 100]);
    expect(scalePercent(98, 101, 82)).toBe(0);
    expect(scalePercent(98, 70, 82)).toBe(100);
    expect(scalePercent(80, 80, 82)).toBe(100);
    expect(scalePercent(80, 84, 82)).toBe(0);
  });
  it("хатчаҳо барои ҳар фосила: аз 1 то 120 кг", () => {
    for (let span = 1; span <= 120; span++) {
      const t = scaleTicks(150, 150 - span);
      expect(t[0]).toMatchObject({ kg: 150, at: 0 });
      expect(t[t.length - 1]).toMatchObject({ kg: 150 - span, at: 100 });
      expect(t.length).toBeLessThanOrEqual(36);
      for (let i = 1; i < t.length; i++) expect(t[i].at).toBeGreaterThan(t[i - 1].at);
      const m = scaleMarks(t);
      for (let i = 1; i < m.length; i++) expect(m[i].at - m[i - 1].at, `${span} кг`).toBeGreaterThanOrEqual(14.9);
    }
  });
  it("вақти таймер бо ҳамон шкала", () => {
    for (const total of [30, 60, 75, 90, 300, 600, 1200, 2700]) {
      const t = timeTicks(total);
      expect(t[0]).toMatchObject({ kg: total, at: 0 });
      expect(t[t.length - 1]).toMatchObject({ kg: 0, at: 100 });
      expect(t.length).toBeLessThanOrEqual(48);
    }
  });
});

describe("меҳвари графики вазн", () => {
  it("ҳамаи нуқтаҳо дар дохили меҳвар, то 6 хат", () => {
    for (const kgs of [[98], [98, 97.7], [120, 80], [98, 96.4, 95.1, 93.6], [60.2, 60.1]]) for (const goal of [null, 82, 59]) {
      const a = weightAxis(kgs, goal);
      expect(a.lo).toBeLessThan(Math.min(...kgs));
      expect(a.hi).toBeGreaterThan(Math.max(...kgs));
      expect(a.ticks.length).toBeLessThanOrEqual(6);
      expect(a.ticks[0]).toBe(a.lo);
      expect(a.ticks[a.ticks.length - 1]).toBe(a.hi);
      if (a.goal != null) expect(a.goal).toBeGreaterThanOrEqual(a.lo);
    }
  });
  it("мақсади дур хатро ҳамвор намекунад, мақсади наздик нишон дода мешавад", () => {
    expect(weightAxis([98, 96], 80).goal).toBeNull();
    expect(weightAxis([88, 84], 80).goal).toBe(80);
  });
  it("фарқи хурд мисли кӯҳ наменамояд", () => {
    const a = weightAxis([98, 97.8], null);
    expect(a.hi - a.lo).toBeGreaterThanOrEqual(5);
  });
});
