import "server-only";
import { createClient } from "../supabase/server";
import { DONE_OR_STOPPED } from "../training/progress";
import { addDays } from "../training/plan";

/*
 * Рӯйхатҳои тренер, ҳар кадом дар як дархост. Вазн ва машқи ОХИРИНИ ҳар мизоҷ алоҳида гирифта мешавад:
 * пештар ҳамаи вазнҳои ҳамаи мизоҷон мехондем, база дар як ҷавоб то 1000 сатр медиҳад, ва онҳое, ки кам
 * менависанд, бурида мешуданд (вазни кӯҳна ба ҷои охирин). Ислоҳи тренер аввал меояд, мисли effective_weights.
 */

/** Мизоҷони фаъоли тренер бо машқҳои ҳафтае, ки аз ин душанбе сар мешавад */
export async function trainerClients(trainerId: string, monday: string) {
  const { data } = await (await createClient()).from("trainer_clients")
    .select("client:profiles!trainer_clients_client_id_fkey(id, full_name, cp:client_profiles(*), weights:weight_logs!weight_logs_client_id_fkey(weight, log_date), workouts(workout_date, status))")
    .eq("trainer_id", trainerId).eq("status", "active")
    .order("log_date", { referencedTable: "client.weights", ascending: false })
    .order("by_trainer", { referencedTable: "client.weights", ascending: false })
    .limit(1, { referencedTable: "client.weights" })
    .or(DONE_OR_STOPPED, { referencedTable: "client.workouts" })
    .gte("client.workouts.workout_date", monday).lte("client.workouts.workout_date", addDays(monday, 6))
    .throwOnError();
  return data.map((r) => r.client).sort((a, b) => a.full_name.localeCompare(b.full_name, "tg"));
}

/** Аъзои гурӯҳ: вазни охирин, машқҳои ин ҳафта ва рӯзи машқи охирин */
export async function groupMembers(groupId: number, monday: string, today: string) {
  const { data } = await (await createClient()).from("group_members")
    .select("client_id, client:profiles!group_members_client_id_fkey(full_name, cp:client_profiles(*), weights:weight_logs!weight_logs_client_id_fkey(weight, log_date), week:workouts(workout_date), last:workouts(workout_date))")
    .eq("group_id", groupId).order("joined_at")
    .order("log_date", { referencedTable: "client.weights", ascending: false })
    .order("by_trainer", { referencedTable: "client.weights", ascending: false })
    .limit(1, { referencedTable: "client.weights" })
    .eq("client.week.status", "done").gte("client.week.workout_date", monday).lte("client.week.workout_date", today)
    .eq("client.last.status", "done")
    .order("workout_date", { referencedTable: "client.last", ascending: false })
    .limit(1, { referencedTable: "client.last" })
    .throwOnError();
  return data;
}
