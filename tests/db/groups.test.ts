/**
 * Гурӯҳҳои тренер: ҳуқуқҳо дар сатҳи база (RLS) ва рейтинг бо розигӣ.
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

function randomPhone() {
  return `+99297${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
}

const extraUsers: string[] = [];
async function newUser(role: "client" | "trainer", name: string) {
  const phone = randomPhone();
  const { data, error } = await createClient(URL, ANON, opts).auth.signUp({
    email: phoneToLoginEmail(phone),
    password: PASSWORD,
    options: { data: { role, full_name: name, phone, consent: true } },
  });
  if (error) throw error;
  extraUsers.push(data.user!.id);
  if (role === "trainer") {
    await service.from("trainer_profiles").update({ approved: true, approved_at: new Date().toISOString() })
      .eq("user_id", data.user!.id);
  }
  return { id: data.user!.id, phone, c: await signIn(phone) };
}

let trainer: SupabaseClient, trainerId: string;
let a: Awaited<ReturnType<typeof newUser>>, b: Awaited<ReturnType<typeof newUser>>;
let stranger: Awaited<ReturnType<typeof newUser>>, rival: Awaited<ReturnType<typeof newUser>>;
let groupId: number, code: string;

beforeAll(async () => {
  trainer = await signIn("+992900000002");
  trainerId = (await trainer.auth.getUser()).data.user!.id;
  a = await newUser("client", "Аъзои Якум");
  b = await newUser("client", "Аъзои Дуюм");
  stranger = await newUser("client", "Мизоҷи Бегона");
  rival = await newUser("trainer", "Тренери Дигар");
});

afterAll(async () => {
  if (groupId) await service.from("trainer_groups").delete().eq("id", groupId);
  for (const id of extraUsers) await service.auth.admin.deleteUser(id);
});

describe("гурӯҳҳои тренер", () => {
  it("мизоҷ гурӯҳ кушода наметавонад, тренер метавонад", async () => {
    const bad = await a.c.from("trainer_groups").insert({ trainer_id: a.id, name: "Гурӯҳи ман" });
    expect(bad.error).not.toBeNull();

    const ok = await trainer.from("trainer_groups")
      .insert({ trainer_id: trainerId, name: "Гурӯҳи санҷишӣ", join_code: "AAAAAA" })
      .select("id, join_code").single();
    expect(ok.error).toBeNull();
    groupId = ok.data!.id;
    code = ok.data!.join_code;
    // рамзро база месозад, на корбар
    expect(code).not.toBe("AAAAAA");
    expect(code).toMatch(/^[0-9A-F]{6}$/);
  });

  it("тренер рамз ё соҳиби гурӯҳро иваз карда наметавонад", async () => {
    const r1 = await trainer.from("trainer_groups").update({ join_code: "BBBBBB" }).eq("id", groupId);
    expect(r1.error).not.toBeNull();
    const r2 = await trainer.from("trainer_groups").update({ trainer_id: rival.id }).eq("id", groupId);
    expect(r2.error).not.toBeNull();
    const r3 = await trainer.from("trainer_groups").update({ name: "Гурӯҳи нав" }).eq("id", groupId);
    expect(r3.error).toBeNull();
  });

  it("тренери дигар гурӯҳи бегонаро намебинад ва иваз карда наметавонад", async () => {
    const seen = await rival.c.from("trainer_groups").select("id").eq("id", groupId);
    expect(seen.data).toHaveLength(0);
    const upd = await rival.c.from("trainer_groups").update({ name: "Дуздӣ" }).eq("id", groupId).select("id");
    expect(upd.data ?? []).toHaveLength(0);
  });

  it("мизоҷ худашро бевосита ба гурӯҳ илова карда наметавонад", async () => {
    const r = await a.c.from("group_members").insert({ group_id: groupId, client_id: a.id });
    expect(r.error).not.toBeNull();
  });

  it("рамзи нодуруст — хатои фаҳмо", async () => {
    const r = await a.c.rpc("join_group", { p_code: "ZZZZZZ" });
    expect(r.error?.message).toContain("ёфт нашуд");
  });

  it("мизоҷ бо рамз ҳамроҳ мешавад ва тренер ӯро мебинад", async () => {
    const found = await a.c.rpc("find_group_by_code", { p_code: code.toLowerCase() });
    expect(found.data?.[0]?.trainer_name).toBeTruthy();
    expect(Object.keys(found.data![0])).not.toContain("phone");

    expect((await a.c.rpc("join_group", { p_code: code, p_show_in_rating: true })).error).toBeNull();
    expect((await b.c.rpc("join_group", { p_code: ` ${code} ` })).error).toBeNull();

    // пайвасти фаъол бо тренер: тренер тренировкаҳо ва телефонро мебинад
    const prof = await trainer.from("profiles").select("phone").eq("id", a.id).single();
    expect(prof.data?.phone).toBe(a.phone);
    const members = await trainer.from("group_members").select("client_id").eq("group_id", groupId);
    expect(members.data?.map((m) => m.client_id).sort()).toEqual([a.id, b.id].sort());
  });

  it("мизоҷ ду бор ҳамроҳ шуда наметавонад", async () => {
    const r = await a.c.rpc("join_group", { p_code: code });
    expect(r.error?.message).toContain("аллакай");
  });

  it("мизоҷ танҳо сатри худро мебинад, на аъзои дигар", async () => {
    const own = await b.c.from("group_members").select("client_id").eq("group_id", groupId);
    expect(own.data?.map((m) => m.client_id)).toEqual([b.id]);
    // телефони аъзои дигарро намебинад
    const prof = await b.c.from("profiles").select("phone").eq("id", a.id);
    expect(prof.data).toHaveLength(0);
  });

  it("рейтинг: номи аъзо танҳо бо розигӣ", async () => {
    const forB = await b.c.rpc("group_leaderboard", { p_group: groupId });
    expect(forB.error).toBeNull();
    const ids = (forB.data ?? []).map((r: { client_id: string }) => r.client_id);
    expect(ids).toContain(a.id);   // розӣ шудааст
    expect(ids).toContain(b.id);   // худаш
    expect(Object.keys(forB.data![0])).not.toContain("weight");

    expect((await a.c.rpc("set_rating_visibility", { p_show: false })).error).toBeNull();
    const again = await b.c.rpc("group_leaderboard", { p_group: groupId });
    expect((again.data ?? []).map((r: { client_id: string }) => r.client_id)).not.toContain(a.id);

    // тренери гурӯҳ ҳамаро мебинад
    const forTrainer = await trainer.rpc("group_leaderboard", { p_group: groupId });
    expect(forTrainer.data).toHaveLength(2);
  });

  it("бегона рейтинги гурӯҳро дида наметавонад", async () => {
    const r = await stranger.c.rpc("group_leaderboard", { p_group: groupId });
    expect(r.error).not.toBeNull();
    const r2 = await rival.c.rpc("group_leaderboard", { p_group: groupId });
    expect(r2.error).not.toBeNull();
  });

  it("мизоҷе, ки тренери дигар дорад, ҳамроҳ шуда наметавонад", async () => {
    await service.from("trainer_clients").insert({
      trainer_id: rival.id, client_id: stranger.id, status: "active", responded_at: new Date().toISOString(),
    });
    const r = await stranger.c.rpc("join_group", { p_code: code });
    expect(r.error?.message).toContain("тренери дигар");
  });

  it("тренер наметавонад ба гурӯҳ ҳамроҳ шавад", async () => {
    const r = await rival.c.rpc("join_group", { p_code: code });
    expect(r.error).not.toBeNull();
  });

  it("агар мизоҷ аз тренер ҷудо шавад, аз гурӯҳ ҳам мебарояд", async () => {
    const link = await b.c.from("trainer_clients").select("id").eq("client_id", b.id).eq("status", "active").single();
    expect((await b.c.from("trainer_clients").update({ status: "ended" }).eq("id", link.data!.id)).error).toBeNull();
    const m = await trainer.from("group_members").select("client_id").eq("group_id", groupId);
    expect(m.data?.map((x) => x.client_id)).toEqual([a.id]);
  });

  it("мизоҷ аз гурӯҳ мебарояд; тренер аъзоро хориҷ мекунад", async () => {
    const leave = await a.c.from("group_members").delete().eq("client_id", a.id).select("client_id");
    expect(leave.data).toHaveLength(1);
    // аз нав ҳамроҳ ва тренер хориҷ мекунад
    expect((await a.c.rpc("join_group", { p_code: code })).error).toBeNull();
    const kick = await trainer.from("group_members").delete().eq("group_id", groupId).eq("client_id", a.id).select("client_id");
    expect(kick.data).toHaveLength(1);
  });

  it("ба гурӯҳи бойгонӣ ҳамроҳ шудан мумкин нест", async () => {
    await trainer.from("trainer_groups").update({ archived_at: new Date().toISOString() }).eq("id", groupId);
    const r = await a.c.rpc("join_group", { p_code: code });
    expect(r.error?.message).toContain("ёфт нашуд");
  });
});
