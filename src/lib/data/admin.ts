import "server-only";
import { createAdminClient } from "../supabase/admin";

export type AdminDay = { day: string; signups: number; workouts: number };
export type Overview = {
  clients: number; trainers: number; blocked: number; telegram: number; groups: number;
  active_today: number; done_today: number; new_week: number; gyms_pending: number; days: AdminDay[];
};

/** Омори саҳифаи аввали админ. null — функсия ҳоло дар база нест (чанд дақиқаи аввали deploy). */
export async function getOverview(days = 30): Promise<Overview | null> {
  const { data } = await createAdminClient().rpc("admin_overview", { p_days: days });
  return (data as Overview | null) ?? null;
}

/** Охирин рӯзи фаъолияти мизоҷон: id → санаи ISO */
export async function lastActivity(ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await createAdminClient().rpc("admin_last_activity", { p_ids: ids });
  return new Map((data ?? []).map((r) => [r.client_id, r.day]));
}
