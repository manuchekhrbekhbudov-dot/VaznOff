import { afterEach, describe, expect, it, vi } from "vitest";
import { siteFrom, siteHost, siteUrl } from "./site";

describe("суроғаи сайт", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("ҳар тавр нависанд, як шакл мешавад", () => {
    for (const raw of ["vaznoff.com", "https://vaznoff.com", "https://vaznoff.com/", " https://VaznOff.com/login ", "vaznoff.com/"]) {
      expect(siteFrom(raw), raw).toBe("https://vaznoff.com");
    }
    expect(siteFrom("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("холӣ ё нодуруст: суроғаи аввал, сайт намеафтад", () => {
    for (const raw of [undefined, "", "  ", "https://", "ин суроға нест"]) expect(siteFrom(raw), String(raw)).toBe("https://vaznoff.vercel.app");
  });

  it("аз танзимот мегирад", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "vaznoff.tj");
    expect(siteUrl()).toBe("https://vaznoff.tj");
    expect(siteHost()).toBe("vaznoff.tj");
  });
});
