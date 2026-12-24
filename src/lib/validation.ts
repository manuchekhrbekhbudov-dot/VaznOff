/**
 * Санҷиши майдонҳо (ҳам дар браузер, ҳам дар сервер). Хатоҳо бо забони оддии тоҷикӣ.
 */
import { z } from "zod";
import { dec } from "./format";
import { normalizePhone } from "./phone";
import type { Sex } from "./health";
import { MAX_TRAINING_DAYS, MIN_TRAINING_DAYS } from "./training/week";
import { HOME_EQUIPMENT } from "./labels";
import { MIN_AGE, UNDER_AGE_TEXT, goalUnsafe, minGoalKg } from "./safety";

/** «82,5» ва «82.5»-ро қабул мекунад; ҳарф, холӣ ва 0 — хато */
function num(label: string, min: number, max: number, opts: { int?: boolean } = {}) {
  return z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? undefined : Number(v.trim().replace(",", "."))) : v),
    // холӣ → «рақамро нависед»; ҳарф → «танҳо рақам нависед»
    z.number({ error: (iss) => (iss.input === undefined || iss.input === null ? `${label}: рақамро нависед` : `${label}: танҳо рақам нависед`) })
      .refine((n) => Number.isFinite(n), `${label}: танҳо рақам нависед`)
      .refine((n) => !opts.int || Number.isInteger(n), `${label}: адади бутун нависед`)
      .refine((n) => n >= min && n <= max, `${label} бояд аз ${min} то ${max} бошад`),
  );
}

/** Интихоб аз рӯйхат (масалан шаҳр): агар интихоб нашуда бошад — «… интихоб кунед», на «рақам нависед» */
function pick(message: string) {
  return z.preprocess(
    (v) => (typeof v === "string" ? (v.trim() === "" ? NaN : Number(v)) : v),
    z.number({ error: message }).refine((n) => Number.isInteger(n) && n >= 1 && n <= 32767, message),
  );
}

export const phoneSchema = z.string({ error: "Рақами телефонро нависед" })
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Рақами телефон бояд 9 рақам бошад: +992 XX XXX XX XX" });
      return z.NEVER;
    }
    return n;
  });

const optionalPhone = z.string().optional().transform((v, ctx) => {
  if (!v || v.replace(/\D/g, "") === "") return null;
  const n = normalizePhone(v);
  if (!n) {
    ctx.addIssue({ code: "custom", message: "Рақами дуюм нодуруст аст" });
    return z.NEVER;
  }
  return n;
});

export const passwordSchema = z.string({ error: "Паролро нависед" })
  .min(8, "Парол бояд ақаллан 8 аломат бошад")
  .max(72, "Парол хеле дароз аст");

const fullName = z.string({ error: "Ном ва насабро нависед" }).trim()
  .min(2, "Ном ва насабро пурра нависед").max(80, "Ном хеле дароз аст");

const consent = z.literal(true, { error: "Барои сабти ном розигиро тасдиқ кунед" });

const level = z.enum(["beginner", "intermediate", "advanced"], { error: "Сатҳро интихоб кунед" });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Соатро дуруст интихоб кунед");

export const accountSchema = z.object({
  full_name: fullName,
  phone: phoneSchema,
  phone2: optionalPhone,
  password: passwordSchema,
  password2: z.string(),
}).refine((d) => d.password === d.password2, { path: ["password2"], message: "Паролҳо мувофиқ нестанд" });

/** «Ин мақсад хеле кам аст …» — ҳам дар форма ва ҳам дар сервер */
export function goalUnsafeText(heightCm: number): string {
  return `Ин мақсад хеле кам аст: BMI аз 18,5 поён меравад. Барои қади шумо аз ${dec(minGoalKg(heightCm))} кг кам намешавад.`;
}

export const bodySchema = z.object({
  sex: z.enum(["male", "female"], { error: "Мард ё зан-ро интихоб кунед" }),
  // то 18 сол — нақша дода намешавад, «Аввал ба духтур» (қисми бехатарӣ)
  age: num("Синну сол", 1, 80, { int: true }).refine((n) => n >= MIN_AGE, UNDER_AGE_TEXT),
  // «1.75» (метр) → 175 см: бисёриҳо қадро бо метр менависанд
  height_cm: z.preprocess((v) => {
    const n = typeof v === "string" ? Number(v.trim().replace(",", ".")) : v;
    return typeof n === "number" && n >= 1.4 && n <= 2.2 ? Math.round(n * 1000) / 10 : v;
  }, num("Қад", 140, 220)),
  start_weight: num("Вазн", 40, 250),
  goal_weight: num("Вазни мақсад", 40, 250),
}).superRefine((d, ctx) => {
  if (d.goal_weight >= d.start_weight) {
    ctx.addIssue({ code: "custom", path: ["goal_weight"], message: "Вазни мақсад бояд аз вазни ҳозира камтар бошад" });
  } else if (goalUnsafe(d.goal_weight, d.height_cm)) {
    ctx.addIssue({ code: "custom", path: ["goal_weight"], message: goalUnsafeText(d.height_cm) });
  }
});

export const placeSchema = z.object({
  city_id: pick("Шаҳрро интихоб кунед"),
  train_location: z.enum(["gym", "home"], { error: "Ҷои тренировкаро интихоб кунед" }),
  gym_id: z.number().int().positive().nullable().optional(),
  new_gym_name: z.string().trim().max(80, "Номи зал хеле дароз аст").optional(),
  home_equipment: z.array(z.enum(HOME_EQUIPMENT)).default([]),
}).superRefine((d, ctx) => {
  if (d.train_location === "gym" && !d.gym_id && (!d.new_gym_name || d.new_gym_name.length < 2)) {
    ctx.addIssue({ code: "custom", path: ["gym_id"], message: "Зали худро интихоб кунед ё номашро нависед" });
  }
});

export const scheduleSchema = z.object({
  level,
  training_days: z.array(z.number().int().min(1).max(7)),
  training_time: time,
}).superRefine((d, ctx) => {
  const n = new Set(d.training_days).size;
  if (n !== d.training_days.length || n < MIN_TRAINING_DAYS || n > MAX_TRAINING_DAYS) {
    ctx.addIssue({ code: "custom", path: ["training_days"], message: `Аз ${MIN_TRAINING_DAYS} то ${MAX_TRAINING_DAYS} рӯзро интихоб кунед` });
  }
});

/** Ҷавоб ба ҳар саволи саломатӣ ҳатмист: холӣ ба «не» табдил дода намешавад */
const yesNo = z.boolean({ error: "Ҳа ё Не-ро интихоб кунед" });

/** Ду саволе, ки аз мизоҷони пешина алоҳида пурсида мешаванд */
export const twoQuestionsSchema = z.object({ health_kidney: yesNo, health_surgery: yesNo });

export const healthSchema = z.object({
  health_heart: yesNo,
  health_bp: yesNo,
  health_diabetes: yesNo,
  health_joint: yesNo,
  ...twoQuestionsSchema.shape,
  /** танҳо аз зан пурсида мешавад (ниг. checkPregnant) */
  health_pregnant: z.boolean({ error: "Ҳа ё Не-ро интихоб кунед" }).nullish(),
  pain_areas: z.array(z.enum(["knee", "back", "shoulder"])).default([]),
  health_notes: z.string().trim().max(1000, "Матн хеле дароз аст").optional(),
}).superRefine((d, ctx) => {
  if (d.health_joint && d.pain_areas.length === 0) {
    ctx.addIssue({ code: "custom", path: ["pain_areas"], message: "Нишон диҳед, ки кадом ҷой дард мекунад" });
  }
});

/** Зан бояд ба саволи ҳомиладорӣ ҷавоб диҳад: бе он нақша дода намешавад (дар база ҳам санҷида мешавад) */
export function checkPregnant(d: { body: { sex: Sex }; health: { health_pregnant?: boolean | null } }, ctx: z.RefinementCtx) {
  if (d.body.sex === "female" && d.health.health_pregnant == null) {
    ctx.addIssue({ code: "custom", path: ["health", "health_pregnant"], message: "Ҳа ё Не-ро интихоб кунед" });
  }
}

export const clientSignupSchema = z.object({
  account: accountSchema,
  body: bodySchema,
  place: placeSchema,
  schedule: scheduleSchema,
  health: healthSchema,
  consent,
}).superRefine(checkPregnant);
/** Профили мизоҷ: ҳамон майдонҳо ва рӯзи баркашӣ */
export const clientProfileSchema = z.object({
  body: bodySchema,
  place: placeSchema,
  schedule: scheduleSchema,
  health: healthSchema,
  weigh_day: z.number().int().min(1).max(7),
}).superRefine(checkPregnant);
export type ClientSignupInput = z.input<typeof clientSignupSchema>;

export const trainerSignupSchema = z.object({
  account: accountSchema,
  city_id: pick("Шаҳрро интихоб кунед"),
  gym_id: z.number().int().positive().nullable().optional(),
  new_gym_name: z.string().trim().max(80).optional(),
  sex: z.enum(["male", "female"], { error: "Мард ё зан-ро интихоб кунед" }),
  experience_years: num("Таҷриба", 0, 60, { int: true }),
  bio: z.string().trim().max(1000, "Матн хеле дароз аст").optional(),
  consent,
});
export type TrainerSignupInput = z.input<typeof trainerSignupSchema>;

/** Хатогиҳоро ба { "body.age": "..." } табдил медиҳад */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
