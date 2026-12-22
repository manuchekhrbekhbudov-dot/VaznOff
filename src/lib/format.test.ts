import { describe, expect, it } from "vitest";
import { dec, decFixed, dmy, noEmoji } from "./format";

describe("рақам ва матн", () => {
  it("вергул, на нуқта", () => {
    expect([dec(94.25), dec(94), dec(0.449, 2), decFixed(94)]).toEqual(["94,3", "94", "0,45", "94,0"]);
    expect(dmy("2026-12-22T10:00:00Z")).toBe("22.12.2026");
  });
  it("хабари Telegram дар сайт бе эмоҷӣ", () => {
    expect(noEmoji("Тренировка баъд аз 30 дақиқа ⏰")).toBe("Тренировка баъд аз 30 дақиқа");
    expect(noEmoji("💪🏽 Офарин! 👨‍👩‍👦 Идома 💚")).toBe("Офарин! Идома");
    expect(noEmoji("3 × 10–12, −5 кг, 100%")).toBe("3 × 10–12, −5 кг, 100%");
  });
});
