import { describe, expect, it } from "vitest";
import {
  bmi, estimateGoal, goalTooLow, healthyWeight, needsLightProgram, riskReasons,
  suggestedDayCount, weeklyGoalPct, MAX_WEEKLY_LOSS_KG,
} from "./health";
import { normalizePhone, phoneToLoginEmail, formatPhone } from "./phone";

const none = { heart: false, bp: false, diabetes: false, joint: false };

describe("BMI ва вазни солим", () => {
  it("BMI-ро дуруст ҳисоб мекунад", () => {
    expect(bmi(98, 178)).toBeCloseTo(30.93, 2);
  });
  it("вазни мақсад бо BMI < 20 огоҳӣ медиҳад", () => {
    expect(goalTooLow(60, 180)).toBe(true); // BMI 18.5
    expect(goalTooLow(70, 180)).toBe(false); // BMI 21.6
  });
  it("вазни солимро пешниҳод мекунад", () => {
    const h = healthyWeight(180);
    expect(h.min).toBe(65);
    expect(h.suggested).toBe(71);
    expect(h.max).toBe(80);
  });
});

describe("огоҳии саломатӣ ва барномаи сабук", () => {
  it("бе мушкил — барномаи муқаррарӣ", () => {
    expect(needsLightProgram({ age: 30, bmi: 28, ...none })).toBe(false);
  });
  it("синну сол 56 ва зиёд", () => {
    expect(riskReasons({ age: 56, bmi: 25, ...none })).toEqual(["age"]);
    expect(needsLightProgram({ age: 55, bmi: 25, ...none })).toBe(false);
  });
  it("BMI аз 35 зиёд", () => {
    expect(riskReasons({ age: 30, bmi: 35.1, ...none })).toEqual(["bmi"]);
    expect(needsLightProgram({ age: 30, bmi: 35, ...none })).toBe(false);
  });
  it("ҳар ҷавоби «ҳа»", () => {
    expect(riskReasons({ age: 30, bmi: 25, ...none, bp: true, joint: true })).toEqual(["bp", "joint"]);
  });
});

describe("мақсади ҳафтаина", () => {
  it("аз рӯи BMI", () => {
    expect(weeklyGoalPct(31)).toBe(1);
    expect(weeklyGoalPct(30)).toBe(1);
    expect(weeklyGoalPct(29.9)).toBe(0.7);
    expect(weeklyGoalPct(25)).toBe(0.7);
    expect(weeklyGoalPct(24.9)).toBe(0.5);
  });
  it("қарори тренер муҳимтар аст", () => {
    expect(weeklyGoalPct(31, 0.5)).toBe(0.5);
  });
});

describe("санаи тахминии мақсад", () => {
  it("98 → 82 кг, қад 178", () => {
    const r = estimateGoal({ startKg: 98, goalKg: 82, heightCm: 178, from: new Date("2026-01-01") })!;
    // ҳафтаҳои аввал ~0.9–0.98 кг (бо ҳадди 0.91), баъд 0.7%
    expect(r.weeks).toBeGreaterThan(18);
    expect(r.weeks).toBeLessThan(28);
  });
  it("ҳеҷ гоҳ аз ҳадди камбуди калория зиёд кам намекунад", () => {
    const r = estimateGoal({ startKg: 200, goalKg: 190, heightCm: 180 })!;
    expect(r.weeks).toBeGreaterThanOrEqual(Math.ceil(10 / MAX_WEEKLY_LOSS_KG));
  });
  it("агар мақсад аз вазн зиёд бошад — null", () => {
    expect(estimateGoal({ startKg: 80, goalKg: 85, heightCm: 180 })).toBeNull();
  });
});

describe("рӯзҳои тренировка", () => {
  it("аз рӯи сатҳ", () => {
    expect(suggestedDayCount("beginner")).toBe(3);
    expect(suggestedDayCount("intermediate")).toBe(4);
    expect(suggestedDayCount("advanced")).toBe(5);
  });
});

describe("телефон", () => {
  it("шаклҳои гуногунро қабул мекунад", () => {
    expect(normalizePhone("90 000 00 01")).toBe("+992900000001");
    expect(normalizePhone("+992 (90) 000-00-01")).toBe("+992900000001");
    expect(normalizePhone("992900000001")).toBe("+992900000001");
    expect(normalizePhone("12345")).toBeNull();
  });
  it("логини дохилӣ ва формат", () => {
    expect(phoneToLoginEmail("900000001")).toBe("992900000001@phone.vaznoff.local");
    expect(formatPhone("+992900000001")).toBe("+992 90 000 00 01");
  });
});
