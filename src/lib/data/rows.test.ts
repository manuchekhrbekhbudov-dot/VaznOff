import { describe, expect, it } from "vitest";
import { allRows } from "./rows";

const table = (n: number) => async (from: number, to: number) => ({ data: Array.from({ length: n }, (_, i) => i).slice(from, to + 1), error: null });

describe("рӯйхати дароз аз база", () => {
  it("ҳамаи қисмҳо хонда мешаванд, на танҳо 1000-и аввал", async () => {
    for (const n of [0, 1, 999, 1000, 1001, 2500]) expect(await allRows(table(n))).toHaveLength(n);
  });
  it("хатои база пинҳон намемонад", async () => {
    await expect(allRows(async () => ({ data: null, error: { message: "timeout" } }))).rejects.toThrow("timeout");
  });
});
