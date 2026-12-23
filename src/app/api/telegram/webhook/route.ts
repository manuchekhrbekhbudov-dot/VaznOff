import { handleUpdate, type TgUpdate } from "@/lib/telegram-bot";
import { reportError } from "@/lib/error-report";
import { safeEqual, webhookSecret } from "@/lib/telegram";

/** Telegram ҳар паёмро ба ин ҷо мефиристад (webhook). */
export async function POST(request: Request) {
  const secret = webhookSecret();
  const got = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!secret || !safeEqual(got, secret)) return new Response("forbidden", { status: 403 });

  let update: TgUpdate;
  try {
    update = (await request.json()) as TgUpdate;
  } catch {
    return new Response("ok");
  }
  try {
    await handleUpdate(update);
  } catch (e) {
    console.error("telegram webhook", e);
    await reportError({ place: "route", route: "/api/telegram/webhook", message: e instanceof Error ? e.message : String(e) });
  }
  // Ҳамеша 200, то Telegram ҳамон паёмро такрор нафиристад
  return new Response("ok");
}
