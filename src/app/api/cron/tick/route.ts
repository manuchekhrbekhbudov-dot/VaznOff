import { createAdminClient } from "@/lib/supabase/admin";
import { telegramConfigured } from "@/lib/telegram";
import { deliverPendingNotifications, ensureWebhook } from "@/lib/telegram-bot";
import { noteTick } from "@/lib/data/cron-home";
import { deliverPush } from "@/lib/data/push";
import { maybeSendDailyReport } from "@/lib/admin-telegram";

/** Паёмҳо то 40 сония мераванд (DELIVERY_MS) ва боз ҳисоботи шабона */
export const maxDuration = 60;

/**
 * Ҳар 5 дақиқа pg_cron (функсияи cron_tick дар база) ин ҷоро даъват мекунад.
 * Калиди махфӣ дар Supabase Vault аст; сайт онро бо cron_secret_ok() месанҷад.
 */
export async function POST(request: Request) {
  const got = request.headers.get("x-cron-secret") ?? "";
  if (got.length < 32) return new Response("forbidden", { status: 403 });
  const admin = createAdminClient();
  const { data: ok } = await admin.rpc("cron_secret_ok", { p_secret: got });
  if (!ok) return new Response("forbidden", { status: 403 });

  // Хабар ба худи телефон аз Telegram вобаста нест: якҷоя мераванд, якдигарро интизор намешаванд
  const [push, telegram] = await Promise.all([deliverPush(), telegramTick(), noteTick()]);
  return Response.json({ ...telegram, ...push });
}

async function telegramTick() {
  if (!telegramConfigured()) return { telegram: "not configured" };
  const webhook = await ensureWebhook();
  const delivered = await deliverPendingNotifications();
  const report = await maybeSendDailyReport();
  return { webhook, ...delivered, report };
}
