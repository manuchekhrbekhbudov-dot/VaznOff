/** Ёрдамчиҳои умумӣ барои санҷишҳои браузерӣ (танҳо базаи маҳаллӣ). */
import type { Page } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { mkdirSync } from "node:fs";
import { phoneToLoginEmail } from "../../src/lib/phone";
import { requireEnv, isLocalUrl } from "../../scripts/env";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
if (!isLocalUrl(url)) throw new Error("Ин санҷиш танҳо барои базаи маҳаллӣ аст");
export const admin = createClient(url, requireEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
export const TEST_PW = process.env.TEST_ACCOUNTS_PASSWORD ?? "VaznOff-Test-2026";
export const SHOTS = process.env.E2E_SHOTS ?? "docs/screenshots";
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
export function check(cond: unknown, label: string) {
  console.log(`${cond ? "✓" : "✗"} ${label}`);
  if (!cond) failures++;
}
export const failed = () => failures;
export const shot = (p: Page, name: string) => p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

export async function login(p: Page, phone9: string, password = TEST_PW) {
  await p.goto(`${BASE}/login`);
  await p.locator("#phone").fill(phone9);
  await p.locator("#password").fill(password);
  await p.getByRole("button", { name: "Ворид шудан" }).click();
}
export async function logout(p: Page) {
  await p.goto(`${BASE}/profile`);
  await p.getByRole("button", { name: "Баромадан" }).click();
  await p.waitForURL(`${BASE}/`);
}
export async function userIdByPhone(phone: string) {
  const { data } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  return data?.id as string | undefined;
}
/** Санаи имрӯз дар Душанбе ва рӯзи ҳафта (1 = душанбе) */
export function todayDushanbe() {
  const d = new Date(Date.now() + 5 * 3600000);
  const iso = d.toISOString().slice(0, 10);
  const dow = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  return { iso, dow };
}

/** loading.tsx аввал skeleton нишон медиҳад — то пайдо шудани мундариҷа интизор мешавем */
export const settled = (p: Page) =>
  p.waitForFunction(() => !document.querySelector("main .skeleton"), undefined, { timeout: 15000 }).catch(() => {});

/**
 * Амал тамом шуд ва саҳифа аз нав навишта шуд: ягон тугма дигар чарх намезанад. Робот метавонист маҳз дар
 * лаҳзаи навшавӣ (50 мс) пахш кунад ва пахшаш гум мешуд; одам то ист кардани чарх интизор мешавад.
 */
export const idle = (p: Page) =>
  p.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), undefined, { timeout: 15000 }).catch(() => {});

/** Қисми пӯшидаи саҳифаро (details) мекушояд */
export async function unfold(p: Page, id: string) {
  const d = p.locator(`#${id}`);
  await d.waitFor({ state: "attached", timeout: 15000 });
  if (!(await d.evaluate((e) => (e as HTMLDetailsElement).open))) await d.locator("summary").first().click();
}

/** Сана бо вақти Душанбе: day(-7) — ҳафт рӯз пеш */
export const day = (offset: number) => new Date(Date.now() + 5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);

/** Мизоҷе, ки `days` рӯз пеш сабти ном шуд */
export async function makeClient(name: string, days: number, startKg: number, logs: [offset: number, kg: number][]) {
  const phone9 = `98${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const phone = `+992${phone9}`;
  const { data, error } = await admin.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: TEST_PW, email_confirm: true, user_metadata: { role: "client", full_name: name, phone, consent: true },
  });
  if (error) throw error;
  const id = data.user.id;
  const { error: e2 } = await admin.from("client_profiles").insert({
    user_id: id, birth_year: 1990, height_cm: 175, start_weight: startKg, goal_weight: 80, city_id: 1, train_location: "home", home_equipment: [],
    level: "beginner", training_days: [1, 3, 5], training_time: "18:00", weigh_day: todayDushanbe().dow,
    created_at: `${day(-days)}T06:00:00Z`, health_kidney: false, health_surgery: false,
  });
  if (e2) throw e2;
  if (logs.length) {
    const { error: e3 } = await admin.from("weight_logs").insert(logs.map(([o, weight]) => ({ client_id: id, log_date: day(o), weight, by_trainer: false })));
    if (e3) throw e3;
  }
  return { id, phone9, name };
}

/** Имзои аҳд: як пахш ва саволи «Шумо ҷиддӣ ҳастед?» */
export async function signPledge(p: Page) {
  await p.getByRole("button", { name: "Имзо мекунам" }).click();
  await p.getByRole("button", { name: "Ҳа, ҷиддӣ ҳастам" }).click();
}
