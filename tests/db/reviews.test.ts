/**
 * Отзывҳо: дар худи база маҳдуд аст, ки кӣ мебинад ва кӣ менависад.
 * Навиштан танҳо аз сервер (service_role): мизоҷ аз API-и мустақим отзыви дурӯғ гузошта наметавонад.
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
const guest = createClient(URL, ANON, opts);

async function signIn(phone: string): Promise<SupabaseClient> {
  const c = createClient(URL, ANON, opts);
  const { error } = await c.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password: PASSWORD });
  if (error) throw new Error(`Вуруд ${phone}: ${error.message}`);
  return c;
}
async function makeClient(name: string) {
  const phone = `+99297${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const { data, error } = await service.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: PASSWORD, email_confirm: true,
    user_metadata: { role: "client", full_name: name, phone, consent: true },
  });
  if (error) throw error;
  return { id: data.user.id, client: await signIn(phone) };
}

let a: Awaited<ReturnType<typeof makeClient>>, b: typeof a;
let trainer: SupabaseClient, admin: SupabaseClient;
const review = (over: Record<string, unknown> = {}) => ({ client_id: a.id, rating: 5, body: "Бисёр ёрӣ дод, раҳмат!", status: "shown", ...over });

beforeAll(async () => {
  [a, b, trainer, admin] = await Promise.all([makeClient("Мизоҷи отзывдор"), makeClient("Мизоҷи дигар"), signIn("+992900000002"), signIn("+992900000003")]);
  const { error } = await service.from("reviews").insert(review());
  if (error) throw error;
});
afterAll(async () => {
  for (const x of [a, b]) if (x) await service.auth.admin.deleteUser(x.id);
});

describe("отзывҳо", () => {
  it("меҳмон ҷадвалро намехонад: ӯ отзывҳоро танҳо дар саҳифаи сайт мебинад", async () => {
    expect((await guest.from("reviews").select("*")).error?.code).toBe("42501");
    expect((await guest.from("reviews").insert(review({ client_id: b.id }))).error?.code).toBe("42501");
  });

  it("мизоҷ танҳо отзыви худро мебинад, тренер ҳеҷ чиз, админ ҳамаро", async () => {
    expect((await a.client.from("reviews").select("client_id")).data).toEqual([{ client_id: a.id }]);
    expect((await b.client.from("reviews").select("client_id")).data).toEqual([]);
    expect((await trainer.from("reviews").select("client_id")).data).toEqual([]);
    expect((await admin.from("reviews").select("client_id").eq("client_id", a.id)).data).toHaveLength(1);
  });

  it("аз API-и мустақим касе навишта, иваз ё нест карда наметавонад", async () => {
    expect((await b.client.from("reviews").insert(review({ client_id: b.id }))).error?.code).toBe("42501");
    for (const c of [a.client, trainer, admin]) {
      expect((await c.from("reviews").update({ body: "Матни дигар навишта шуд" }).eq("client_id", a.id)).error?.code).toBe("42501");
      expect((await c.from("reviews").delete().eq("client_id", a.id)).error?.code).toBe("42501");
    }
    expect((await service.from("reviews").select("body").eq("client_id", a.id).single()).data?.body).toBe("Бисёр ёрӣ дод, раҳмат!");
  });

  it("база баҳо, дарозӣ ва натиҷаи нодурустро қабул намекунад", async () => {
    for (const bad of [{ rating: 0 }, { rating: 6 }, { body: "кӯтоҳ" }, { body: "а".repeat(501) }, { status: "ok" }, { lost_kg: 12 }, { weeks: 3 }, { lost_kg: -1, weeks: 2 }]) {
      expect((await service.from("reviews").upsert(review(bad))).error?.code, JSON.stringify(bad)).toBe("23514");
    }
    expect((await service.from("reviews").upsert(review({ lost_kg: 12.5, weeks: 13 }))).error).toBeNull();
  });

  it("бо аккаунт отзыв ҳам нест мешавад", async () => {
    await service.from("reviews").insert(review({ client_id: b.id }));
    await service.auth.admin.deleteUser(b.id);
    expect((await service.from("reviews").select("client_id").eq("client_id", b.id)).data).toEqual([]);
  });
});
