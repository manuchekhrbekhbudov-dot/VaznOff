"use server";

import { after } from "next/server";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { notifyReview } from "@/lib/admin-telegram";
import { getClientProfile } from "@/lib/data/client";
import { notify } from "@/lib/data/notify";
import { finisherResult } from "@/lib/data/reviews";
import { cleanReview, isRude, reviewProblem, waitReason } from "@/lib/review";
import { createAdminClient } from "@/lib/supabase/admin";
import { fieldErrors } from "@/lib/validation";
import type { ActionResult } from "./account";

const FAIL: ActionResult = { ok: false, error: "Хатогӣ рух дод. Каме баъд боз кӯшиш кунед." };
/** Ҳар отзыв ба Telegram-и админ меравад: онро дар як дақиқа чанд бор фиристодан мумкин нест */
const PAUSE_MS = 20_000;

const schema = z.object({
  rating: z.number({ error: "Ситораҳоро пахш кунед" }).int().min(1, "Ситораҳоро пахш кунед").max(5, "Ситораҳоро пахш кунед"),
  body: z.string().max(5000, "Матн хеле дароз аст").transform(cleanReview).superRefine((t, ctx) => {
    const message = reviewProblem(t);
    if (message) ctx.addIssue({ code: "custom", message });
  }),
  showName: z.boolean(),
  showResult: z.boolean(),
});

/**
 * Отзывро навиштан ё иваз кардан. Танҳо барои касе, ки ба мақсад расид (сервер месанҷад).
 * Одатан дарҳол дар сайт пайдо мешавад. Агар натиҷа нобовар бошад, дашном бошад ё админ
 * отзывро пеш пинҳон карда бошад, аввал админ мехонад.
 */
export async function saveReview(input: z.input<typeof schema>): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Хатоҳоро ислоҳ кунед", fields: fieldErrors(parsed.error) };
  const { rating, body, showName, showResult } = parsed.data;
  const admin = createAdminClient();
  const [p, { data: old, error: oldError }] = await Promise.all([
    getClientProfile(user.id),
    admin.from("reviews").select("*").eq("client_id", user.id).maybeSingle(),
  ]);
  if (!p || oldError) return FAIL;
  const result = finisherResult(p);
  if (!result && !old) return { ok: false, error: "Отзывро баъди расидан ба мақсад мондан мумкин аст" };
  // мақсадро иваз кард: натиҷаи пештара мемонад
  const facts = result ? { lost_kg: result.lostKg, weeks: result.weeks } : { lost_kg: old!.lost_kg, weeks: old!.weeks };
  const sure = result ? !result.doubt : old!.status === "shown";
  const shown = sure && !isRude(body) && (!old || old.status === "shown");
  const row = {
    client_id: user.id, rating, body, show_name: showName, status: shown ? "shown" : "waiting",
    ...(showResult && sure ? facts : { lost_kg: null, weeks: null }),
  };
  const done: ActionResult = { ok: true, message: shown ? "Раҳмат! Отзыви шумо дар сайт аст." : "Раҳмат! Аввал админ отзывро мехонад, баъд он дар сайт пайдо мешавад." };
  // чизе иваз нашуд ё ин дархости такрорӣ аст (ҷавоб дар роҳ гум шуд)
  if (old && (Object.keys(row) as (keyof typeof row)[]).every((k) => String(old[k]) === String(row[k]))) {
    updateTag("reviews");
    return done;
  }
  if (old && Date.now() - Date.parse(old.updated_at) < PAUSE_MS) return { ok: false, error: "Каме сабр кунед ва баъди чанд сония боз пахш кунед" };
  const { error } = await admin.from("reviews").upsert(row);
  if (error) return FAIL;
  updateTag("reviews");
  after(() => notifyReview({ edited: !!old, name: user.full_name, rating, body, shown, why: shown ? null : waitReason(result, body) }));
  return done;
}

export async function deleteReview(): Promise<ActionResult> {
  const user = await requireUser(["client"]);
  const { error } = await createAdminClient().from("reviews").delete().eq("client_id", user.id);
  if (error) return FAIL;
  updateTag("reviews");
  return { ok: true, message: "Отзыв нест шуд" };
}

/**
 * Админ отзывро дар сайт нишон медиҳад ё пинҳон мекунад. `version` — updated_at-и матне, ки админ хонд:
 * агар мизоҷ онро дар ин миён иваз карда бошад, матни нохонда ба сайт намебарояд.
 */
export async function setReviewShown(clientId: string, version: string, shown: boolean): Promise<ActionResult> {
  await requireUser(["admin"]);
  if (!z.uuid().safeParse(clientId).success || !version) return FAIL;
  const { data, error } = await createAdminClient().from("reviews")
    .update({ status: shown ? "shown" : "hidden" }).eq("client_id", clientId).eq("updated_at", version).select("client_id");
  if (error) return FAIL;
  updateTag("reviews"); // саҳифаи админро ҳам нав мекунад: матни нав дарҳол намоён аст
  if (!data.length) return { ok: false, error: "Мизоҷ отзывро ҳозир иваз кард. Матни навро хонед ва боз пахш кунед." };
  if (shown) await notify({ user_id: clientId, kind: "review_shown", title: "Отзыви шумо дар сайт аст", body: "Раҳмат! Акнун онро ҳама мебинанд.", data: { path: "/reviews" } });
  return { ok: true, message: shown ? "Отзыв дар сайт аст" : "Отзыв аз сайт гирифта шуд" };
}
