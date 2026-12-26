import { describe, expect, it, vi } from "vitest";
import { tgBusy } from "./telegram";

vi.mock("server-only", () => ({}));

describe("ҷавоби Telegram", () => {
  it("хатои муваққатӣ баъдтар такрор мешавад, «бот баста шуд» не", () => {
    expect(tgBusy({ ok: true })).toBe(false);
    expect([429, 500, 502].map((error_code) => tgBusy({ ok: false, error_code }))).toEqual([true, true, true]);
    expect(tgBusy({ ok: false, description: "network" })).toBe(true);
    expect([400, 403].map((error_code) => tgBusy({ ok: false, error_code }))).toEqual([false, false]);
  });
});
