/**
 * Қоидаҳое, ки ҳеҷ кас давр зада наметавонад: онҳо дар худи база ҳастанд
 * (мақсади хатарнок, «Аввал ба духтур», хӯроку машқи бе манбаъ, функсияҳои админ).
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
let a: Person, sick: Person;
let trainer: SupabaseClient, admin: SupabaseClient, trainerId: string;

beforeAll(async () => {
  a = await makeClient("Мизоҷи солим");
  sick = await makeClient("Мизоҷи бо фишор", { health_bp: true });
  trainer = await signIn("+992900000002");
  admin = await signIn("+992900000003");
  trainerId = (await trainer.auth.getUser()).data.user!.id;
});

afterAll(async () => {
  for (const id of created) {
    await service.from("notifications").delete().contains("data", { client_id: id });
    await service.auth.admin.deleteUser(id);
  }
});

describe("мақсад: BMI аз 18,5 поён қабул намешавад", () => {
  it("ҳангоми навиштан ва иваз кардан", async () => {
    // 175 см: ҳадди поён 56,7 кг
    expect((await a.client.from("client_profiles").update({ goal_weight: 55 }).eq("user_id", a.id)).error?.code).toBe("23514");
    expect((await service.from("client_profiles").update({ goal_weight: 55 }).eq("user_id", a.id)).error?.code).toBe("23514");
    // ислоҳи қад ҳам мақсадро хатарнок карда метавонад: 80 кг бо 210 см = BMI 18,1
    expect((await a.client.from("client_profiles").update({ height_cm: 210 }).eq("user_id", a.id)).error?.code).toBe("23514");
    expect((await a.client.from("client_profiles").update({ goal_weight: 78 }).eq("user_id", a.id)).error).toBeNull();
  });
});

describe("«Аввал ба духтур»", () => {
  it("тренировка сабт намешавад, ҳатто бо API-и мустақим", async () => {
    const { error } = await sick.client.from("workouts").insert({ client_id: sick.id, workout_date: day(0), plan: { kind: "workout" } });
    expect(error?.code).toBe("42501");
    expect((await a.client.from("workouts").insert({ client_id: a.id, workout_date: day(0), plan: { kind: "workout" } })).error).toBeNull();
  });

  it("саволи нави беҷавоб (null) бемор ҳисоб намешавад; мизоҷ ҷавоб дода метавонад", async () => {
    const { data } = await a.client.from("client_profiles").select("health_kidney, health_surgery").eq("user_id", a.id).single();
    expect(data).toEqual({ health_kidney: null, health_surgery: null });
    expect((await a.client.from("client_profiles").update({ health_kidney: false, health_surgery: true }).eq("user_id", a.id)).error).toBeNull();
    expect((await a.client.from("workouts").insert({ client_id: a.id, workout_date: day(1) })).error?.code).toBe("42501");
    expect((await a.client.from("client_profiles").update({ health_surgery: false }).eq("user_id", a.id)).error).toBeNull();
  });

  it("ба ӯ «гузаронида шуд» ва ёдраскунӣ намеояд", async () => {
    expect((await service.rpc("mark_missed_workouts", { p_day: day(-1) })).error).toBeNull();
    // 17:40-и Душанбе: ёдраскунии соати 18:00
    expect((await service.rpc("queue_workout_reminders", { p_now: `${day(0)}T12:40:00Z` })).error).toBeNull();
    const rows = async (id: string) => (await service.from("workouts").select("status").eq("client_id", id).eq("workout_date", day(-1))).data;
    const notes = async (id: string) => (await service.from("notifications").select("kind").eq("user_id", id).eq("kind", "workout_reminder")).data;
    expect(await rows(sick.id)).toHaveLength(0);
    expect(await rows(a.id)).toEqual([{ status: "missed" }]);
    expect(await notes(sick.id)).toHaveLength(0);
    expect(await notes(a.id)).toHaveLength(1);
  });

  it("тренировкаи бо «Ҳолам бад шуд» қатъшуда «гузаронида» намешавад", async () => {
    await service.from("workouts").insert([
      { client_id: a.id, workout_date: day(-3), plan: { kind: "rest", stopped: true } },
      { client_id: a.id, workout_date: day(-4), plan: { kind: "workout" } },
    ]);
    for (const d of [-4, -3]) await service.rpc("mark_missed_workouts", { p_day: day(d) });
    const { data } = await service.from("workouts").select("status").eq("client_id", a.id).in("workout_date", [day(-4), day(-3)]).order("workout_date");
    expect(data).toEqual([{ status: "missed" }, { status: "planned" }]);
  });
});

describe("рақами бе манбаъ ба мизоҷ нишон дода намешавад", () => {
  it("хӯрок ва машқ: танҳо админ мебинад", async () => {
    const slug = `t_${Date.now()}`;
    const food = await admin.from("foods").insert({ slug, name_tj: "Санҷиш", category: "other", kcal_100: 100, portion_g: 100 }).select("id, verified").single();
    expect(food.error).toBeNull();
    expect(food.data!.verified).toBe(false);
    expect((await a.client.from("foods").select("id").eq("slug", slug)).data).toHaveLength(0);
    expect((await admin.from("foods").select("id").eq("slug", slug)).data).toHaveLength(1);
    await admin.from("foods").update({ verified: true }).eq("id", food.data!.id);
    expect((await a.client.from("foods").select("id").eq("slug", slug)).data).toHaveLength(1);
    await service.from("foods").delete().eq("id", food.data!.id);

    const { data: ex } = await service.from("exercises").select("id").eq("slug", "squat_bw").single();
    await service.from("exercises").update({ verified: false }).eq("id", ex!.id);
    const hidden = await a.client.from("exercises").select("id").eq("slug", "squat_bw");
    await service.from("exercises").update({ verified: true }).eq("id", ex!.id);
    expect(hidden.data).toHaveLength(0);
    expect((await a.client.from("exercises").select("id").eq("slug", "squat_bw")).data).toHaveLength(1);
  });

  it("таом танҳо вақте намоён аст, ки ҳамаи компонентҳояш манбаъ доранд", async () => {
    const read = async () => (await service.from("foods").select("slug, verified, kcal_100").in("slug", ["qurutob_normal", "qurut"]).order("slug")).data!;
    const before = await read();
    expect(before.every((f) => !f.verified)).toBe(true);
    await service.from("foods").update({ kcal_100: 300, protein_100: 50, fat_100: 10, carb_100: 5, verified: true }).eq("slug", "qurut");
    const after = await read();
    expect(after.every((f) => f.verified && Number(f.kcal_100) > 0)).toBe(true);
    await service.from("foods").update({ kcal_100: null, protein_100: null, fat_100: null, carb_100: null, verified: false }).eq("slug", "qurut");
    expect(await read()).toEqual(before);
  });
});

describe("хӯроки ивазшуда (menu_picks)", () => {
  it("танҳо сервер менависад; соҳиб ва тренераш мехонанд", async () => {
    const { data: food } = await service.from("foods").select("id").eq("on_menu", true).limit(1).single();
    const row = { client_id: a.id, menu_date: day(0), meal: "lunch", food_id: food!.id };
    expect((await a.client.from("menu_picks").insert(row)).error).not.toBeNull();
    expect((await service.from("menu_picks").insert(row)).error).toBeNull();
    expect((await a.client.from("menu_picks").select("meal")).data).toHaveLength(1);
    expect((await sick.client.from("menu_picks").select("meal").eq("client_id", a.id)).data).toHaveLength(0);
    expect((await trainer.from("menu_picks").select("meal").eq("client_id", a.id)).data).toHaveLength(0);
    await service.from("trainer_clients").insert({ trainer_id: trainerId, client_id: a.id, status: "active" });
    expect((await trainer.from("menu_picks").select("meal").eq("client_id", a.id)).data).toHaveLength(1);
    // мизоҷ сатрро иваз ё нест карда наметавонад
    await a.client.from("menu_picks").update({ grams: 3000 }).eq("client_id", a.id);
    await a.client.from("menu_picks").delete().eq("client_id", a.id);
    expect((await service.from("menu_picks").select("grams").eq("client_id", a.id)).data).toEqual([{ grams: null }]);
  });
});

describe("функсияҳои админ", () => {
  it("на мизоҷ, на тренер ва на меҳмон онҳоро даъват карда метавонад", async () => {
    for (const c of [a.client, trainer, createClient(URL, ANON, opts)]) {
      expect((await c.rpc("admin_overview", { p_days: 7 })).error).not.toBeNull();
      expect((await c.rpc("admin_last_activity", { p_ids: [a.id] })).error).not.toBeNull();
      expect((await c.rpc("merge_gym", { p_from: 1, p_into: 2 })).error).not.toBeNull();
    }
  });

  it("омор ва охирин фаъолият", async () => {
    expect((await a.client.from("weight_logs").insert({ client_id: a.id, log_date: day(0), weight: 94, entered_by: a.id })).error).toBeNull();
    const { data: o } = await service.rpc("admin_overview", { p_days: 7 });
    expect(o.days).toHaveLength(7);
    expect(o.days[6].day).toBe(day(0));
    expect(o.days[6].signups).toBeGreaterThanOrEqual(2);
    expect(o.active_today).toBeGreaterThanOrEqual(1);
    const { data: last } = await service.rpc("admin_last_activity", { p_ids: [a.id, sick.id] });
    expect(last).toEqual([{ client_id: a.id, day: day(0) }]);
  });

  it("ду зали якхела якҷоя мешаванд, зали шаҳри дигар не", async () => {
    const tag = Date.now();
    const { data: gyms, error } = await service.from("gyms").insert([
      { city_id: 1, name: `Титан ${tag}`, approved: false }, { city_id: 1, name: `Зали Титан ${tag}`, approved: false },
      { city_id: 2, name: `Титан ${tag}`, approved: true },
    ]).select("id").order("id");
    expect(error).toBeNull();
    const [good, dup, other] = gyms!.map((g) => g.id);
    expect((await service.from("client_profiles").update({ train_location: "gym", gym_id: dup }).eq("user_id", a.id)).error).toBeNull();
    expect((await service.rpc("merge_gym", { p_from: dup, p_into: other })).error?.code).toBe("22023");
    expect((await service.rpc("merge_gym", { p_from: dup, p_into: dup })).error?.code).toBe("22023");
    expect((await service.rpc("merge_gym", { p_from: dup, p_into: good })).error).toBeNull();
    expect((await service.from("client_profiles").select("gym_id").eq("user_id", a.id).single()).data!.gym_id).toBe(good);
    expect((await service.from("gyms").select("approved, merged_into_id").eq("id", good).single()).data).toEqual({ approved: true, merged_into_id: null });
    expect((await service.rpc("merge_gym", { p_from: dup, p_into: good })).error?.code).toBe("22023"); // аллакай якҷоя шудааст
    await service.from("client_profiles").update({ gym_id: null }).eq("user_id", a.id);
    await service.from("gyms").delete().in("id", [dup]);
    await service.from("gyms").delete().in("id", [good, other]);
  });

  it("аккаунти баста: воридшавӣ рад мешавад, баъди кушодан мумкин", async () => {
    await service.auth.admin.updateUserById(sick.id, { ban_duration: "876000h" });
    const bad = await createClient(URL, ANON, opts).auth.signInWithPassword({ email: phoneToLoginEmail(sick.phone), password: PASSWORD });
    expect(bad.error?.code).toBe("user_banned");
    await service.auth.admin.updateUserById(sick.id, { ban_duration: "none" });
    await expect(signIn(sick.phone)).resolves.toBeTruthy();
  });
});
