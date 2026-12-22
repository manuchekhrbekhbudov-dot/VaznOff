import { describe, expect, it } from "vitest";
import { KEEP_PCT, keepOf, keepPercent, keepTicks, keptWeeks } from "./keep";

const at = (...kg: number[]) => kg.map((k, i) => ({ date: `2026-10-${String(1 + i * 7).padStart(2, "0")}`, kg: k }));

describe("нигоҳ доштани вазн", () => {
  it("то нарасад, вазифа кам кардан аст", () => {
    const k = keepOf(at(90, 86, 81), 80, 90);
    expect(k.since).toBeNull();
    expect(k.reached).toBeNull();
  });
  it("расид: доираи ±3% ва санаи расидан", () => {
    const k = keepOf(at(90, 85, 80), 80, 90);
    expect(KEEP_PCT).toBe(3);
    expect([k.lo, k.hi]).toEqual([77.6, 82.4]);
    expect(k.since).toBe("2026-10-15");
    expect(k.reached).toEqual({ date: "2026-10-15", kg: 80 });
    expect(k.below).toBe(false);
  });
  it("фарқи муқаррарӣ дар дохили доира нақшаро иваз намекунад", () => {
    const k = keepOf(at(90, 79.8, 81.5, 82.4), 80, 90);
    expect(k.since).toBe("2026-10-08");
  });
  it("аз доира боло: боз кам мекунем, то аз нав ба мақсад расад", () => {
    const up = keepOf(at(90, 79.8, 82.5), 80, 90);
    expect(up.since).toBeNull();
    expect(up.reached?.date).toBe("2026-10-08"); // отзыв ва нишон мемонад
    expect(keepOf(at(90, 79.8, 82.5, 81), 80, 90).since).toBeNull();
    const back = keepOf(at(90, 79.8, 82.5, 80), 80, 90);
    expect(back.since).toBe("2026-10-22");
    expect(back.reached?.date).toBe("2026-10-08");
  });
  it("аз доира поён: огоҳӣ, вале нигоҳ доштан давом дорад", () => {
    const k = keepOf(at(90, 80, 77), 80, 90);
    expect(k.since).toBe("2026-10-08");
    expect(k.below).toBe(true);
  });
  it("вазн дар рӯзи сабти ном ҳам ҳисоб аст", () => {
    expect(keepOf(at(78), 80, 125).reached).toEqual({ date: "2026-10-01", kg: 78 });
  });
  it("касе, ки аз аввал дар мақсад буд, «нарасидааст»: табрик ва отзыв нест", () => {
    const k = keepOf(at(70, 70.5), 72, 70);
    expect(k.since).toBe("2026-10-01");
    expect(k.reached).toBeNull();
  });
  it("бе сабти вазн", () => {
    expect(keepOf([], 80, 90)).toEqual({ since: null, reached: null, lo: 77.6, hi: 82.4, below: false });
  });
  it("ҳафтаҳо", () => {
    expect(keptWeeks("2026-10-01", "2026-10-07")).toBe(0);
    expect(keptWeeks("2026-10-01", "2026-10-22")).toBe(3);
  });
  it("шкала: мақсад дар миёна, доираи сабз аз 20 то 80", () => {
    expect(keepPercent(80, 80)).toBe(50);
    expect(keepPercent(77.6, 80)).toBeCloseTo(20);
    expect(keepPercent(82.4, 80)).toBeCloseTo(80);
    expect([keepPercent(60, 80), keepPercent(90, 80)]).toEqual([0, 100]);
    const t = keepTicks(80);
    expect(t.filter((x) => x.major)).toEqual([{ at: 20, major: true, kg: 77.6 }, { at: 50, major: true, kg: 80 }, { at: 80, major: true, kg: 82.4 }]);
    expect([t[0].kg, t[40].kg]).toEqual([76, 84]);
  });
});
