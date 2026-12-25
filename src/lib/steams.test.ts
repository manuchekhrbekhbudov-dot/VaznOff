import { describe, expect, it } from "vitest";
import { steams } from "./dish-art";

describe("steams: буғ танҳо болои хӯроки гарм дар коса", () => {
  const water = (grams: number, ...more: string[]) => [{ slug: "water", grams }, ...more.map((slug) => ({ slug, grams: 60 }))];
  it("шӯрбо ва шавлаи овсянка", () => {
    expect(steams({ label: "1 коса", parts: water(250, "lentils_cooked", "chakka") })).toBe(true);
    expect(steams({ label: "1 коса", parts: water(130, "oats_dry") })).toBe(true);
  });
  it("табақ, қурутоб ва хӯроки бе таркиб буғ надорад", () => {
    expect(steams({ label: "1 табақ", parts: water(60, "beef_lean_cooked") })).toBe(false);
    expect(steams({ label: "1 коса", parts: water(400, "qurut") })).toBe(false);
    expect(steams({ label: "1 коса" })).toBe(false);
  });
});
