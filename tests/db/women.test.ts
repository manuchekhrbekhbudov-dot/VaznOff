/**
 * Барномаи занон дар худи база: ҷинс, ҳомиладорӣ, тренери зан ва гурӯҳи занона.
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
const PASSWORD = process.env.TEST_ACCOUNTS_PASSWORD ?? "VaznOff-Test-2026";
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
const created: string[] = [];

async function signIn(phone: string): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, opts);
  const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: PASSWORD });
  if (error) throw new Error(`Вуруд ${phone}: ${error.message}`);
  return c;
}

const PROFILE = {
  birth_year: 1990, height_cm: 175, start_weight: 95, goal_weight: 80, city_id: 1, train_location: "home", home_equipment: [],
  level: "beginner", training_days: [1, 2, 3, 4, 5, 6, 7], training_time: "18:00", created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
};

async function makeClient(name: string, profile: Record<string, unknown> = {}) {
  const phone = `+99298${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const { data, error } = await service.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: PASSWORD, email_confirm: true,
    user_metadata: { role: "client", full_name: name, phone, consent: true },
  });
  if (error) throw error;
  created.push(data.user.id);
  const { error: e2 } = await service.from("client_profiles").insert({ ...PROFILE, ...profile, user_id: data.user.id });
  if (e2) throw e2;
  return { id: data.user.id, phone, client: await signIn(phone) };
}

const day = (offset: number) => {
  const d = new Date(Date.now() + 5 * 3600000); // Душанбе
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};

type Person = Awaited<ReturnType<typeof makeClient>>;
const WOMAN = { sex: "female", health_pregnant: false, height_cm: 165, start_weight: 80, goal_weight: 65 };
let man: Person, woman: Person, pregnant: Person;
let trainer: SupabaseClient, trainerId: string;
let wasSex: string | null = null;
const groups: number[] = [];

async function newGroup(women_only: boolean) {
  const { data, error } = await trainer.from("trainer_groups")
    .insert({ trainer_id: trainerId, name: "Санҷиши занон", women_only }).select("id, join_code").single();
  if (error) throw error;
  groups.push(data.id);
  return data as { id: number; join_code: string };
}

beforeAll(async () => {
  man = await makeClient("Мизоҷи мард");
  woman = await makeClient("Мизоҷи зан", WOMAN);
  pregnant = await makeClient("Мизоҷи ҳомила", { ...WOMAN, health_pregnant: true });
  trainer = await signIn("+992900000002");
  trainerId = (await trainer.auth.getUser()).data.user!.id;
  wasSex = (await service.from("trainer_profiles").select("sex").eq("user_id", trainerId).single()).data!.sex;
});

afterAll(async () => {
  for (const id of groups) await service.from("trainer_groups").delete().eq("id", id);
  await service.from("trainer_profiles").update({ sex: wasSex }).eq("user_id", trainerId);
  for (const id of created) {
    await service.from("notifications").delete().contains("data", { client_id: id });
    await service.auth.admin.deleteUser(id);
  }
});

describe("ҷинс ва ҳомиладорӣ", () => {
  it("мизоҷи бе ҷинс мард аст, мисли пештара", async () => {
    const { data } = await man.client.from("client_profiles").select("sex, health_pregnant").eq("user_id", man.id).single();
    expect(data).toEqual({ sex: "male", health_pregnant: null });
  });

  it("зан бе ҷавоб ба саволи ҳомиладорӣ сабт намешавад, мард ҳомила шуда наметавонад", async () => {
    const set = async (p: Person, v: Record<string, unknown>) => (await p.client.from("client_profiles").update(v).eq("user_id", p.id)).error?.code;
    expect(await set(man, { sex: "female" })).toBe("23514");
    expect(await set(man, { health_pregnant: true })).toBe("23514");
    expect(await set(woman, { health_pregnant: null })).toBe("23514");
  });

  it("тренировкаи зани ҳомила қабул намешавад, аз зани солим мешавад", async () => {
    const add = (p: Person) => p.client.from("workouts").insert({ client_id: p.id, workout_date: day(0), plan: { kind: "workout" } });
    expect((await add(pregnant)).error?.code).toBe("42501");
    expect((await add(woman)).error).toBeNull();
  });
});

describe("тренери зан ва гурӯҳи занона", () => {
  it("рӯйхати тренерҳо ҷинсро медиҳад, вале телефонро не, ва бе вуруд баста аст", async () => {
    expect((await trainer.from("trainer_profiles").update({ sex: "female" }).eq("user_id", trainerId)).error).toBeNull();
    const { data } = await woman.client.rpc("list_trainers", {});
    const t = (data as Record<string, unknown>[]).find((x) => x.id === trainerId)!;
    expect(t.sex).toBe("female");
    expect(Object.keys(t).sort()).toEqual(["bio", "city", "experience_years", "full_name", "gym", "id", "sex"]);
    expect((await createClient(URL, ANON, opts).rpc("list_trainers", {})).error).not.toBeNull();
  });

  it("ба гурӯҳи занона мард даромада наметавонад, зан метавонад", async () => {
    const g = await newGroup(true);
    expect((await man.client.rpc("join_group", { p_code: g.join_code })).error?.message).toBe("Ин гурӯҳ танҳо барои занон аст");
    // ҳама чиз бекор мешавад: пайванд бо тренер ҳам сохта намешавад
    expect((await man.client.from("trainer_clients").select("id").eq("client_id", man.id)).data).toEqual([]);
    expect((await woman.client.rpc("join_group", { p_code: g.join_code })).error).toBeNull();
  });

  it("гурӯҳе, ки дар он мард ҳаст, занона намешавад", async () => {
    const g = await newGroup(false);
    expect((await man.client.rpc("join_group", { p_code: g.join_code })).error).toBeNull();
    expect((await trainer.from("trainer_groups").update({ women_only: true }).eq("id", g.id)).error?.message).toBe("Дар ин гурӯҳ мард ҳаст");
  });
});
