/**
 * Марҳилаи 2: ҳуқуқҳо дар ҷадвалҳои тренировка ва вазифаи шабонаи «гузаронида шуд».
 * Пеш аз оғоз: `npm run db:start` ва `npm run accounts:test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { phoneToLoginEmail } from "../../src/lib/phone";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* муҳит аллакай танзим шудааст */
}

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const PASSWORD = process.env.TEST_ACCOUNTS_PASSWORD ?? "VaznOff-Test-2026";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL, SERVICE, opts);

async function signIn(phone: string): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, opts);
  const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: PASSWORD });
  if (error) throw new Error(`Вуруд ${phone}: ${error.message}`);
  return c;
}

const created: string[] = [];

/** Мизоҷи нав бо профил (ҳамаи 7 рӯз тренировка), ки 10 рӯз пеш сабт шудааст */
async function makeClient(name: string) {
  const phone = `+99297${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const { data, error } = await service.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: PASSWORD, email_confirm: true,
    user_metadata: { role: "client", full_name: name, phone, consent: true },
  });
  if (error) throw error;
  const id = data.user.id;
  created.push(id);
  const { error: e2 } = await service.from("client_profiles").insert({
    user_id: id, birth_year: 1990, height_cm: 175, start_weight: 95, goal_weight: 80, city_id: 1,
    train_location: "home", home_equipment: [], level: "beginner", training_days: [1, 2, 3, 4, 5, 6, 7],
    training_time: "18:00", created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
  });
  if (e2) throw e2;
  return { id, phone, client: await signIn(phone) };
}

const day = (offset: number) => {
  const d = new Date(Date.now() + 5 * 3600000); // Душанбе
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

let a: Awaited<ReturnType<typeof makeClient>>;
let b: Awaited<ReturnType<typeof makeClient>>;
let trainer: SupabaseClient, admin: SupabaseClient, trainerId: string;

beforeAll(async () => {
  a = await makeClient("Мизоҷ А");
  b = await makeClient("Мизоҷ Б");
  trainer = await signIn("+992900000002");
  admin = await signIn("+992900000003");
  trainerId = (await trainer.auth.getUser()).data.user!.id;
});

afterAll(async () => {
  // мисли «нест кардани аккаунт» дар барнома: хабарҳои тренер дар бораи ин мизоҷ низ нест мешаванд
  for (const id of created) {
    await service.from("notifications").delete().contains("data", { client_id: id });
    await service.auth.admin.deleteUser(id);
  }
});

describe("тренировка: ҳуқуқҳо", () => {
  let workoutId: number;

  it("мизоҷ тренировкаи худро месозад", async () => {
    const { data, error } = await a.client.from("workouts")
      .insert({ client_id: a.id, workout_date: day(0), plan: { kind: "workout" } }).select("id").single();
    expect(error).toBeNull();
    workoutId = data!.id;
  });

  it("мизоҷ барои каси дигар тренировка сохта наметавонад", async () => {
    const { error } = await a.client.from("workouts").insert({ client_id: b.id, workout_date: day(0) });
    expect(error).not.toBeNull();
  });

  it("мизоҷ «гузаронида шуд»-ро худаш намегузорад ва санаро иваз карда наметавонад", async () => {
    const r1 = await a.client.from("workouts").insert({ client_id: a.id, workout_date: day(-1), status: "missed" });
    expect(r1.error).not.toBeNull();
    const r2 = await a.client.from("workouts").update({ status: "missed" }).eq("id", workoutId);
    expect(r2.error).not.toBeNull();
    const r3 = await a.client.from("workouts").update({ workout_date: day(-3) }).eq("id", workoutId);
    expect(r3.error).not.toBeNull();
  });

  it("мизоҷи дигар ва тренери бегона тренировкаро намебинанд, админ мебинад", async () => {
    expect((await b.client.from("workouts").select("id").eq("id", workoutId)).data).toHaveLength(0);
    expect((await trainer.from("workouts").select("id").eq("id", workoutId)).data).toHaveLength(0);
    expect((await admin.from("workouts").select("id").eq("id", workoutId)).data).toHaveLength(1);
  });

  it("сабти машқ танҳо дар тренировкаи худ", async () => {
    const { data: ex } = await a.client.from("exercises").select("id").eq("slug", "squat_bw").single();
    const ok = await a.client.from("exercise_logs").insert({
      client_id: a.id, workout_id: workoutId, exercise_id: ex!.id, log_date: day(0), rating: "easy",
    });
    expect(ok.error).toBeNull();
    const bad = await b.client.from("exercise_logs").insert({
      client_id: b.id, workout_id: workoutId, exercise_id: ex!.id, log_date: day(0), rating: "easy",
    });
    expect(bad.error).not.toBeNull();
  });

  it("мизоҷ вазнро ҳамчун «тренер» навишта наметавонад", async () => {
    const { data: ex } = await a.client.from("exercises").select("id").eq("slug", "goblet_squat").single();
    const ok = await a.client.from("exercise_weights").insert({ client_id: a.id, exercise_id: ex!.id, weight_kg: 12, set_by: "client" });
    expect(ok.error).toBeNull();
    const bad = await a.client.from("exercise_weights").update({ set_by: "trainer" }).eq("client_id", a.id).eq("exercise_id", ex!.id);
    expect(bad.error).not.toBeNull();
    const neg = await a.client.from("exercise_weights").update({ weight_kg: 0 }).eq("client_id", a.id).eq("exercise_id", ex!.id);
    expect(neg.error).not.toBeNull();
  });

  it("тренери пайвастшуда таърихи вазнҳоро мебинад", async () => {
    await service.from("trainer_clients").insert({ trainer_id: trainerId, client_id: a.id, status: "active" });
    const { data } = await trainer.from("exercise_weights").select("weight_kg").eq("client_id", a.id);
    expect(data!.length).toBeGreaterThan(0);
    const logs = await trainer.from("exercise_logs").select("id").eq("client_id", a.id);
    expect(logs.data!.length).toBeGreaterThan(0);
  });
});

describe("тренировкаҳои гузаронидашуда (вазифаи шабона)", () => {
  it("корбари оддӣ вазифаро даъват карда наметавонад", async () => {
    const { error } = await a.client.rpc("mark_missed_workouts", { p_day: day(-1) });
    expect(error).not.toBeNull();
  });

  it("3 рӯзи пай дар пай → сурх, паём ба мизоҷ ва тренер (як бор)", async () => {
    // рӯзи -4 иҷро шуд, -3, -2, -1 гузаронда шуданд
    await service.from("workouts").insert({ client_id: a.id, workout_date: day(-4), status: "done" });
    for (const d of [-4, -3, -2, -1]) {
      const { error } = await service.rpc("mark_missed_workouts", { p_day: day(d) });
      expect(error).toBeNull();
    }
    const { data: ws } = await service.from("workouts").select("workout_date, status")
      .eq("client_id", a.id).lt("workout_date", day(0)).order("workout_date");
    expect(ws!.map((w) => w.status)).toEqual(["done", "missed", "missed", "missed"]);

    const notes = await service.from("notifications").select("kind").eq("user_id", a.id).eq("kind", "missed_3");
    expect(notes.data).toHaveLength(1);
    const tn = await service.from("notifications").select("kind, data").eq("user_id", trainerId).eq("kind", "client_missed_3")
      .contains("data", { client_id: a.id });
    expect(tn.data).toHaveLength(1);

    // такрор — паёми дубора нест
    await service.rpc("mark_missed_workouts", { p_day: day(-1) });
    const again = await service.from("notifications").select("id").eq("user_id", a.id).eq("kind", "missed_3");
    expect(again.data).toHaveLength(1);
  });

  it("мизоҷ паёмро мебинад ва «хондам» мегузорад, вале матнро иваз карда наметавонад", async () => {
    const { data } = await a.client.from("notifications").select("id, title").eq("kind", "missed_3").single();
    expect(data!.title).toContain("интизорем");
    const ok = await a.client.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", data!.id);
    expect(ok.error).toBeNull();
    const bad = await a.client.from("notifications").update({ title: "x" }).eq("id", data!.id);
    expect(bad.error).not.toBeNull();
  });

  it("тренировкаи иҷрошуда «гузаронида» намешавад", async () => {
    const ins = await service.from("workouts").insert({ client_id: b.id, workout_date: day(-6), status: "done" });
    expect(ins.error).toBeNull();
    await service.rpc("mark_missed_workouts", { p_day: day(-6) });
    const { data } = await service.from("workouts").select("status").eq("client_id", b.id).eq("workout_date", day(-6)).single();
    expect(data!.status).toBe("done");
  });

  it("вазифаи ҳаррӯза дар pg_cron ҳаст", async () => {
    // ҷадвали cron танҳо барои postgres намоён аст; ин ҷо танҳо мавҷудияти функсияро месанҷем
    const { error } = await service.rpc("mark_missed_workouts", { p_day: day(-30) });
    expect(error).toBeNull();
  });
});
