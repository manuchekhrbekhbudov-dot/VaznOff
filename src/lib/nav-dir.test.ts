import { afterEach, describe, expect, it } from "vitest";
import { forgetSide, navSide, rememberSide, sideFor } from "./nav-dir";

const TABS = ["/home", "/workout", "/food", "/progress", "/profile"];

describe("navSide: саҳифа аз кадом тараф меояд", () => {
  it("дар меню аз рӯи ҷои тугмаҳо", () => {
    expect(navSide("/home", "/food", TABS)).toBe("right");
    expect(navSide("/profile", "/food", TABS)).toBe("left");
  });
  it("ба дарун аз рост, ба қафо аз чап", () => {
    expect(navSide("/food", "/chat", TABS)).toBe("right");
    expect(navSide("/chat", "/food", TABS)).toBe("left");
    expect(navSide("/exercises/squat", "/exercises", [])).toBe("left");
    expect(navSide("/admin/users", "/admin", ["/admin", "/admin/users"])).toBe("left");
  });
  it("меҳмон: аз саҳифаи аввал ба дарун, ба он ба қафо", () => {
    expect(navSide("/", "/login", [])).toBe("right");
    expect(navSide("/login", "/", [])).toBe("left");
  });
});

describe("sideFor", () => {
  afterEach(forgetSide);
  it("танҳо барои суроғае, ки пахш шуд", () => {
    rememberSide("/food", "right");
    expect(sideFor("/food")).toBe("right");
    expect(sideFor("/login")).toBeUndefined();
    forgetSide();
    expect(sideFor("/food")).toBeUndefined();
  });
});
