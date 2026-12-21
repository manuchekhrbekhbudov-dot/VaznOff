/**
 * Сохтани админи аввал (соҳиби платформа). Админро тавассути сабти ном сохтан мумкин нест.
 *
 *   ADMIN_PHONE=+992XXXXXXXXX ADMIN_NAME="Ном Насаб" ADMIN_PASSWORD='...' npm run accounts:admin
 *
 * Талаб: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient } from "@supabase/supabase-js";
import { normalizePhone, phoneToLoginEmail } from "../src/lib/phone";
import { requireEnv } from "./env";

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const phone = normalizePhone(requireEnv("ADMIN_PHONE"));
const fullName = requireEnv("ADMIN_NAME");
const password = requireEnv("ADMIN_PASSWORD");

if (!phone) {
  console.error("ADMIN_PHONE бояд дар шакли +992XXXXXXXXX бошад.");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Пароли админ бояд ақаллан 10 аломат бошад.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

async function main() {
  const { data, error } = await admin.auth.admin.createUser({
    email: phoneToLoginEmail(phone!),
    password,
    email_confirm: true,
    // нақш аввал «client» аст; app_metadata (танҳо аз сервер) онро ба admin иваз мекунад
    user_metadata: { role: "client", full_name: fullName, phone, consent: true },
    app_metadata: { vaznoff_role: "admin" },
  });
  if (error) throw error;
  // рақами пурра чоп намешавад: логи GitHub Actions метавонад оммавӣ бошад
  console.log(`Админ сохта шуд: ${phone!.slice(0, 4)}•••••${phone!.slice(-2)} (${data.user?.id})`);
}

main().catch((e) => {
  console.error("Хато:", e.message ?? e);
  process.exit(1);
});
