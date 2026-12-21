import { describe, expect, it } from "vitest";
import { formatPhoneInput, normalizePhone } from "./phone";

describe("майдони телефон", () => {
  it("танҳо рақам, на зиёда аз 9, бо фосила", () => {
    expect(formatPhoneInput("90abc1")).toBe("90 1");
    expect(formatPhoneInput("901234567")).toBe("90 123 45 67");
    expect(formatPhoneInput("9012345678")).toBe("90 123 45 67");
    expect(formatPhoneInput("+992 90 123 45 67")).toBe("90 123 45 67");
    expect(formatPhoneInput("")).toBe("");
    expect(formatPhoneInput("90 12")).toBe("90 12");
  });
  it("рақами форматшуда дуруст мешавад", () => {
    expect(normalizePhone(formatPhoneInput("901234567"))).toBe("+992901234567");
    expect(normalizePhone("90 123 45")).toBeNull();
  });
});
