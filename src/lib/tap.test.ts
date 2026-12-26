import { describe, expect, it } from "vitest";
import { tapTime } from "./tap";

const NOW = Date.parse("2026-12-26T12:00:00.500Z");
const iso = (ms: number) => new Date(ms).toISOString();

describe("лаҳзаи пахш", () => {
  it("вақти телефон мемонад: такрори ҳамон дархост ҳамон вақтро дорад", () => {
    const at = NOW - 90_000;
    expect(tapTime(at, NOW)).toBe(iso(at));
    expect(tapTime(at, NOW + 3600_000)).toBe(iso(at));
    expect(tapTime(NOW + 60_000, NOW)).toBe(iso(NOW + 60_000));
  });
  it("соати нодуруст ё чизи дигар: вақти сервер", () => {
    for (const bad of [undefined, null, "2026", NaN, Infinity, 1.5, 0, NOW - 13 * 3600_000, NOW + 6 * 60_000, {}])
      expect(tapTime(bad, NOW)).toBe(iso(NOW));
  });
});
