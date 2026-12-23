import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl, telegramConfigured, tgApi, webhookSecret } from "@/lib/telegram";
import { deliverPendingNotifications } from "@/lib/telegram-bot";
import { deliverPush } from "@/lib/data/push";
import { maybeSendDailyReport } from "@/lib/admin-telegram";

export const maxDuration = 30;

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

  // Хабар ба худи телефон аз Telegram вобаста нест
  const push = await deliverPush();
  if (!telegramConfigured()) return Response.json({ telegram: "not configured", ...push });

  // Webhook-и бот: агар суроға дигар бошад, худкор насб мекунем
  const want = `${siteUrl()}/api/telegram/webhook`;
  const info = await tgApi<{ url: string }>("getWebhookInfo", {});
  let webhook = "ok";
  if (info.ok && info.result?.url !== want) {
    const set = await tgApi("setWebhook", {
      url: want, secret_token: webhookSecret(), allowed_updates: ["message"], drop_pending_updates: false,
    });
    webhook = set.ok ? "set" : `error: ${set.description ?? "unknown"}`;
    if (set.ok) {
      await tgApi("setMyCommands", {
        commands: [
          { command: "start", description: "Оғоз" },
          { command: "admin", description: "Навиштан ба админ" },
          { command: "stop", description: "Қатъ кардани пайванд" },
        ],
      });
    }
  } else if (!info.ok) webhook = `error: ${info.description ?? "unknown"}`;

  const delivered = await deliverPendingNotifications();
  const report = await maybeSendDailyReport();
  return Response.json({ webhook, ...delivered, ...push, report });
}
