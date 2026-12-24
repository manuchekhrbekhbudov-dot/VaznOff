"use server";

import { cookies } from "next/headers";
import { requireUser } from "@/lib/auth";
import { endpointAllowed, pushKeys, sendPush } from "@/lib/data/push";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { pushKeysOk } from "@/lib/web-push";
import type { ActionResult } from "./account";

/** Ҳамин телефон кадом сатр аст: ҳангоми «Баромадан» маҳз ҳамон нест мешавад */
const COOKIE = "vz-push";
const MAX_DEVICES = 5;
const FAIL = { ok: false as const, error: "Пайваст нашуд. Интернетро санҷед ва боз кӯшиш кунед." };

/** Калиди кушодаи сайт барои браузер */
export async function getPushKey(): Promise<string | null> {
  await requireUser();
  return (await pushKeys(createAdminClient()))?.public ?? null;
}

/** Ин телефон барои ҳамин корбар хабар мегирад? */
export async function pushOn(endpoint: string): Promise<boolean> {
  const user = await requireUser();
  const { data } = await createAdminClient().from("push_subscriptions").select("id").eq("endpoint", String(endpoint)).eq("user_id", user.id).maybeSingle();
  return !!data;
}

export async function enablePush(sub: { endpoint: string; p256dh: string; auth: string }): Promise<ActionResult> {
  const user = await requireUser();
  const endpoint = String(sub?.endpoint ?? ""), p256dh = String(sub?.p256dh ?? ""), auth = String(sub?.auth ?? "");
  if (endpoint.length > 1000 || !endpointAllowed(endpoint) || !pushKeysOk(p256dh, auth)) {
    return { ok: false, error: "Ин браузер хабарро дастгирӣ намекунад. Дар Chrome ё Safari кушоед." };
  }
  const admin = createAdminClient();
  const keys = await pushKeys(admin);
  if (!keys) return FAIL;
  // Телефони муштарак: суроға ба корбаре мегузарад, ки ҳоло ворид аст
  const { data: row, error } = await admin.from("push_subscriptions")
    .upsert({ user_id: user.id, endpoint, p256dh, auth, created_at: new Date().toISOString() }, { onConflict: "endpoint" }).select("id").single();
  if (error) return FAIL;
  const { data: old } = await admin.from("push_subscriptions").select("id").eq("user_id", user.id).order("created_at", { ascending: false }).range(MAX_DEVICES, 50);
  if (old?.length) await admin.from("push_subscriptions").delete().in("id", old.map((r) => r.id));
  (await cookies()).set(COOKIE, row.id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 400 * 86400 });
  const sent = await sendPush({ endpoint, p256dh, auth }, { title: "Тайёр! Хабарҳо ба ин ҷо меоянд", body: "Ёдраскунӣ пеш аз тренировка, рӯзи вазнкашӣ ва ҷамъбасти ҳафта.", path: "/app", tag: "hello" }, keys, 600);
  if (sent !== "ok") {
    await admin.from("push_subscriptions").delete().eq("id", row.id);
    return FAIL;
  }
  return { ok: true, message: "Хабар ба телефон фаъол шуд. Паёми санҷишӣ фиристодем." };
}

export async function disablePush(endpoint: string): Promise<ActionResult> {
  const user = await requireUser();
  const { error } = await createAdminClient().from("push_subscriptions").delete().eq("endpoint", String(endpoint)).eq("user_id", user.id);
  (await cookies()).delete(COOKIE);
  return error ? FAIL : { ok: true, message: "Хабар ба ин телефон қатъ шуд" };
}

/** Пеш аз «Баромадан»: хабарҳои ин корбар дигар ба ҳамин телефон намеоянд */
export async function forgetPushDevice(): Promise<void> {
  const jar = await cookies(), id = jar.get(COOKIE)?.value;
  if (!id) return;
  jar.delete(COOKIE);
  const { data } = await (await createClient()).auth.getClaims();
  const user = data?.claims?.sub;
  if (user && /^[0-9a-f-]{36}$/.test(id)) await createAdminClient().from("push_subscriptions").delete().eq("id", id).eq("user_id", user);
}
