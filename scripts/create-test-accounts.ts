/**
 * Се аккаунти санҷишӣ месозад: мизоҷ, тренер (тасдиқшуда) ва админ.
 * Мизоҷ ба тренер пайваст мешавад.
 *
 *   npm run accounts:test
 *
 * Талаб: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * Дар базаи воқеӣ (на localhost) TEST_ACCOUNTS_PASSWORD ҳатман лозим аст.
 */
import { createClient } from "@supabase/supabase-js";
import { phoneToLoginEmail } from "../src/lib/phone";
import { isLocalUrl, requireEnv } from "./env";

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const password =
  process.env.TEST_ACCOUNTS_PASSWORD ?? (isLocalUrl(url) ? "VaznOff-Test-2026" : undefined);
if (!password) {
  console.error("Барои базаи воқеӣ TEST_ACCOUNTS_PASSWORD-ро гузоред.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

export const TEST_ACCOUNTS = {
  client: { phone: "+992900000001", full_name: "Мизоҷи Санҷишӣ" },
  trainer: { phone: "+992900000002", full_name: "Тренери Санҷишӣ" },
  admin: { phone: "+992900000003", full_name: "Админи Санҷишӣ" },
} as const;

async function ensureUser(
  phone: string,
  full_name: string,
  role: "client" | "trainer" | "admin",
): Promise<string> {
  const email = phoneToLoginEmail(phone);
  const { data: existing } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  if (existing) {
    await admin.auth.admin.updateUserById(existing.id, { password });
    console.log(`  ${role}: аллакай ҳаст — парол нав шуд`);
    return existing.id;
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role: role === "admin" ? "client" : role, full_name, phone, consent: true },
    app_metadata: role === "admin" ? { vaznoff_role: "admin" } : {},
  });
  if (error || !data.user) throw new Error(`${role}: ${error?.message}`);
  console.log(`  ${role}: сохта шуд`);
  return data.user.id;
}

async function main() {
  console.log(`База: ${url}`);
  const { data: city, error: cityErr } = await admin
    .from("cities").select("id").eq("name", "Душанбе").single();
  if (cityErr) throw cityErr;

  const clientId = await ensureUser(TEST_ACCOUNTS.client.phone, TEST_ACCOUNTS.client.full_name, "client");
  const trainerId = await ensureUser(TEST_ACCOUNTS.trainer.phone, TEST_ACCOUNTS.trainer.full_name, "trainer");
  await ensureUser(TEST_ACCOUNTS.admin.phone, TEST_ACCOUNTS.admin.full_name, "admin");

  const thisYear = Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Dushanbe" }).format(new Date()),
  );
  const { error: cpErr } = await admin.from("client_profiles").upsert({
    user_id: clientId,
    birth_year: thisYear - 32,
    height_cm: 178,
    start_weight: 98,
    goal_weight: 82,
    city_id: city.id,
    train_location: "home",
    home_equipment: ["dumbbell", "band"],
    level: "beginner",
    stage: 1,
    training_days: [1, 3, 5],
    training_time: "18:00",
    weigh_day: 1,
    health_kidney: false,
    health_surgery: false,
  });
  if (cpErr) throw cpErr;

  const { error: tpErr } = await admin.from("trainer_profiles").update({
    city_id: city.id, experience_years: 5, bio: "Аккаунти санҷишӣ",
    approved: true, approved_at: new Date().toISOString(),
  }).eq("user_id", trainerId);
  if (tpErr) throw tpErr;

  const { data: link } = await admin.from("trainer_clients").select("id")
    .eq("client_id", clientId).in("status", ["pending", "active"]).maybeSingle();
  if (!link) {
    const { error } = await admin.from("trainer_clients").insert({
      trainer_id: trainerId, client_id: clientId, status: "active", responded_at: new Date().toISOString(),
    });
    if (error) throw error;
  }

  console.log("\nАккаунтҳои санҷишӣ тайёранд:");
  for (const [role, acc] of Object.entries(TEST_ACCOUNTS)) {
    console.log(`  ${role.padEnd(8)} ${acc.phone}  (${acc.full_name})`);
  }
  if (isLocalUrl(url)) console.log(`  Парол (танҳо маҳаллӣ): ${password}`);
}

main().catch((e) => {
  console.error("Хато:", e.message ?? e);
  process.exit(1);
});
