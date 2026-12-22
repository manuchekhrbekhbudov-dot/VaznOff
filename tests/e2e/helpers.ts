/** Ёрдамчиҳои умумӣ барои санҷишҳои браузерӣ (танҳо базаи маҳаллӣ). */
import type { Page } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { mkdirSync } from "node:fs";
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

/** Қисми пӯшидаи саҳифаро (details) мекушояд */
export async function unfold(p: Page, id: string) {
  const d = p.locator(`#${id}`);
  await d.waitFor({ state: "attached", timeout: 15000 });
  if (!(await d.evaluate((e) => (e as HTMLDetailsElement).open))) await d.locator("summary").first().click();
}
