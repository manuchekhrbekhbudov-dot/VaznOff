import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizePhone } from "@/lib/phone";
import { siteUrl } from "@/lib/site";
import { escapeHtml, sendTelegramMessage, tgApi, tgBusy, tgSend, webhookSecret } from "@/lib/telegram";
import { adminChatId, buildReportText, isAdminChat, notifyAdmin } from "@/lib/admin-telegram";
import { periodDay } from "@/lib/admin-report";
import { DAY_ONLY, DELIVERY_MS, freshOnly, isQuiet } from "@/lib/web-push";

/** Қисмҳои лозимии Update аз Telegram */
export type TgUpdate = {
  update_id: number;
  message?: {
    message_id: number;
    from?: { id: number; is_bot?: boolean; first_name?: string; last_name?: string; username?: string };
    chat: { id: number; type: string };
    text?: string;
    reply_to_message?: { text?: string };
    contact?: { phone_number: string; user_id?: number };
  };
};

const REMOVE_KEYBOARD = { reply_markup: { remove_keyboard: true } };
const CONTACT_KEYBOARD = {
  reply_markup: {
    keyboard: [[{ text: "📱 Фиристодани рақам", request_contact: true }]],
    resize_keyboard: true,
    one_time_keyboard: true,
  },
};

function helpText(): string {
  return [
    "💚 <b>VaznOff</b> — платформаи кам кардани вазн.",
    "",
    "Барои пайваст кардани аккаунт:",
    `1. Ба сайт ворид шавед: ${siteUrl()}`,
    "2. Дар «Профил» тугмаи «Пайваст кардан ба Telegram»-ро пахш кунед.",
    "",
    "Фармонҳо:",
    "/start — оғоз",
    "/admin — навиштан ба админ",
    "/stop — қатъ кардани пайванд",
  ].join("\n");
}

/** Як Update-ро коркард мекунад. Ҳамеша бе exception тамом мешавад. */
export async function handleUpdate(update: TgUpdate): Promise<void> {
  const msg = update.message;
  if (!msg || msg.chat.type !== "private" || msg.from?.is_bot) return;
  const chatId = msg.chat.id;
  const admin = createAdminClient();

  // 1) Рақами телефон (тугмаи «Фиристодани рақам»)
  if (msg.contact) {
    if (!msg.from || msg.contact.user_id !== msg.from.id) {
      await sendTelegramMessage(chatId, "Лутфан рақами <b>худатонро</b> бо тугмаи «📱 Фиристодани рақам» фиристед.", CONTACT_KEYBOARD);
      return;
    }
    const { data: link } = await admin.from("telegram_link_codes")
      .select("code, user_id").eq("chat_id", chatId).is("used_at", null)
      .gt("expires_at", new Date().toISOString()).limit(1).maybeSingle();
    if (!link) {
      await sendTelegramMessage(chatId,
        "Пайванд кӯҳна шудааст ё ёфт нашуд. Дар сайт боз «Пайваст кардан ба Telegram»-ро пахш кунед.", REMOVE_KEYBOARD);
      return;
    }
    const phone = normalizePhone(msg.contact.phone_number);
    const { data: profile } = await admin.from("profiles")
      .select("id, phone, full_name, status").eq("id", link.user_id).maybeSingle();
    if (!profile || profile.status !== "active") {
      await sendTelegramMessage(chatId, "Аккаунт фаъол нест. Ба админ муроҷиат кунед.", REMOVE_KEYBOARD);
      return;
    }
    if (!phone || phone !== profile.phone) {
      await sendTelegramMessage(chatId,
        "❌ Рақами Telegram бо рақами аккаунти VaznOff мувофиқ нест.\n" +
        "Аз Telegram-е пайваст шавед, ки бо ҳамон рақам сабт шудааст.", REMOVE_KEYBOARD);
      return;
    }
    // Ин чат дар як вақт танҳо ба як аккаунт пайваст аст
    await admin.from("profiles").update({ telegram_chat_id: null, telegram_verified: false })
      .eq("telegram_chat_id", chatId).neq("id", profile.id);
    const { error } = await admin.from("profiles")
      .update({ telegram_chat_id: chatId, telegram_verified: true }).eq("id", profile.id);
    if (error) {
      await sendTelegramMessage(chatId, "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.", REMOVE_KEYBOARD);
      return;
    }
    await admin.from("telegram_link_codes").update({ used_at: new Date().toISOString() }).eq("user_id", profile.id);
    await sendTelegramMessage(chatId,
      `✅ Тайёр, ${escapeHtml(profile.full_name)}! Telegram ба аккаунти VaznOff пайваст шуд.\n` +
      "Акнун ёдраскуниҳо ва хабарҳо ба ин ҷо меоянд.", REMOVE_KEYBOARD);
    return;
  }

  const text = (msg.text ?? "").trim();

  // 1б) Чати админ: ҷавоб ба паёми корбар (Reply) ва /report
  if (isAdminChat(chatId)) {
    if (text === "/report") {
      await sendTelegramMessage(chatId, await buildReportText(periodDay(new Date()))
        .catch(() => "Ҳисобот ҳоло тайёр нашуд. Баъди якчанд дақиқа боз /report нависед."));
      return;
    }
    const target = msg.reply_to_message?.text?.match(/🆔\s*(-?\d{3,20})/)?.[1];
    if (target && text && !text.startsWith("/")) {
      const ok = await sendTelegramMessage(target, `💬 <b>Ҷавоби админи VaznOff:</b>\n${escapeHtml(text.slice(0, 3500))}`);
      await sendTelegramMessage(chatId, ok ? "✅ Ҷавоб фиристода шуд." : "❌ Фиристода нашуд (шояд корбар ботро баст).");
      return;
    }
    if (text && !text.startsWith("/")) {
      await sendTelegramMessage(chatId,
        "Шумо админ ҳастед. Барои ҷавоб додан ба корбар паёми ӯро <b>Reply</b> кунед.\n/report — ҳисоботи имрӯз ҳоло.");
      return;
    }
  }

  // 1в) Навиштан ба админ: /admin, /start admin (аз саҳифаи «Паролро фаромӯш кардед?»)
  if (text === "/admin" || text === "/start admin") {
    await sendTelegramMessage(chatId, adminChatId()
      ? "✍️ Паёми худро ҳамин ҷо нависед — он ба админ мерасад ва ҷавоб ҳам ҳамин ҷо меояд.\n" +
        "Агар паролро фаромӯш карда бошед, рақами телефони аккаунтро ҳам нависед."
      : helpText());
    return;
  }

  // 2) /start <рамз>
  if (text.startsWith("/start")) {
    const code = text.split(/\s+/)[1];
    if (code) {
      const { data: link } = await admin.from("telegram_link_codes")
        .select("code").eq("code", code).is("used_at", null)
        .gt("expires_at", new Date().toISOString()).maybeSingle();
      if (!link) {
        await sendTelegramMessage(chatId,
          "Ин пайванд кӯҳна шудааст (15 дақиқа эътибор дорад). Дар сайт боз «Пайваст кардан ба Telegram»-ро пахш кунед.");
        return;
      }
      await admin.from("telegram_link_codes").update({ chat_id: chatId }).eq("code", code);
      await sendTelegramMessage(chatId,
        "👋 Хуш омадед ба <b>VaznOff</b>!\n\nБарои тасдиқ тугмаи поёнро пахш кунед — рақами телефони шумо фиристода мешавад. " +
        "Он бояд бо рақами аккаунт якхела бошад.", CONTACT_KEYBOARD);
      return;
    }
    const { data: me } = await admin.from("profiles").select("full_name").eq("telegram_chat_id", chatId).maybeSingle();
    if (me) {
      await sendTelegramMessage(chatId, `✅ ${escapeHtml(me.full_name)}, Telegram-и шумо пайваст аст. Ёдраскуниҳо ба ин ҷо меоянд.`);
      return;
    }
    await sendTelegramMessage(chatId, helpText());
    return;
  }

  // 3) /stop — қатъ кардани пайванд
  if (text === "/stop") {
    const { data: me } = await admin.from("profiles").select("id").eq("telegram_chat_id", chatId).maybeSingle();
    if (me) {
      await admin.from("profiles").update({ telegram_chat_id: null, telegram_verified: false }).eq("id", me.id);
      await sendTelegramMessage(chatId, "Пайванд қатъ шуд. Хабарҳо акнун танҳо дар сайт (зангӯлача 🔔) нишон дода мешаванд.", REMOVE_KEYBOARD);
    } else {
      await sendTelegramMessage(chatId, "Ин Telegram ба ягон аккаунт пайваст нест.", REMOVE_KEYBOARD);
    }
    return;
  }

  // 4) Ҳар паёми дигар ба админ меравад
  const body = text.startsWith("/admin ") ? text.slice(7).trim() : text;
  if (body && !body.startsWith("/") && adminChatId()) {
    const { data: me } = await admin.from("profiles").select("full_name, phone, role")
      .eq("telegram_chat_id", chatId).maybeSingle();
    const tg = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ") +
      (msg.from?.username ? ` @${msg.from.username}` : "");
    const who = me
      ? `${escapeHtml(me.full_name)} (${me.role === "trainer" ? "тренер" : me.role === "admin" ? "админ" : "мизоҷ"}) — ${escapeHtml(me.phone)}`
      : "аккаунт пайваст нест";
    const ok = await notifyAdmin(
      `📩 <b>Паём ба админ</b>\nАз: ${who}\nTelegram: ${escapeHtml(tg || "—")}\n🆔 ${chatId}\n\n${escapeHtml(body.slice(0, 3000))}`,
    );
    await sendTelegramMessage(chatId, ok
      ? "✅ Паёми шумо ба админ фиристода шуд. Ҷавоб ҳамин ҷо меояд."
      : "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед.");
    return;
  }

  await sendTelegramMessage(chatId, helpText());
}

/** Telegram дар як сония то 30 паём мегирад */
const PER_SECOND = 25;

/**
 * Хабарҳои навро (24 соати охир) ба Telegram мефиристад, то вақти тик тамом шавад. Ёдраскунии машқи соати 18:00
 * ба ҳама якбора пайдо мешавад: яке баъди дигар ба ҳазор мизоҷ баъди як соат мерасид.
 */
export async function deliverPendingNotifications(now = new Date()): Promise<{ sent: number; failed: number }> {
  const admin = createAdminClient();
  const end = Date.now() + DELIVERY_MS;
  let sent = 0, failed = 0;
  /** Telegram банд буд: баъди кор қайдашро мегирем, то бо тики навбатӣ раванд */
  const later: number[] = [];
  while (Date.now() < end) {
    const second = new Promise((ok) => setTimeout(ok, 1000));
    let q = admin.from("notifications")
      .select("id, title, body, data, profiles!inner(telegram_chat_id)")
      .is("telegram_sent_at", null).gte("created_at", new Date(now.getTime() - 24 * 3600_000).toISOString())
      .or(freshOnly(now))
      .not("profiles.telegram_chat_id", "is", null).eq("profiles.status", "active")
      .order("created_at").order("id").limit(PER_SECOND);
    // «Мо шуморо интизорем» нисфи шаб сохта мешавад: онро саҳар мефиристем
    if (isQuiet(now)) q = q.not("kind", "in", `(${DAY_ONLY.join(",")})`);
    const { data: rows } = await q;
    if (!rows?.length) break;
    // Аввал қайд мекунем: агар сервер дар миёна қатъ шавад, ҳамон хабар дубора намеояд
    const { data: mine } = await admin.from("notifications").update({ telegram_sent_at: now.toISOString() })
      .in("id", rows.map((r) => r.id)).is("telegram_sent_at", null).select("id");
    const taken = new Set((mine ?? []).map((r) => r.id));
    const before = later.length;
    await Promise.all(rows.filter((n) => taken.has(n.id)).map(async (n) => {
      const { path } = n.data as { path?: string };
      const r = await tgSend(n.profiles.telegram_chat_id!,
        `🔔 <b>${escapeHtml(n.title)}</b>${n.body ? `\n${escapeHtml(n.body)}` : ""}\n\n${siteUrl()}${path ?? ""}`);
      if (r.ok) sent++; else failed++;
      // Бот баста шуд: такрор намекунем, хабар дар сайт ҳаст
      if (tgBusy(r)) later.push(n.id);
    }));
    // нисфи даста нарафт: Telegram ҳоло ҷавоб намедиҳад, бештар фишор намеоварем
    if (rows.length < PER_SECOND || later.length - before > PER_SECOND / 2) break;
    await second;
  }
  if (later.length) await admin.from("notifications").update({ telegram_sent_at: null }).in("id", later);
  return { sent, failed };
}

/** Telegram паёмҳоро ба ҳамин сайт фиристад: агар суроға дигар шуда бошад (домен, сервери нав), худкор насб мешавад */
export async function ensureWebhook(): Promise<string> {
  const want = `${siteUrl()}/api/telegram/webhook`;
  const info = await tgApi<{ url: string }>("getWebhookInfo", {});
  if (!info.ok) return `error: ${info.description ?? "unknown"}`;
  if (info.result?.url === want) return "ok";
  const set = await tgApi("setWebhook", { url: want, secret_token: webhookSecret(), allowed_updates: ["message"], drop_pending_updates: false });
  if (!set.ok) return `error: ${set.description ?? "unknown"}`;
  await tgApi("setMyCommands", {
    commands: [
      { command: "start", description: "Оғоз" },
      { command: "admin", description: "Навиштан ба админ" },
      { command: "stop", description: "Қатъ кардани пайванд" },
    ],
  });
  return "set";
}
