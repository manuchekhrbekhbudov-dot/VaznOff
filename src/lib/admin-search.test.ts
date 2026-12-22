import { describe, expect, it } from "vitest";
import { one, pageOf, userFilter } from "./admin-search";

describe("ҷустуҷӯи корбар", () => {
  it("рақам", () => {
    expect(userFilter("90 000 00 01")).toEqual({ column: "phone", pattern: "%900000001%" });
    expect(userFilter("+992 90 000 00 01")).toEqual({ column: "phone", pattern: "%900000001%" });
    expect(userFilter("992")).toEqual({ column: "phone", pattern: "%992%" });
    expect(userFilter("5")).toBeNull();
    expect(userFilter("  ")).toBeNull();
  });
  it("ном: ҳарфҳои ҳамтарз ва аломатҳои LIKE", () => {
    expect(userFilter("Хасанов")).toEqual({ column: "full_name", pattern: "%_асанов%" });
    expect(userFilter("Далер")).toEqual({ column: "full_name", pattern: "%Далер%" });
    expect(userFilter("100%_а")).toEqual({ column: "full_name", pattern: "%100\\%\\_а%" });
    expect(userFilter("а*),(б")).toEqual({ column: "full_name", pattern: "%а б%" });
  });
  it("саҳифа ва параметрҳо", () => {
    expect([pageOf("3"), pageOf("0"), pageOf("-1"), pageOf("x"), pageOf(undefined), pageOf(["2", "5"])]).toEqual([3, 1, 1, 1, 1, 2]);
    expect([one(undefined), one("a"), one(["b", "c"])]).toEqual(["", "a", "b"]);
  });
});
