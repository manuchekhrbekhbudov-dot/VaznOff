"use server";

import { randomInt } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { setCronHome } from "@/lib/data/cron-home";
import { siteHost, siteUrl } from "@/lib/site";
import { ensureWebhook } from "@/lib/telegram-bot";
import { normalizePhone } from "@/lib/phone";
import type { ActionResult } from "./account";

const FAIL: ActionResult = { ok: false, error: "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед." };
type Admin = ReturnType<typeof createAdminClient>;

/** Пароли муваққатии хондашаванда (бе ҳарфҳои ба ҳам монанд) */
function tempPassword(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => abc[randomInt(abc.length)]).join("");
}

/** Админ пароли корбарро аз нав муқаррар мекунад ва пароли муваққатиро нишон медиҳад */
export async function adminResetPassword(phoneInput: string): Promise<ActionResult> {
  await requireUser(["admin"]);
  const phone = normalizePhone(phoneInput ?? "");
  if (!phone) return { ok: false, error: "Рақами телефон нодуруст аст" };
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("id, full_name, role").eq("phone", phone).maybeSingle();
  if (!p) return { ok: false, error: "Бо ин рақам корбар ёфт нашуд" };
  if (p.role === "admin") return { ok: false, error: "Пароли админро аз ин ҷо иваз кардан мумкин нест" };
  const password = tempPassword();
  const { error } = await admin.auth.admin.updateUserById(p.id, { password });
  if (error) return { ok: false, error: "Хатогӣ рух дод" };
  return {
    ok: true,
    message: `Пароли нав барои ${p.full_name}`,
    data: { password },
  };
}

/** 100 сол: Supabase «то абад» надорад */
const FOREVER = "876000h";

/**
 * Ду қулф: `status` сайтро фавран мебандад, ban намегузорад, ки корбар аз нав ворид шавад ё токени навро гирад.
 */
async function setBlocked(admin: Admin, id: string, blocked: boolean): Promise<boolean> {
  const ban = (on: boolean) => admin.auth.admin.updateUserById(id, { ban_duration: on ? FOREVER : "none" });
  if ((await ban(blocked)).error) return false;
  const { error } = await admin.from("profiles").update({ status: blocked ? "blocked" : "active" }).eq("id", id);
  if (error) await ban(!blocked);
  updateTag("reviews"); // отзыви аккаунти баста дар сайт намемонад
  return !error;
}

/** Аккаунтро бастан ё кушодан. Маълумоти корбар нест намешавад. */
export async function adminSetBlocked(userId: string, blocked: boolean): Promise<ActionResult> {
  await requireUser(["admin"]);
  if (!z.uuid().safeParse(userId).success) return FAIL;
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (!p) return { ok: false, error: "Корбар ёфт нашуд" };
  if (p.role === "admin") return { ok: false, error: "Аккаунти админро бастан мумкин нест" };
  if (!(await setBlocked(admin, userId, blocked))) return FAIL;
  revalidatePath("/admin/users");
  return { ok: true, message: blocked ? "Аккаунт баста шуд" : "Аккаунт кушода шуд" };
}

export async function adminSetTrainerApproval(trainerId: string, approve: boolean): Promise<ActionResult> {
  await requireUser(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin.from("trainer_profiles").update({
    approved: approve, approved_at: approve ? new Date().toISOString() : null,
  }).eq("user_id", trainerId);
  if (error) return { ok: false, error: "Хатогӣ рух дод" };
  if (!approve) {
    // радшуда: аккаунт баста мешавад, то дар рӯйхат пайдо нашавад
    await setBlocked(admin, trainerId, true);
  }
  // revalidatePath лозим нест: саҳифа динамикӣ аст, натиҷа дар сатр нишон дода мешавад
  return { ok: true, message: approve ? "Тренер тасдиқ шуд" : "Тренер рад шуд" };
}

// ---------------------------------------------------------------- залҳо

const gymName = z.string().trim().min(2, "Номро нависед").max(80, "Ном хеле дароз аст");

/** Номи зал ва тасдиқи он: баъди тасдиқ ҳама онро дар рӯйхат мебинанд */
export async function saveGym(id: number, name: string): Promise<ActionResult> {
  await requireUser(["admin"]);
  const parsed = gymName.safeParse(name);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { error } = await createAdminClient().from("gyms").update({ name: parsed.data, approved: true }).eq("id", id);
  if (error) return error.code === "23505" ? { ok: false, error: "Дар ин шаҳр чунин зал аллакай ҳаст. Онҳоро якҷоя кунед." } : FAIL;
  revalidatePath("/admin/gyms");
  return { ok: true, message: "Нигоҳ дошта шуд: зал дар рӯйхат аст" };
}

/** Зали такрориро ба зали дуруст якҷоя мекунад: корбаронаш ба он мегузаранд */
export async function mergeGym(id: number, into: number): Promise<ActionResult> {
  await requireUser(["admin"]);
  if (!Number.isInteger(id) || !Number.isInteger(into)) return FAIL;
  const { error } = await createAdminClient().rpc("merge_gym", { p_from: id, p_into: into });
  if (error) return error.code === "22023" ? { ok: false, error: "Ду зали гуногуни як шаҳрро интихоб кунед" } : FAIL;
  revalidatePath("/admin/gyms");
  return { ok: true, message: "Залҳо якҷоя шуданд" };
}

const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)\b/;

/**
 * Домен ё сервер иваз шуд: ёдраскуниҳо ва бот минбаъд аз ҳамин суроға кор мекунанд.
 * Аввал аз берун месанҷем, ки суроға дар ҳақиқат ба ҳамин сайт мебарад: хато бошад, ёдраскуниҳо хомӯш мешуданд.
 */
export async function moveRemindersHere(): Promise<ActionResult> {
  await requireUser(["admin"]);
  const to = siteUrl();
  const r = await fetch(`${to}/api/health`, { cache: "no-store", redirect: "manual", signal: AbortSignal.timeout(8000) }).catch(() => null);
  const next = r && r.status >= 300 && r.status < 400 ? r.headers.get("location") : null;
  if (next) return { ok: false, error: `${siteHost()} ба суроғаи дигар мебарад. Дар танзимоти сервер NEXT_PUBLIC_SITE_URL-ро ба ${new URL(next, to).origin} иваз кунед ва сайтро аз нав нашр кунед.` };
  const ours = r?.ok && ((await r.json().catch(() => null)) as { site?: string } | null)?.site === "vaznoff";
  // localhost танҳо дар компютер, бо базаи маҳаллӣ
  if (!ours || (LOCAL.test(to) && !LOCAL.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""))) {
    return { ok: false, error: `Суроғаи ${siteHost()} ҳоло кушода намешавад. Домени нав то чанд соат баъди пайваст кор карда метавонад. Баъдтар боз пахш кунед.` };
  }
  if (!(await setCronHome())) return FAIL;
  await ensureWebhook();
  revalidatePath("/admin");
  return { ok: true, message: `Тайёр. Ёдраскуниҳо ва бот акнун аз ${siteHost()} кор мекунанд.` };
}
