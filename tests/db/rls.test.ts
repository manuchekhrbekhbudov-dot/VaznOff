/**
 * Санҷиши ҳуқуқҳои дастрасӣ дар сатҳи база (RLS) бо аккаунтҳои санҷишӣ.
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

async function signIn(phone: string, password = PASSWORD): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, opts);
  const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password });
  if (error) throw new Error(`Вуруд ${phone}: ${error.message}`);
  return c;
}

function randomPhone() {
  return `+99298${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
}

let client: SupabaseClient, trainer: SupabaseClient, adminC: SupabaseClient, other: SupabaseClient;
let clientId: string, trainerId: string, otherId: string;
const otherPhone = randomPhone();
const extraUsers: string[] = [];

beforeAll(async () => {
  client = await signIn("+992900000001");
  trainer = await signIn("+992900000002");
  adminC = await signIn("+992900000003");
  clientId = (await client.auth.getUser()).data.user!.id;
  trainerId = (await trainer.auth.getUser()).data.user!.id;

  // мизоҷи дуюм, ки бо тренер пайваст нест
  const { data, error } = await createClient(URL, ANON, opts).auth.signUp({
    email: phoneToLoginEmail(otherPhone),
    password: PASSWORD,
    options: { data: { role: "client", full_name: "Мизоҷи Дигар", phone: otherPhone, consent: true } },
  });
  if (error) throw error;
  otherId = data.user!.id;
  extraUsers.push(otherId);
  other = await signIn(otherPhone);
});

afterAll(async () => {
  for (const id of extraUsers) await service.auth.admin.deleteUser(id);
});

describe("сабти ном", () => {
  it("админро тавассути сабти ном сохтан мумкин нест", async () => {
    const phone = randomPhone();
    const { error } = await createClient(URL, ANON, opts).auth.signUp({
      email: phoneToLoginEmail(phone),
      password: PASSWORD,
      options: { data: { role: "admin", full_name: "Ҳакер", phone, consent: true } },
    });
    expect(error).not.toBeNull();
  });

  it("як рақами телефон — як аккаунт", async () => {
    const { error } = await createClient(URL, ANON, opts).auth.signUp({
      email: phoneToLoginEmail("+992900000001"),
      password: PASSWORD,
      options: { data: { role: "client", full_name: "Нусха", phone: "+992900000001", consent: true } },
    });
    expect(error).not.toBeNull();
  });

  it("бе розигӣ сабти ном намешавад", async () => {
    const phone = randomPhone();
    const { error } = await createClient(URL, ANON, opts).auth.signUp({
      email: phoneToLoginEmail(phone),
      password: PASSWORD,
      options: { data: { role: "client", full_name: "Бе розигӣ", phone, consent: false } },
    });
    expect(error).not.toBeNull();
  });

  it("логин бояд ба рақами телефон мувофиқ бошад", async () => {
    const { error } = await createClient(URL, ANON, opts).auth.signUp({
      email: phoneToLoginEmail(randomPhone()),
      password: PASSWORD,
      options: { data: { role: "client", full_name: "Фиреб", phone: randomPhone(), consent: true } },
    });
    expect(error).not.toBeNull();
  });
});

describe("меҳмони бе вуруд ва функсияҳои база", () => {
  const guest = createClient(URL, ANON, opts);
  const closed: [string, Record<string, unknown>][] = [
    ["list_trainers", {}], ["find_trainer_by_code", { p_code: "AAAAAA" }], ["pending_requests_for_me", {}],
    ["find_group_by_code", { p_code: "AAAAAA" }], ["join_group", { p_code: "AAAAAA", p_show_in_rating: false }],
    ["set_rating_visibility", { p_show: true }], ["group_leaderboard", { p_group: 1 }], ["recompute_recipe", { p_recipe: 1 }],
    ["admin_overview", { p_days: 7 }], ["admin_last_activity", { p_ids: [] }], ["merge_gym", { p_from: 1, p_into: 2 }],
    ["mark_missed_workouts", { p_day: "2026-12-01" }], ["cron_secret_ok", { p_secret: "x" }], ["cron_tick", {}],
  ];

  it.each(closed)("%s: иҷозат нест", async (fn, args) => {
    const { data, error } = await guest.rpc(fn, args);
    expect(data).toBeNull();
    expect(error?.code).toBe("42501"); // permission denied for function
  });

  it("корбари воридшуда рӯйхати тренерҳоро мебинад, вале рақами таомро аз нав ҳисоб карда наметавонад", async () => {
    const list = await client.rpc("list_trainers", {});
    expect(list.error).toBeNull();
    expect((list.data as { id: string }[]).some((t) => t.id === trainerId)).toBe(true);
    expect(JSON.stringify(list.data)).not.toContain("+992"); // телефон дар рӯйхат нест
    expect((await client.rpc("recompute_recipe", { p_recipe: 1 })).error?.code).toBe("42501");
  });
});

describe("профилҳо", () => {
  it("корбари берун (anon) ҳеҷ профилро намебинад", async () => {
    const { data } = await createClient(URL, ANON, opts).from("profiles").select("id");
    expect(data ?? []).toHaveLength(0);
  });

  it("мизоҷ танҳо худаш ва тренерашро мебинад", async () => {
    const { data } = await client.from("profiles").select("id");
    const ids = (data ?? []).map((r) => r.id).sort();
    expect(ids).toEqual([clientId, trainerId].sort());
  });

  it("мизоҷи дигар профили мизоҷи санҷиширо намебинад", async () => {
    const { data } = await other.from("profiles").select("id, phone").eq("id", clientId);
    expect(data).toHaveLength(0);
  });

  it("тренер телефони мизоҷи худро мебинад, аммо мизоҷи бегонаро не", async () => {
    const own = await trainer.from("profiles").select("phone").eq("id", clientId).single();
    expect(own.data?.phone).toBe("+992900000001");
    const foreign = await trainer.from("profiles").select("phone").eq("id", otherId);
    expect(foreign.data).toHaveLength(0);
  });

  it("админ ҳамаро мебинад", async () => {
    const { data } = await adminC.from("profiles").select("id").in("id", [clientId, trainerId, otherId]);
    expect(data).toHaveLength(3);
  });

  it("мизоҷ нақши худро ба admin иваз карда наметавонад", async () => {
    const { error } = await client.from("profiles").update({ role: "admin" }).eq("id", clientId);
    expect(error).not.toBeNull();
  });

  it("корбар тавассути метадата худро админ карда наметавонад", async () => {
    await other.auth.updateUser({ data: { role: "admin", vaznoff_role: "admin" } });
    const { data } = await service.from("profiles").select("role").eq("id", otherId).single();
    expect(data?.role).toBe("client");
  });

  it("мизоҷ номашро иваз карда метавонад", async () => {
    const { error } = await client.from("profiles").update({ full_name: "Мизоҷи Санҷишӣ" }).eq("id", clientId);
    expect(error).toBeNull();
  });
});

describe("тренерҳо", () => {
  it("тренери тасдиқнашуда дар рӯйхат нест, баъди тасдиқ ҳаст", async () => {
    const phone = randomPhone();
    const { data } = await createClient(URL, ANON, opts).auth.signUp({
      email: phoneToLoginEmail(phone),
      password: PASSWORD,
      options: { data: { role: "trainer", full_name: "Тренери Нав", phone, consent: true } },
    });
    const newId = data.user!.id;
    extraUsers.push(newId);

    let list = await client.rpc("list_trainers");
    expect((list.data ?? []).map((t: { id: string }) => t.id)).not.toContain(newId);

    // тренер худашро тасдиқ карда наметавонад
    const self = await signIn(phone);
    const selfApprove = await self.from("trainer_profiles").update({ approved: true }).eq("user_id", newId);
    expect(selfApprove.error).not.toBeNull();

    // мизоҷ ба тренери тасдиқнашуда дархост фиристода наметавонад
    const req = await other.from("trainer_clients").insert({ trainer_id: newId, client_id: otherId });
    expect(req.error).not.toBeNull();

    const approve = await adminC.from("trainer_profiles").update({ approved: true }).eq("user_id", newId);
    expect(approve.error).toBeNull();
    list = await client.rpc("list_trainers");
    expect((list.data ?? []).map((t: { id: string }) => t.id)).toContain(newId);
  });

  it("рӯйхати тренерҳо телефон надорад", async () => {
    const { data } = await client.rpc("list_trainers");
    expect(data?.length).toBeGreaterThan(0);
    expect(Object.keys(data![0])).not.toContain("phone");
  });

  it("мизоҷ дархост мефиристад, тренер тасдиқ мекунад, мизоҷ бекор мекунад", async () => {
    const req = await other.from("trainer_clients")
      .insert({ trainer_id: trainerId, client_id: otherId }).select("id").single();
    expect(req.error).toBeNull();

    // тренер то тасдиқ телефони мизоҷро намебинад, танҳо номро
    const before = await trainer.from("profiles").select("phone").eq("id", otherId);
    expect(before.data).toHaveLength(0);
    const pending = await trainer.rpc("pending_requests_for_me");
    expect((pending.data ?? []).map((r: { client_id: string }) => r.client_id)).toContain(otherId);

    // мизоҷ худаш «active» карда наметавонад
    const cheat = await other.from("trainer_clients").update({ status: "active" }).eq("id", req.data!.id);
    expect(cheat.error).not.toBeNull();

    const ok = await trainer.from("trainer_clients").update({ status: "active" }).eq("id", req.data!.id);
    expect(ok.error).toBeNull();
    const after = await trainer.from("profiles").select("phone").eq("id", otherId).single();
    expect(after.data?.phone).toBe(otherPhone);

    const end = await other.from("trainer_clients").update({ status: "ended" }).eq("id", req.data!.id);
    expect(end.error).toBeNull();
    const gone = await trainer.from("profiles").select("phone").eq("id", otherId);
    expect(gone.data).toHaveLength(0);
  });
});

describe("профили мизоҷ", () => {
  it("мизоҷ мақсади ҳафтаинаи тренерро иваз карда наметавонад, тренер метавонад", async () => {
    const bad = await client.from("client_profiles").update({ weekly_goal_pct: 1.5 }).eq("user_id", clientId);
    expect(bad.error).not.toBeNull();
    const good = await trainer.from("client_profiles").update({ weekly_goal_pct: 0.8 }).eq("user_id", clientId);
    expect(good.error).toBeNull();
    const reset = await trainer.from("client_profiles").update({ weekly_goal_pct: null }).eq("user_id", clientId);
    expect(reset.error).toBeNull();
  });

  it("тренер вазни мақсади мизоҷро иваз карда наметавонад", async () => {
    const { error } = await trainer.from("client_profiles").update({ goal_weight: 60 }).eq("user_id", clientId);
    expect(error).not.toBeNull();
  });

  it("мақсади ҳафтаина аз 1,5% зиёд қабул намешавад", async () => {
    const { error } = await trainer.from("client_profiles").update({ weekly_goal_pct: 2 }).eq("user_id", clientId);
    expect(error).not.toBeNull();
  });
});

describe("вазн", () => {
  it("агар ҳар ду нависанд, вазни тренер асосӣ аст", async () => {
    const day = "2026-01-05";
    const a = await client.from("weight_logs").upsert(
      { client_id: clientId, log_date: day, weight: 97.4, entered_by: clientId, by_trainer: false },
      { onConflict: "client_id,log_date,by_trainer" },
    );
    expect(a.error).toBeNull();
    const b = await trainer.from("weight_logs").upsert(
      { client_id: clientId, log_date: day, weight: 97.0, entered_by: trainerId, by_trainer: true },
      { onConflict: "client_id,log_date,by_trainer" },
    );
    expect(b.error).toBeNull();
    const { data } = await client.from("effective_weights").select("weight, by_trainer")
      .eq("client_id", clientId).eq("log_date", day).single();
    expect(Number(data?.weight)).toBe(97);
    expect(data?.by_trainer).toBe(true);
    await service.from("weight_logs").delete().eq("client_id", clientId).eq("log_date", day);
  });

  it("мизоҷи бегона вазни мизоҷро навишта наметавонад", async () => {
    const { error } = await other.from("weight_logs").insert(
      { client_id: clientId, log_date: "2026-01-06", weight: 50, entered_by: otherId },
    );
    expect(error).not.toBeNull();
  });

  it("вазни 0 кг қабул намешавад", async () => {
    const { error } = await client.from("weight_logs").insert(
      { client_id: clientId, log_date: "2026-01-07", weight: 0, entered_by: clientId },
    );
    expect(error).not.toBeNull();
  });
});

describe("аксҳои «пеш ва баъд» — танҳо мизоҷ", () => {
  const path = () => `${clientId}/test-front.jpg`;
  // хурдтарин JPEG-и дуруст (1×1)
  const jpeg = Buffer.from(
    "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAP/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAP/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AKAA/9k=",
    "base64",
  );

  beforeAll(async () => {
    const up = await client.storage.from("progress-photos").upload(path(), jpeg, {
      contentType: "image/jpeg", upsert: true,
    });
    expect(up.error).toBeNull();
    const row = await client.from("progress_photos").insert({ client_id: clientId, taken_on: "2026-01-01", front_path: path() });
    expect(row.error).toBeNull();
  });

  afterAll(async () => {
    await client.from("progress_photos").delete().eq("client_id", clientId);
    await client.storage.from("progress-photos").remove([path()]);
  });

  it("мизоҷ акси худро мебинад", async () => {
    const rows = await client.from("progress_photos").select("id");
    expect(rows.data?.length).toBeGreaterThan(0);
    const file = await client.storage.from("progress-photos").download(path());
    expect(file.error).toBeNull();
  });

  it("тренер аксро намебинад", async () => {
    const rows = await trainer.from("progress_photos").select("id").eq("client_id", clientId);
    expect(rows.data).toHaveLength(0);
    const file = await trainer.storage.from("progress-photos").download(path());
    expect(file.error).not.toBeNull();
  });

  it("админ аксро намебинад", async () => {
    const rows = await adminC.from("progress_photos").select("id").eq("client_id", clientId);
    expect(rows.data).toHaveLength(0);
    const file = await adminC.storage.from("progress-photos").download(path());
    expect(file.error).not.toBeNull();
  });

  it("мизоҷ ба папкаи каси дигар акс бор карда наметавонад", async () => {
    const up = await other.storage.from("progress-photos").upload(`${clientId}/hack.jpg`, jpeg, {
      contentType: "image/jpeg",
    });
    expect(up.error).not.toBeNull();
  });
});

describe("китобхона", () => {
  it("корбар машқҳо ва хӯрокҳоро мебинад", async () => {
    const ex = await client.from("exercises").select("id", { count: "exact", head: true });
    expect(ex.count).toBeGreaterThanOrEqual(40);
    const fd = await client.from("foods").select("id", { count: "exact", head: true });
    expect(fd.count).toBeGreaterThanOrEqual(60);
  });

  it("ҳар машқ ақаллан як ивазкунанда дорад", async () => {
    const { data: ex } = await client.from("exercises").select("id");
    const { data: subs } = await client.from("exercise_substitutes").select("exercise_id");
    const withSub = new Set((subs ?? []).map((s) => s.exercise_id));
    expect((ex ?? []).filter((e) => !withSub.has(e.id))).toHaveLength(0);
  });

  it("видео ва аксҳои машқҳо холӣ мебошанд (админ пур мекунад)", async () => {
    const { data } = await client.from("exercises").select("video_url, image_url");
    expect((data ?? []).every((e) => e.video_url === null && e.image_url === null)).toBe(true);
  });

  it("мизоҷ ва тренер хӯрок илова карда наметавонанд", async () => {
    for (const c of [client, trainer]) {
      const { error } = await c.from("foods").insert({ slug: `x${Date.now()}`, name_tj: "X", category: "other" });
      expect(error).not.toBeNull();
    }
  });

  it("калорияи рецепт худкор аз компонентҳо ҳисоб мешавад", async () => {
    const qurutob = async () =>
      (await adminC.from("foods").select("kcal_100").eq("slug", "qurutob_normal").single()).data?.kcal_100;
    expect(await qurutob()).toBeNull(); // қурут рақам надорад

    // админ рақамҳои қурутро муваққатан ворид мекунад → қурутоб ҳисоб мешавад
    const upd = await adminC.from("foods")
      .update({ kcal_100: 300, protein_100: 25, fat_100: 15, carb_100: 15 }).eq("slug", "qurut");
    expect(upd.error).toBeNull();
    expect(Number(await qurutob())).toBeGreaterThan(0);

    // рақамҳои рецептро бо даст иваз кардан мумкин нест
    await adminC.from("foods").update({ kcal_100: 1 }).eq("slug", "qurutob_normal");
    expect(Number(await qurutob())).toBeGreaterThan(1);

    // баргардонидан
    await adminC.from("foods")
      .update({ kcal_100: null, protein_100: null, fat_100: null, carb_100: null }).eq("slug", "qurut");
    expect(await qurutob()).toBeNull();
  });

  it("ивази рецепт (грамми равған) калорияро аз нав ҳисоб мекунад", async () => {
    const kcal = async () =>
      Number((await adminC.from("foods").select("kcal_100").eq("slug", "osh_light").single()).data?.kcal_100);
    const { data: ids } = await adminC.from("foods").select("id, slug").in("slug", ["osh_light", "vegetable_oil"]);
    const osh = ids!.find((r) => r.slug === "osh_light")!.id;
    const oil = ids!.find((r) => r.slug === "vegetable_oil")!.id;
    const before = await kcal();
    await adminC.from("food_recipe_items").update({ grams: 100 }).eq("recipe_id", osh).eq("ingredient_id", oil);
    const after = await kcal();
    expect(after).toBeGreaterThan(before);
    await adminC.from("food_recipe_items").update({ grams: 50 }).eq("recipe_id", osh).eq("ingredient_id", oil);
    expect(await kcal()).toBe(before);
  });
});

describe("сабти хӯрок ва шарҳи тренер", () => {
  it("тренер шарҳ менависад, вале калорияро иваз карда наметавонад", async () => {
    const ins = await client.from("food_logs")
      .insert({ client_id: clientId, eaten_on: "2026-01-05", meal: "lunch", custom_name: "Ош", kcal: 600 })
      .select("id").single();
    expect(ins.error).toBeNull();
    const id = ins.data!.id;

    const comment = await trainer.from("food_logs").update({ trainer_comment: "Нон зиёд аст" }).eq("id", id);
    expect(comment.error).toBeNull();
    const cheat = await trainer.from("food_logs").update({ kcal: 100 }).eq("id", id);
    expect(cheat.error).not.toBeNull();
    const selfComment = await client.from("food_logs").update({ trainer_comment: "Офарин" }).eq("id", id);
    expect(selfComment.error).not.toBeNull();

    const seenByOther = await other.from("food_logs").select("id").eq("id", id);
    expect(seenByOther.data).toHaveLength(0);
    await client.from("food_logs").delete().eq("id", id);
  });
});

describe("ҷадвалҳои танҳо-сервер", () => {
  it("корбар рамзҳои Telegram ва барқарории паролро намебинад", async () => {
    for (const t of ["telegram_link_codes", "password_reset_codes"]) {
      const { data } = await client.from(t).select("*");
      expect(data ?? []).toHaveLength(0);
      const ins = await client.from(t).insert({ user_id: clientId, code: "123456", code_hash: "x" });
      expect(ins.error).not.toBeNull();
    }
  });
});
