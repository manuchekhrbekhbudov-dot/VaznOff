import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";
import { allRows } from "@/lib/data/rows";
import {
  dushanbeDate, formatDailyReport, parseLeft, periodDay, periodRange, reportDue,
  type LeftCounts,
} from "@/lib/admin-report";

/**
 * Telegram-и админ. Chat ID танҳо дар танзимоти махфии Vercel аст
 * (TELEGRAM_ADMIN_CHAT_ID), на дар код.
 */
export function adminChatId(): string | null {
  const v = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  return v && /^-?\d{3,20}$/.test(v) ? v : null;
}

export function isAdminChat(chatId: number | string): boolean {
  const a = adminChatId();
  return a !== null && String(chatId) === a;
}

/** Паём ба админ. Ҳеҷ гоҳ exception намепартояд. */
export async function notifyAdmin(text: string): Promise<boolean> {
  const chat = adminChatId();
  if (!chat) return false;
  try {
    return await sendTelegramMessage(chat, text);
  } catch {
    return false;
  }
}

const ROLE_TJ = { client: "Мизоҷ", trainer: "Тренер" } as const;

export async function notifySignup(role: "client" | "trainer", fullName: string, phone: string, extra?: string) {
  await notifyAdmin(
    `🟢 <b>${role === "client" ? "Мизоҷи нав" : "Тренери нав"}</b>\n` +
    `${escapeHtml(fullName)} — ${escapeHtml(phone)}${extra ? `\n${escapeHtml(extra)}` : ""}`,
  );
}

/**
 * Аккаунт нест шуд: ба админ хабар ва +1 ба ҳисоби «рафтагони имрӯз».
 * Дар база танҳо шумора мемонад (бе ном ва рақам) — маълумоти корбар нест мешавад.
 */
export async function notifyAccountDeleted(role: "client" | "trainer", fullName: string, phone: string) {
  try {
    const admin = createAdminClient();
    const key = `left:${periodDay(new Date())}`;
    const { data } = await admin.from("app_config").select("value").eq("key", key).maybeSingle();
    const left: LeftCounts = parseLeft(data?.value);
    left[role] += 1;
    await admin.from("app_config").upsert({ key, value: JSON.stringify(left), updated_at: new Date().toISOString() });
  } catch {
    // ҳисоб муҳим нест — нест кардани аккаунт бояд ҳамеша кор кунад
  }
  await notifyAdmin(`🔴 <b>${ROLE_TJ[role]} аккаунташро нест кард</b>\n${escapeHtml(fullName)} — ${escapeHtml(phone)}`);
}

/** Отзыви нав ё ивазшуда: админ мехонад, чӣ дар сайт пайдо шуд ё чаро тасдиқи ӯ лозим аст */
export async function notifyReview(r: { edited: boolean; name: string; rating: number; body: string; shown: boolean; why: string | null }) {
  await notifyAdmin([
    `⭐️ <b>${r.edited ? "Отзыв иваз шуд" : "Отзыви нав"}: ${r.rating} аз 5</b>`,
    escapeHtml(r.name), "", escapeHtml(r.body), "",
    r.shown ? "Дар сайт аст." : `Дар сайт нест, тасдиқи шумо лозим аст.${r.why ? ` ${r.why}.` : ""}`,
    `${siteUrl()}/admin/reviews`,
  ].join("\n"));
}

/** Матни ҳисобот барои «рӯзи ҳисобот» (23:00 → 23:00, вақти Душанбе) */
export async function buildReportText(day: string): Promise<string> {
  const admin = createAdminClient();
  const [from, to] = periodRange(day);
  const came = (role: "client" | "trainer") => allRows((a, b) => admin.from("profiles").select("full_name, phone")
    .eq("role", role).gte("created_at", from).lt("created_at", to).order("created_at").order("id").range(a, b));
  const [newClients, newTrainers, leftRow, foods, weights, done, totC, totT] = await Promise.all([
    came("client"), came("trainer"),
    admin.from("app_config").select("value").eq("key", `left:${day}`).maybeSingle(),
    allRows((a, b) => admin.from("food_logs").select("client_id").eq("eaten_on", day).order("id").range(a, b)),
    allRows((a, b) => admin.from("weight_logs").select("client_id").eq("log_date", day).order("id").range(a, b)),
    allRows((a, b) => admin.from("workouts").select("client_id").eq("workout_date", day).eq("status", "done").order("id").range(a, b)),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "client"),
    admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "trainer"),
  ]);
  const active = new Set([...foods, ...weights, ...done].map((r) => r.client_id));

  return formatDailyReport({
    day, newClients, newTrainers,
    left: parseLeft(leftRow.data?.value),
    activeClients: active.size,
    workoutsDone: done.length,
    totalClients: totC.count ?? 0,
    totalTrainers: totT.count ?? 0,
  });
}

const REPORT_KEY = "admin_report_last_day";

/** Ҳисоботи шабона (23:00 Душанбе), як бор дар рӯз. cron/tick ҳар 5 дақиқа даъват мекунад. */
export async function maybeSendDailyReport(now = new Date()): Promise<string> {
  if (!adminChatId()) return "no admin chat";
  const admin = createAdminClient();
  const day = dushanbeDate(now);
  const { data: last } = await admin.from("app_config").select("value").eq("key", REPORT_KEY).maybeSingle();
  if (!reportDue(now, last?.value ?? null)) return "not due";

  // Аввал «банд» мекунем, то ду tick-и ҳамзамон ду ҳисобот нафиристанд
  if (last) {
    const { data: claimed } = await admin.from("app_config")
      .update({ value: day, updated_at: now.toISOString() })
      .eq("key", REPORT_KEY).eq("value", last.value).select("key");
    if (!claimed?.length) return "taken";
  } else {
    const { error } = await admin.from("app_config").insert({ key: REPORT_KEY, value: day });
    if (error) return "taken";
  }

  // база ё Telegram ҷавоб надод: рӯзро бармегардонем, tick-и навбатӣ боз кӯшиш мекунад
  const ok = await buildReportText(day).then(notifyAdmin, () => false);
  if (!ok) {
    // Telegram ҷавоб надод — tick-и навбатӣ боз кӯшиш мекунад
    await admin.from("app_config").update({ value: last?.value ?? "" }).eq("key", REPORT_KEY);
    return "send failed";
  }
  // ҳисобҳои кӯҳнаи «рафтагон» (беш аз 7 рӯз) тоза мешаванд
  const old = dushanbeDate(new Date(now.getTime() - 7 * 86400_000));
  await admin.from("app_config").delete().like("key", "left:%").lt("key", `left:${old}`);
  return "sent";
}
