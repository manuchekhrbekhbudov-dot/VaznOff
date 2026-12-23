import "server-only";
import { createAdminClient } from "../supabase/admin";
import { getClientProfile, type ClientProfile } from "./client";
import { addDays } from "../training/plan";
import { dec } from "../format";
import { todayISO } from "../health";
import type { TablesInsert } from "../database.types";

type Note = TablesInsert<"notifications"> & { body: string };

/** Хабар дар сайт; онро cron ба Telegram ва ба телефон (Web Push) мефиристад, агар корбар пайваст карда бошад */
export async function notify(...notes: Note[]) {
  const { error } = await createAdminClient().from("notifications").insert(notes);
  if (error) console.error("notify:", error.message);
}

const trainerOf = async (admin: ReturnType<typeof createAdminClient>, clientId: string) => {
  const [{ data: link }, { data: prof }] = await Promise.all([
    admin.from("trainer_clients").select("trainer_id").eq("client_id", clientId).eq("status", "active").maybeSingle(),
    admin.from("profiles").select("full_name").eq("id", clientId).single(),
  ]);
  return { trainerId: link?.trainer_id ?? null, name: prof?.full_name ?? "Мизоҷ" };
};

/** Баъди навиштани вазн: ҳар хабар як бор меравад */
export async function notifyWeight(clientId: string) {
  const p = await getClientProfile(clientId);
  if (!p || p.medical.length) return;
  await Promise.all([fastLoss(clientId, p), goalReached(clientId, p)]);
}

/** Баъди нест кардани вазн: агар мақсад дигар «расида» набошад, табрик гирифта мешавад */
export async function recheckGoal(clientId: string) {
  const p = await getClientProfile(clientId);
  if (p && !p.medical.length) await goalReached(clientId, p);
}

/**
 * Агар 2 ҳафта пай дар пай ҳар ҳафта зиёда аз 1 кг кам шуда бошад, норма аллакай зиёд шудааст
 * (ниг. pace.ts). Ин ҷо танҳо ба мизоҷ ва тренераш хабар дода мешавад, барои ҳар зиёдкунӣ як бор.
 */
async function fastLoss(clientId: string, p: ClientProfile) {
  const { raisedOn, rate } = p.pace;
  if (!raisedOn || !p.targets.bonus || raisedOn < addDays(todayISO(), -1)) return;
  const admin = createAdminClient();
  const [{ data: sent }, { trainerId, name }] = await Promise.all([
    admin.from("notifications").select("id").eq("user_id", clientId).eq("kind", "fast_loss").gte("created_at", addDays(todayISO(), -13)).limit(1),
    trainerOf(admin, clientId),
  ]);
  if (sent?.length) return;
  const pace = String(rate).replace(".", ",");
  const notes: Note[] = [{
    user_id: clientId, kind: "fast_loss", title: "Норми калория зиёд шуд",
    body: `Ду ҳафта пай дар пай ≈ ${pace} кг дар ҳафта кам шуд. Барои саломатӣ нормаро ${p.targets.bonus} ккал зиёд кардем: ҳоло ${p.targets.kcal} ккал дар рӯз.`,
    data: { raised_on: raisedOn },
  }];
  if (trainerId) {
    notes.push({
      user_id: trainerId, kind: "fast_loss_client", title: "Мизоҷ хеле тез вазн кам мекунад",
      body: `${name}: ду ҳафта пай дар пай ≈ ${pace} кг дар ҳафта. Нормааш худкор то ${p.targets.kcal} ккал зиёд шуд. Бо ӯ гап занед.`,
      data: { client_id: clientId, raised_on: raisedOn },
    });
  }
  await notify(...notes);
}

/** Ба мақсад расид: ба мизоҷ табрик ва хоҳиши отзыв, ба тренераш хабар. Барои ҳар мақсад як бор. */
async function goalReached(clientId: string, p: ClientProfile) {
  const admin = createAdminClient();
  const goal = { client_id: clientId, goal_kg: p.goalKg };
  const { data: sent } = await admin.from("notifications").select("id").eq("user_id", clientId).eq("kind", "goal_reached").contains("data", goal).limit(1);
  if (!p.keep.reached) {
    // вазни хато ислоҳ шуд: табрик бармегардад, то дар рӯзи расидани воқеӣ аз нав равад
    if (sent?.length) await admin.from("notifications").delete().in("kind", ["goal_reached", "goal_reached_client"]).contains("data", goal);
    return;
  }
  if (sent?.length || !p.keep.since) return;
  const { trainerId, name } = await trainerOf(admin, clientId);
  const notes: Note[] = [{
    user_id: clientId, kind: "goal_reached", title: "Табрик! Шумо ба мақсад расидед",
    body: `Акнун вазнро аз ${dec(p.keep.lo)} то ${dec(p.keep.hi)} кг нигоҳ доред. Лутфан ба мо отзыв монед: он дар сайт пайдо мешавад.`,
    data: { ...goal, path: "/reviews" },
  }];
  if (trainerId) {
    notes.push({
      user_id: trainerId, kind: "goal_reached_client", title: "Мизоҷ ба мақсад расид",
      body: `${name}: аз ${dec(p.startKg)} то ${dec(p.keep.reached.kg)} кг. Акнун вазифааш нигоҳ доштани вазн аст.`,
      data: { ...goal, path: `/trainer/clients/${clientId}` },
    });
  }
  await notify(...notes);
}
