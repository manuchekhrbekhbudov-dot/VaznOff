import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

export function botUsername(): string {
  return (process.env.TELEGRAM_BOT_USERNAME || "VaznOffTJ_bot").replace(/^@/, "").trim();
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://vaznoff.vercel.app").replace(/\/+$/, "");
}

/**
 * Калиди махфии webhook. Агар TELEGRAM_WEBHOOK_SECRET гузошта нашуда бошад,
 * аз худи токен ҳосил мешавад (HMAC) — ягон калиди иловагӣ лозим нест.
 */
export function webhookSecret(): string | null {
  const explicit = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (explicit) return explicit;
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return null;
  return createHmac("sha256", token).update("vaznoff-webhook").digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

type TgResult<T> = { ok: boolean; result?: T; description?: string; error_code?: number };

/** Дархост ба Telegram Bot API. Ҳеҷ гоҳ exception намепартояд. */
export async function tgApi<T = unknown>(method: string, body: Record<string, unknown>): Promise<TgResult<T>> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return { ok: false, description: "no token" };
  try {
    // TELEGRAM_API_BASE — танҳо барои санҷиши локалӣ (сервери қалбакӣ); дар Vercel гузошта намешавад
    const base = (process.env.TELEGRAM_API_BASE || "https://api.telegram.org").replace(/\/+$/, "");
    const res = await fetch(`${base}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return (await res.json()) as TgResult<T>;
  } catch {
    return { ok: false, description: "network" };
  }
}

/** Паём ба Telegram. Агар бот танзим нашуда бошад, false бармегардонад. */
export async function sendTelegramMessage(
  chatId: number | string, text: string, extra: Record<string, unknown> = {},
): Promise<boolean> {
  const r = await tgApi("sendMessage", {
    chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra,
  });
  return r.ok;
}

/** Барои матнҳое, ки аз корбар меоянд (ном ва ғ.) */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
