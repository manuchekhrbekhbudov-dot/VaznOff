/**
 * Паёмҳои нигоҳдорӣ (queue_nudges) ва телефонҳо (push_subscriptions): ҳар паём як бор, дар вақташ ва танҳо ба касе, ки лозим аст.
 * Ҳамааш дар як транзаксия ва баъд ROLLBACK: дар база чизе намемонад.
 */
import { createClient } from "@supabase/supabase-js";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it, afterEach } from "vitest";
import { phoneToLoginEmail } from "../../src/lib/phone";
import { DICT } from "../../src/i18n/dom/dict";
import { makeTranslator } from "../../src/i18n/dom/engine";
import { noEmoji } from "../../src/lib/format";

try { process.loadEnvFile(".env.local"); } catch { /* муҳит аллакай танзим шудааст */ }
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
const db = new Client({ connectionString: process.env.TEST_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });

let id = "";
// 2027-03-07 якшанбе аст; 2027-03-03 чоршанбе
const at = (day: string, time: string) => `${day}T${time}:00+05:00`;
/** Паёмҳои ҳамин мизоҷ баъди кор дар вақти додашуда. created_at аз now()-и транзаксия аст: онро ба вақти санҷиш мегузаронем. */
const run = async (day: string, time: string) => {
  await db.query("select public.queue_nudges($1)", [at(day, time)]);
  await db.query("update public.notifications set created_at = $2 where user_id = $1 and created_at = now()", [id, at(day, time)]);
  return (await db.query("select kind, title, body, data from public.notifications where user_id = $1 and kind <> 'missed_3' order by id", [id])).rows as { kind: string; title: string; body: string; data: Record<string, unknown> }[];
};
const weight = (day: string, kg: number, byTrainer = false) =>
  db.query("insert into public.weight_logs (client_id, log_date, weight, by_trainer) values ($1, $2, $3, $4)", [id, day, kg, byTrainer]);
const profile = (sql: string) => db.query(`update public.client_profiles set ${sql} where user_id = $1`, [id]);

beforeAll(async () => {
  await db.connect();
  const phone = `+99297${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const { data, error } = await service.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: "VaznOff-Test-2026", email_confirm: true,
    user_metadata: { role: "client", full_name: "Мизоҷи паёмҳо", phone, consent: true },
  });
  if (error) throw error;
  id = data.user.id;
  const { rows } = await db.query("select user_id from public.client_profiles limit 1");
  // Профил аз рӯи профили мавҷуда нусха мешавад, то ҳамаи майдонҳои лозимӣ пур бошанд
  const cols = (await db.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'client_profiles' and is_generated = 'NEVER' and column_name <> 'user_id'")).rows.map((r) => `"${r.column_name}"`).join(", ");
  await db.query(`insert into public.client_profiles (user_id, ${cols}) select $1, ${cols} from public.client_profiles where user_id = $2 on conflict (user_id) do nothing`, [id, rows[0].user_id]);
});
afterAll(async () => { await db.end(); if (id) await service.auth.admin.deleteUser(id); });
beforeEach(async () => {
  await db.query("begin");
  await profile("created_at = '2027-02-01T08:00:00+05:00', weigh_day = 3, start_weight = 98, goal_weight = 82, health_heart = false, health_bp = false, health_diabetes = false, health_kidney = false, health_surgery = false");
});
afterEach(async () => { await db.query("rollback"); });

describe("рӯзи вазнкашӣ", () => {
  it("саҳари ҳамон рӯз як бор меояд, дар дигар соат ва рӯз не", async () => {
    await weight("2027-03-01", 95);
    expect(await run("2027-03-02", "08:00")).toEqual([]);
    expect(await run("2027-03-03", "06:55")).toEqual([]);
    expect((await run("2027-03-03", "07:00")).map((n) => n.kind)).toEqual(["weigh_reminder"]);
    expect(await run("2027-03-03", "07:05")).toHaveLength(1);
    expect(await run("2027-03-03", "10:00")).toHaveLength(1);
  });
  it("агар вазн аллакай навишта шуда бошад ё мизоҷ ду ҳафта наомада бошад, намеояд", async () => {
    await weight("2027-02-16", 95);
    expect(await run("2027-03-03", "08:00")).toEqual([]);
    await weight("2027-03-03", 94);
    expect(await run("2027-03-03", "08:00")).toEqual([]);
  });
});

describe("чанд рӯз хабар нест", () => {
  it("баъди 3 рӯз ва боз як бор баъди 10 рӯз, баъд бас", async () => {
    await profile("weigh_day = 6");
    await weight("2027-02-10", 95);
    for (let d = 11; d <= 28; d++) await run(`2027-02-${d}`, "12:00");
    const rows = await run("2027-02-28", "12:05");
    expect(rows.map((r) => [r.kind, r.data.date, r.data.step])).toEqual([["comeback", "2027-02-13", 1], ["comeback", "2027-02-20", 2]]);
  });
  it("вазни навиштаи тренер фаъолияти мизоҷ нест; хӯрок ҳаст", async () => {
    await weight("2027-03-01", 95);
    await weight("2027-03-04", 94, true);
    await db.query("savepoint a");
    expect((await run("2027-03-04", "13:00")).map((n) => n.kind)).toEqual(["comeback"]);
    await db.query("rollback to a");
    await db.query("insert into public.food_logs (client_id, eaten_on, meal, custom_name, kcal) values ($1, '2027-03-03', 'lunch', 'Шӯрбо', 300)", [id]);
    expect(await run("2027-03-04", "13:00")).toEqual([]);
  });
  it("баъди «се тренировка гузаронда шуд» паёми дуюм ҳамон рӯз намеояд", async () => {
    await weight("2027-03-01", 95);
    await db.query("insert into public.notifications (user_id, kind, title, created_at) values ($1, 'missed_3', 'x', $2)", [id, at("2027-03-04", "00:05")]);
    expect(await run("2027-03-04", "13:00")).toEqual([]);
  });
  it("ба мизоҷи «аввал ба духтур» дар бораи тренировка чизе намегӯяд; ба аккаунти басташуда ҳеҷ чиз", async () => {
    await weight("2027-03-01", 95);
    await profile("health_heart = true");
    await db.query("savepoint a");
    expect((await run("2027-03-04", "13:00"))[0].body).not.toMatch(/тренировка/);
    await db.query("rollback to a");
    await db.query("update public.profiles set status = 'blocked' where id = $1", [id]);
    expect(await run("2027-03-04", "13:00")).toEqual([]);
  });
});

describe("ҷамъбасти ҳафта", () => {
  const sunday = async () => (await run("2027-03-07", "19:00")).filter((n) => n.kind === "weekly_summary").map((n) => n.body);
  const done = (day: string) => db.query("insert into public.workouts (client_id, workout_date, status) values ($1, $2, 'done')", [id, day]);

  it("тренировка ва фарқи вазн, як бор", async () => {
    await weight("2027-02-24", 95.6);
    await weight("2027-03-03", 95);
    for (const d of ["2027-03-01", "2027-03-03", "2027-03-05"]) await done(d);
    await done("2027-02-26");
    expect(await sunday()).toEqual(["Ин ҳафта 3 тренировка иҷро шуд. Вазн 0,6 кг кам шуд."]);
    expect(await sunday()).toHaveLength(1);
    expect(await run("2027-03-07", "18:55")).toHaveLength(1);
  });
  it("тез кам шуд, зиёд шуд, истод, навишта нашуд: ҳар кадом матни худро дорад", async () => {
    await weight("2027-02-24", 95);
    const cases: [number | null, string][] = [
      [93.5, "Вазн 1,5 кг кам шуд. Ин зиёд аст: аз норм кам нахӯред."], [95.4, "Вазн 0,4 кг зиёд шуд: об ва намак ҳам таъсир мекунанд."],
      [95, "Вазн дар ҷояш истод."], [null, "Вазнро ҳам нависед, то фарқро бинед."],
    ];
    const ru = makeTranslator("ru"), en = makeTranslator("en");
    for (const [kg, text] of cases) {
      await db.query("savepoint a");
      if (kg === null) await done("2027-03-05"); else await weight("2027-03-05", kg);
      const [body] = await sunday();
      expect(body).toBe(`${kg === null ? "Ин ҳафта 1 тренировка иҷро шуд." : "Ин ҳафта тренировка набуд."} ${text}`);
      for (const tr of [ru, en]) expect(tr(body), body).not.toMatch(/ҳафта|Вазн|null/);
      await db.query("rollback to a");
    }
    expect(ru("Ин ҳафта 3 тренировка иҷро шуд. Вазн 0,6 кг кам шуд.")).toBe("Тренировок за неделю: 3. Вес: минус 0,6 кг.");
  });
  it("бе ягон қайд дар ин ҳафта намеояд; «аввал ба духтур» танҳо вазнро мебинад", async () => {
    await weight("2027-02-24", 95);
    expect(await sunday()).toEqual([]);
    await weight("2027-03-03", 94.5);
    await profile("health_bp = true");
    expect(await sunday()).toEqual(["Вазн 0,5 кг кам шуд."]);
  });
  it("дар «Имрӯз» танҳо ҷамъбасти охирин нахондашуда мемонад", async () => {
    await db.query("insert into public.notifications (user_id, kind, title, data) values ($1, 'weekly_summary', 'x', '{\"date\":\"2027-02-28\"}')", [id]);
    await weight("2027-03-03", 94.5);
    await run("2027-03-07", "19:00");
    const { rows } = await db.query("select data->>'date' as d from public.notifications where user_id = $1 and kind = 'weekly_summary' and read_at is null", [id]);
    expect(rows).toEqual([{ d: "2027-03-07" }]);
  });
});

it("ҳар паёми база дар луғат ҳаст", async () => {
  const have = new Set(DICT.map((r) => r[0]));
  await weight("2027-03-01", 95);
  const rows = [...await run("2027-03-03", "08:00"), ...await run("2027-03-05", "13:00")];
  expect(new Set(rows.map((r) => r.kind)).size).toBe(2);
  for (const r of rows) { expect(have.has(noEmoji(r.title)), r.title).toBe(true); expect(have.has(r.body), r.body).toBe(true); }
});

describe("телефонҳо ва калиди Web Push", () => {
  it("ба меҳмон, мизоҷ, тренер ва админ пӯшида аст", async () => {
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const guest = createClient(URL_, anon, opts);
    const users = await Promise.all(["+992900000001", "+992900000002", "+992900000003"].map(async (phone) => {
      const c = createClient(URL_, anon, opts);
      const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: process.env.TEST_ACCOUNTS_PASSWORD ?? "VaznOff-Test-2026" });
      if (error) throw error;
      return c;
    }));
    for (const c of [guest, ...users]) {
      expect((await c.from("push_subscriptions").select("*")).error?.code).toBe("42501");
      for (const [fn, args] of [["push_keys", {}], ["queue_nudges", { p_now: new Date().toISOString() }], ["client_last_active", { p_client: id, p_day: "2027-03-01" }]] as const) {
        expect((await c.rpc(fn, args)).error?.code, fn).toBe("42501");
      }
    }
  });
  it("калид як бор сохта мешавад ва дигар иваз намешавад", async () => {
    await db.query("delete from vault.secrets where name = 'vaznoff_push_keys'");
    const get = async (p?: string, q?: string) => (await db.query("select public.push_keys($1, $2) as k", [p ?? null, q ?? null])).rows[0].k;
    expect(await get()).toBeNull();
    const first = { public: "P".repeat(87), private: "s".repeat(43) };
    expect(await get(first.public, first.private)).toEqual(first);
    expect(await get("Q".repeat(87), "t".repeat(43))).toEqual(first);
  });
});
