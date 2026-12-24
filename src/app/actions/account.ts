"use server";

import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { revalidatePath, updateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { currentYear } from "@/lib/health";
import { normalizePhone, phoneToLoginEmail } from "@/lib/phone";
import { checkSignup, type SignupMeta } from "@/lib/antispam";
import { forgetPushDevice } from "./push";
import { botUsername, sendTelegramMessage, telegramConfigured } from "@/lib/telegram";
import { notifyAccountDeleted, notifySignup } from "@/lib/admin-telegram";
import {
  clientSignupSchema, fieldErrors, passwordSchema, trainerSignupSchema,
  type ClientSignupInput, type TrainerSignupInput,
} from "@/lib/validation";

export type ActionResult =
  | { ok: true; message?: string; data?: Record<string, string> }
  | { ok: false; error: string; fields?: Record<string, string> };

const GENERIC_ERROR = "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.";
/** PostgREST: чунин сутун дар база нест */
const UNKNOWN_COLUMN = "PGRST204";

/** Зали навро месозад (тасдиқнашуда) ё зали ҳамноми мавҷударо бармегардонад */
async function resolveGym(
  admin: ReturnType<typeof createAdminClient>,
  cityId: number,
  gymId: number | null | undefined,
  newName: string | undefined,
  createdBy: string,
): Promise<number | null> {
  if (gymId) {
    const { data } = await admin.from("gyms").select("id, merged_into_id").eq("id", gymId).eq("city_id", cityId).maybeSingle();
    return data ? (data.merged_into_id ?? data.id) : null;
  }
  const name = newName?.trim();
  if (!name) return null;
  const { data: existing } = await admin.from("gyms").select("id, name, merged_into_id").eq("city_id", cityId);
  const same = existing?.find((g) => g.name.trim().toLowerCase() === name.toLowerCase());
  if (same) return same.merged_into_id ?? same.id;
  const { data, error } = await admin.from("gyms")
    .insert({ city_id: cityId, name, created_by: createdBy, approved: false }).select("id").single();
  if (error) throw error;
  return data.id;
}

async function phoneTaken(admin: ReturnType<typeof createAdminClient>, phone: string) {
  const { data } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  return Boolean(data);
}

/** Сабти номи мизоҷ. Пас аз муваффақият браузер бо ҳамин парол ворид мешавад. */
export async function signupClient(input: ClientSignupInput, meta?: SignupMeta): Promise<ActionResult> {
  // Аввал майдонҳо: хатои навиштан ба ҳадди «аккаунт аз як IP» ҳисоб намешавад
  const parsed = clientSignupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Лутфан хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  }
  const spam = await checkSignup(meta);
  if (spam) return { ok: false, error: spam };
  const { account, body, place, schedule, health } = parsed.data;
  const admin = createAdminClient();
  if (await phoneTaken(admin, account.phone)) {
    return { ok: false, error: "Бо ин рақам аллакай аккаунт ҳаст. Ворид шавед.", fields: { "account.phone": "Ин рақам аллакай сабт шудааст" } };
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email: phoneToLoginEmail(account.phone),
    password: account.password,
    email_confirm: true,
    user_metadata: { role: "client", full_name: account.full_name, phone: account.phone, phone2: account.phone2 ?? "", consent: true },
  });
  if (error || !created.user) return { ok: false, error: GENERIC_ERROR };
  const uid = created.user.id;

  try {
    const gymId = place.train_location === "gym"
      ? await resolveGym(admin, place.city_id, place.gym_id, place.new_gym_name, uid)
      : null;
    const level = schedule.level;
    const profile = {
      user_id: uid,
      birth_year: currentYear() - body.age,
      height_cm: body.height_cm,
      start_weight: body.start_weight,
      goal_weight: body.goal_weight,
      city_id: place.city_id,
      train_location: place.train_location,
      gym_id: gymId,
      home_equipment: place.train_location === "home" ? place.home_equipment : [],
      level,
      stage: level === "beginner" ? 1 : level === "intermediate" ? 2 : 3,
      training_days: [...schedule.training_days].sort(),
      training_time: schedule.training_time,
      health_heart: health.health_heart,
      health_bp: health.health_bp,
      health_diabetes: health.health_diabetes,
      health_joint: health.health_joint,
      pain_areas: health.health_joint ? health.pain_areas : [],
      health_notes: health.health_notes || null,
    };
    let { error: cpErr } = await admin.from("client_profiles")
      .insert({ ...profile, health_kidney: health.health_kidney, health_surgery: health.health_surgery, sex: body.sex, health_pregnant: body.sex === "female" ? health.health_pregnant : null });
    // то миграция ба база расад, сутуни ҷинс нест: мард чун пештара сабт мешавад, зан не (калорияи мард ба ӯ зиёд аст)
    if (cpErr?.code === UNKNOWN_COLUMN && body.sex === "male") ({ error: cpErr } = await admin.from("client_profiles")
      .insert({ ...profile, health_kidney: health.health_kidney, health_surgery: health.health_surgery }));
    if (cpErr) throw cpErr;
  } catch {
    await admin.auth.admin.deleteUser(uid);
    return { ok: false, error: GENERIC_ERROR };
  }
  // Хабар ба Telegram-и админ — пас аз ҷавоб, то сабти ном суст нашавад
  after(() => notifySignup("client", account.full_name, account.phone));
  return { ok: true, data: { email: phoneToLoginEmail(account.phone) } };
}

/** Сабти номи тренер — бе интизори админ фавран тасдиқ мешавад (қарори соҳиби лоиҳа, 2026-12-21) */
export async function signupTrainer(input: TrainerSignupInput, meta?: SignupMeta): Promise<ActionResult> {
  // Аввал майдонҳо: хатои навиштан ба ҳадди «аккаунт аз як IP» ҳисоб намешавад
  const parsed = trainerSignupSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Лутфан хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  }
  const spam = await checkSignup(meta);
  if (spam) return { ok: false, error: spam };
  const d = parsed.data;
  const admin = createAdminClient();
  if (await phoneTaken(admin, d.account.phone)) {
    return { ok: false, error: "Бо ин рақам аллакай аккаунт ҳаст. Ворид шавед.", fields: { "account.phone": "Ин рақам аллакай сабт шудааст" } };
  }
  const { data: created, error } = await admin.auth.admin.createUser({
    email: phoneToLoginEmail(d.account.phone),
    password: d.account.password,
    email_confirm: true,
    user_metadata: { role: "trainer", full_name: d.account.full_name, phone: d.account.phone, phone2: d.account.phone2 ?? "", consent: true },
  });
  if (error || !created.user) return { ok: false, error: GENERIC_ERROR };
  const uid = created.user.id;
  try {
    const gymId = await resolveGym(admin, d.city_id, d.gym_id, d.new_gym_name, uid);
    const row = {
      city_id: d.city_id, gym_id: gymId, experience_years: d.experience_years, bio: d.bio || null,
      approved: true, approved_at: new Date().toISOString(),
    };
    let { error: tpErr } = await admin.from("trainer_profiles").update({ ...row, sex: d.sex }).eq("user_id", uid);
    // то миграция ба база расад, сутуни ҷинс нест: тренер онро баъд дар «Профил» менависад
    if (tpErr?.code === UNKNOWN_COLUMN) ({ error: tpErr } = await admin.from("trainer_profiles").update(row).eq("user_id", uid));
    if (tpErr) throw tpErr;
  } catch {
    await admin.auth.admin.deleteUser(uid);
    return { ok: false, error: GENERIC_ERROR };
  }
  after(() => notifySignup("trainer", d.account.full_name, d.account.phone));
  return { ok: true, data: { email: phoneToLoginEmail(d.account.phone) } };
}

export async function logout() {
  const supabase = await createClient();
  await forgetPushDevice();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------------------------------------------------------------
// Telegram: пайванди якдафъаина (15 дақиқа)
// ---------------------------------------------------------------
export async function createTelegramLink(): Promise<ActionResult> {
  const user = await requireUser();
  const admin = createAdminClient();
  await admin.from("telegram_link_codes").delete().eq("user_id", user.id);
  const code = randomBytes(12).toString("base64url");
  const { error } = await admin.from("telegram_link_codes").insert({ code, user_id: user.id });
  if (error) return { ok: false, error: GENERIC_ERROR };
  return { ok: true, data: { url: `https://t.me/${botUsername()}?start=${code}` } };
}

// ---------------------------------------------------------------
// Барқарории парол
// ---------------------------------------------------------------
function hashCode(code: string, userId: string) {
  const pepper = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHash("sha256").update(`${userId}:${code}:${pepper}`).digest("hex");
}

const RESET_SENT = "Агар ин рақам ба Telegram пайваст бошад, рамзи 6-рақама ба Telegram фиристода шуд. " +
  "Агар пайваст набошад, ба админ муроҷиат кунед — ӯ паролро аз нав муқаррар мекунад.";

export async function requestPasswordReset(phoneInput: string): Promise<ActionResult> {
  const phone = normalizePhone(phoneInput ?? "");
  if (!phone) return { ok: false, error: "Рақами телефон бояд 9 рақам бошад" };
  if (!telegramConfigured()) {
    return { ok: false, error: "Telegram-бот ҳанӯз пайваст нашудааст. Барои барқарор кардани парол ба админ муроҷиат кунед." };
  }
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("id, telegram_chat_id, status").eq("phone", phone).maybeSingle();
  if (!p || !p.telegram_chat_id || p.status !== "active") return { ok: true, message: RESET_SENT };

  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await admin.from("password_reset_codes").select("id", { count: "exact", head: true })
    .eq("user_id", p.id).gte("created_at", hourAgo);
  if ((count ?? 0) >= 3) {
    return { ok: false, error: "Шумо дар як соат 3 рамз гирифтед. Каме баъд боз кӯшиш кунед." };
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await admin.from("password_reset_codes").update({ used_at: new Date().toISOString() })
    .eq("user_id", p.id).is("used_at", null);
  await admin.from("password_reset_codes").insert({ user_id: p.id, code_hash: hashCode(code, p.id) });
  await sendTelegramMessage(p.telegram_chat_id,
    `🔐 <b>VaznOff</b>\nРамзи барқарор кардани парол: <b>${code}</b>\nРамз 15 дақиқа эътибор дорад. Онро ба ҳеҷ кас нагӯед.`);
  return { ok: true, message: RESET_SENT };
}

export async function resetPasswordWithCode(
  phoneInput: string, code: string, newPassword: string,
): Promise<ActionResult> {
  const phone = normalizePhone(phoneInput ?? "");
  if (!phone) return { ok: false, error: "Рақами телефон нодуруст аст" };
  const pw = passwordSchema.safeParse(newPassword);
  if (!pw.success) return { ok: false, error: pw.error.issues[0].message };
  if (!/^\d{6}$/.test(code ?? "")) return { ok: false, error: "Рамз бояд 6 рақам бошад" };

  const admin = createAdminClient();
  const bad: ActionResult = { ok: false, error: "Рамз нодуруст ё кӯҳна аст" };
  const { data: p } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  if (!p) return bad;
  const { data: row } = await admin.from("password_reset_codes").select("id, code_hash, attempts")
    .eq("user_id", p.id).is("used_at", null).gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!row || row.attempts >= 5) return bad;

  const a = Buffer.from(row.code_hash, "hex");
  const b = Buffer.from(hashCode(code, p.id), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await admin.from("password_reset_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    return bad;
  }
  const { error } = await admin.auth.admin.updateUserById(p.id, { password: pw.data });
  if (error) return { ok: false, error: GENERIC_ERROR };
  await admin.from("password_reset_codes").update({ used_at: new Date().toISOString() }).eq("id", row.id);
  return { ok: true, message: "Парол нав шуд. Акнун ворид шавед." };
}

// ---------------------------------------------------------------
// Санҷиши пароли ҷорӣ (барои амалҳои ҳассос)
// ---------------------------------------------------------------
async function verifyPassword(phone: string, password: string): Promise<boolean> {
  const c = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password });
  if (!error) await c.auth.signOut({ scope: "local" });
  return !error;
}

/** Иваз кардани рақами телефон (логин) */
export async function changePhone(newPhoneInput: string, password: string): Promise<ActionResult> {
  const user = await requireUser();
  const phone = normalizePhone(newPhoneInput ?? "");
  if (!phone) return { ok: false, error: "Рақами нав бояд 9 рақам бошад" };
  if (phone === user.phone) return { ok: false, error: "Ин рақами ҳозираи шумост" };
  if (!(await verifyPassword(user.phone, password))) return { ok: false, error: "Парол нодуруст аст" };
  const admin = createAdminClient();
  if (await phoneTaken(admin, phone)) return { ok: false, error: "Бо ин рақам аккаунти дигар ҳаст" };
  const { error } = await admin.auth.admin.updateUserById(user.id, { email: phoneToLoginEmail(phone), email_confirm: true });
  if (error) return { ok: false, error: GENERIC_ERROR };
  const { error: pErr } = await admin.from("profiles").update({ phone, telegram_verified: false }).eq("id", user.id);
  if (pErr) {
    await admin.auth.admin.updateUserById(user.id, { email: phoneToLoginEmail(user.phone), email_confirm: true });
    return { ok: false, error: GENERIC_ERROR };
  }
  revalidatePath("/profile");
  return { ok: true, message: "Рақам иваз шуд. Минбаъд бо рақами нав ворид шавед." };
}

/** Нест кардани пурраи аккаунт: ҳамаи маълумот ва аксҳо */
export async function deleteAccount(password: string): Promise<ActionResult> {
  const user = await requireUser();
  if (user.role === "admin") return { ok: false, error: "Аккаунти админро аз ин ҷо нест кардан мумкин нест" };
  if (!(await verifyPassword(user.phone, password))) return { ok: false, error: "Парол нодуруст аст" };
  const admin = createAdminClient();
  for (const bucket of ["progress-photos", "food-photos"]) {
    for (;;) {
      const { data: files } = await admin.storage.from(bucket).list(user.id, { limit: 100 });
      if (!files || files.length === 0) break;
      await admin.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
      if (files.length < 100) break;
    }
  }
  // Хабарҳо дар бораи ин корбар, ки дар аккаунти дигарон (масалан тренер) ҳастанд:
  // онҳо номи ӯро доранд, бинобар ин бо аккаунт якҷоя нест мешаванд.
  const { error: nErr } = await admin.from("notifications").delete().contains("data", { client_id: user.id });
  if (nErr) return { ok: false, error: GENERIC_ERROR };
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: GENERIC_ERROR };
  updateTag("reviews"); // отзывро база бо аккаунт якҷоя нест кард
  const gone = { role: user.role, name: user.full_name, phone: user.phone };
  after(() => notifyAccountDeleted(gone.role as "client" | "trainer", gone.name, gone.phone));
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
