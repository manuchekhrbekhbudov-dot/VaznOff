import { describe, expect, it } from "vitest";
import { areaOwner } from "./areas";

describe("саҳифа аз они кадом нақш аст", () => {
  it("қисмҳои худ", () => {
    expect(areaOwner("/admin")).toBe("admin");
    expect(areaOwner("/admin/exercises/5")).toBe("admin");
    expect(areaOwner("/trainer/clients/abc")).toBe("trainer");
    expect(areaOwner("/home")).toBe("client");
    expect(areaOwner("/workout")).toBe("client");
    expect(areaOwner("/profile/trainer")).toBe("client");
  });
  it("саҳифаҳои умумӣ ва монанд аз они касе нестанд", () => {
    expect(areaOwner("/profile")).toBeNull();
    expect(areaOwner("/exercises/squat_bw")).toBeNull();
    expect(areaOwner("/app")).toBeNull();
    expect(areaOwner("/administrator")).toBeNull();
    expect(areaOwner("/homepage")).toBeNull();
  });
});
