"use server";

import { randomInt } from "node:crypto";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import type { ActionResult } from "./account";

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

export async function adminSetTrainerApproval(trainerId: string, approve: boolean): Promise<ActionResult> {
  await requireUser(["admin"]);
  const admin = createAdminClient();
  const { error } = await admin.from("trainer_profiles").update({
    approved: approve, approved_at: approve ? new Date().toISOString() : null,
  }).eq("user_id", trainerId);
  if (error) return { ok: false, error: "Хатогӣ рух дод" };
  if (!approve) {
    // радшуда: аккаунт баста мешавад, то дар рӯйхат пайдо нашавад
    await admin.from("profiles").update({ status: "blocked" }).eq("id", trainerId);
  }
  // revalidatePath лозим нест: саҳифа динамикӣ аст, натиҷа дар сатр нишон дода мешавад
  return { ok: true, message: approve ? "Тренер тасдиқ шуд" : "Тренер рад шуд" };
}
