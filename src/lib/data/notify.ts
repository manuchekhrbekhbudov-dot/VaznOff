import "server-only";
import { createAdminClient } from "../supabase/admin";
import { getClientProfile } from "./client";
import { addDays } from "../training/plan";
import { todayISO } from "../health";
import type { TablesInsert } from "../database.types";

type Note = TablesInsert<"notifications"> & { body: string };

/** Хабар дар сайт; агар Telegram пайваст бошад, бот онро ҳам мефиристад */
export async function notify(...notes: Note[]) {
  const { error } = await createAdminClient().from("notifications").insert(notes);
  if (error) console.error("notify:", error.message);
}

/**
 * Баъди навиштани вазн: агар 2 ҳафта пай дар пай ҳар ҳафта зиёда аз 1 кг кам шуда бошад, норма
 * аллакай зиёд шудааст (ниг. pace.ts). Ин ҷо танҳо ба мизоҷ ва тренераш хабар дода мешавад,
 * барои ҳар зиёдкунӣ як бор.
 */
export async function notifyFastLoss(clientId: string) {
  const p = await getClientProfile(clientId);
  const { raisedOn, rate } = p?.pace ?? {};
  if (!p || !raisedOn || !p.targets.bonus || p.medical.length || raisedOn < addDays(todayISO(), -1)) return;
  const admin = createAdminClient();
  const [{ data: sent }, { data: link }, { data: prof }] = await Promise.all([
    admin.from("notifications").select("id").eq("user_id", clientId).eq("kind", "fast_loss").gte("created_at", addDays(todayISO(), -13)).limit(1),
    admin.from("trainer_clients").select("trainer_id").eq("client_id", clientId).eq("status", "active").maybeSingle(),
    admin.from("profiles").select("full_name").eq("id", clientId).single(),
  ]);
  if (sent?.length) return;
  const pace = String(rate).replace(".", ",");
  const notes: Note[] = [{
    user_id: clientId, kind: "fast_loss", title: "Норми калория зиёд шуд",
    body: `Ду ҳафта пай дар пай ≈ ${pace} кг дар ҳафта кам шуд. Барои саломатӣ нормаро ${p.targets.bonus} ккал зиёд кардем: ҳоло ${p.targets.kcal} ккал дар рӯз.`,
    data: { raised_on: raisedOn },
  }];
  if (link) {
    notes.push({
      user_id: link.trainer_id, kind: "fast_loss_client", title: "Мизоҷ хеле тез вазн кам мекунад",
      body: `${prof?.full_name ?? "Мизоҷ"}: ду ҳафта пай дар пай ≈ ${pace} кг дар ҳафта. Нормааш худкор то ${p.targets.kcal} ккал зиёд шуд. Бо ӯ гап занед.`,
      data: { client_id: clientId, raised_on: raisedOn },
    });
  }
  await notify(...notes);
}
