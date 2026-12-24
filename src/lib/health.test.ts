import { describe, expect, it } from "vitest";
import { bmi, defaultDays, goalTooLow, healthyWeight, needsLightProgram, riskReasons, suggestedDayCount } from "./health";
import { normalizePhone, phoneToLoginEmail, formatPhone } from "./phone";
import { DOCTOR_FIRST_TEXT, EMERGENCY_NUMBER, MEDICAL_LABEL, UNDER_AGE_TEXT, goalUnsafe, healthUnknown, medicalFlags, minGoalKg } from "./safety";
import { bodySchema, clientProfileSchema, fieldErrors, healthSchema } from "./validation";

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
    expect([h.min, h.suggested, h.max]).toEqual([65, 71, 80]);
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

describe("«Аввал ба духтур» (хомӯш карда намешавад)", () => {
  it("дил, фишор, диабет, гурда, ҷарроҳии нав", () => {
    expect(medicalFlags({})).toEqual([]);
    expect(medicalFlags({ health_heart: true })).toEqual(["heart"]);
    expect(medicalFlags({ health_heart: true, health_bp: true, health_diabetes: true, health_kidney: true, health_surgery: true }))
      .toEqual(["heart", "bp", "diabetes", "kidney", "surgery"]);
    expect(medicalFlags({ health_pregnant: true })).toEqual(["pregnant"]);
    expect(medicalFlags({ health_pregnant: false })).toEqual([]);
    for (const l of Object.values(MEDICAL_LABEL)) expect(l.length).toBeGreaterThan(3);
    expect(DOCTOR_FIRST_TEXT).toMatch(/духтур/);
    expect(EMERGENCY_NUMBER).toBe("103");
  });
  it("мақсаде, ки BMI-ро аз 18,5 поён мебарад, қабул намешавад", () => {
    expect(minGoalKg(180)).toBe(60); // 18,5 × 1,8² = 59,94
    expect(goalUnsafe(59.9, 180)).toBe(true);
    expect(goalUnsafe(60, 180)).toBe(false);
    for (let h = 140; h <= 210; h++) expect(bmi(minGoalKg(h), h)).toBeGreaterThanOrEqual(18.5 - 1e-9);
  });
});

describe("санҷиши форма", () => {
  const body = { sex: "male" as const, age: "30", height_cm: "176", start_weight: "95", goal_weight: "80" };
  const errorsOf = (r: ReturnType<typeof bodySchema.safeParse>) => (r.success ? {} : fieldErrors(r.error));
  it("то 18 сол қабул намешавад, матн ба духтур мефиристад", () => {
    expect(errorsOf(bodySchema.safeParse({ ...body, age: "17" }))).toEqual({ age: UNDER_AGE_TEXT });
    expect(UNDER_AGE_TEXT).toMatch(/^Аввал ба духтур/);
    expect(bodySchema.safeParse({ ...body, age: "18" }).success).toBe(true);
  });
  it("мақсади BMI < 18,5 қабул намешавад ва камтарин вазнро мегӯяд", () => {
    // 18,5 × 1,76² = 57,3 кг
    expect(errorsOf(bodySchema.safeParse({ ...body, goal_weight: "57" })).goal_weight).toBe("Ин мақсад хеле кам аст: BMI аз 18,5 поён меравад. Барои қади шумо аз 57,4 кг кам намешавад.");
    expect(bodySchema.safeParse({ ...body, goal_weight: "57.4" }).success).toBe(true);
  });
  it("ҷавоб ба ҳар саволи саломатӣ ҳатмист: холӣ ба «не» табдил намеёбад", () => {
    const r = healthSchema.safeParse({});
    expect(r.success).toBe(false);
    expect(fieldErrors(r.error!)).toEqual(Object.fromEntries(
      ["health_heart", "health_bp", "health_diabetes", "health_joint", "health_kidney", "health_surgery"].map((k) => [k, "Ҳа ё Не-ро интихоб кунед"])));
  });
  it("мизоҷи пешина: то ба саволҳои нав ҷавоб надиҳад, нақша нест", () => {
    expect(healthUnknown({ health_kidney: null, health_surgery: null })).toBe(true);
    expect(healthUnknown({ health_kidney: false, health_surgery: null })).toBe(true);
    expect(healthUnknown({ health_kidney: false, health_surgery: false })).toBe(false);
    // то миграция сутунҳо нестанд
    expect(healthUnknown({ health_heart: false })).toBe(false);
    // аллакай «Аввал ба духтур»
    expect(healthUnknown({ health_heart: true, health_kidney: null, health_surgery: null })).toBe(false);
  });
});

describe("рӯзҳои тренировка", () => {
  it("аз рӯи сатҳ", () => {
    expect(suggestedDayCount("beginner")).toBe(3);
    expect(suggestedDayCount("intermediate")).toBe(4);
    expect(suggestedDayCount("advanced")).toBe(5);
    for (const l of ["beginner", "intermediate", "advanced"] as const) expect(defaultDays(l)).toHaveLength(suggestedDayCount(l));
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

describe("ҷинс ва ҳомиладорӣ", () => {
  it("бе интихоби мард ё зан форма намегузарад", () => {
    const r = bodySchema.safeParse({ age: "30", height_cm: "165", start_weight: "80", goal_weight: "65" });
    expect(fieldErrors(r.error!)).toEqual({ sex: "Мард ё зан-ро интихоб кунед" });
  });
  it("зан бояд ба саволи ҳомиладорӣ ҷавоб диҳад, аз мард он пурсида намешавад", () => {
    const base = {
      place: { city_id: 1, train_location: "home", home_equipment: [] },
      schedule: { level: "beginner", training_days: [1, 3, 5], training_time: "18:00" }, weigh_day: 7,
    };
    const no = { health_heart: false, health_bp: false, health_diabetes: false, health_kidney: false, health_surgery: false, health_joint: false, pain_areas: [], health_notes: "" };
    const of = (sex: string, health_pregnant?: boolean | null) => {
      const r = clientProfileSchema.safeParse({ ...base, body: { sex, age: "30", height_cm: "165", start_weight: "80", goal_weight: "65" }, health: { ...no, health_pregnant } });
      return r.success ? {} : fieldErrors(r.error);
    };
    expect(of("male")).toEqual({});
    expect(of("female")).toEqual({ "health.health_pregnant": "Ҳа ё Не-ро интихоб кунед" });
    expect(of("female", false)).toEqual({});
    expect(of("female", true)).toEqual({});
  });
});
