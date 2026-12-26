/**
 * Санҷиши пурраи Марҳилаи 1 дар браузер (Playwright) бо базаи маҳаллӣ.
 *
 * Пеш аз оғоз:  npm run db:start && npm run accounts:test && npm run build && npm start
 * Иҷро:         node --env-file=.env.local --import tsx tests/e2e/stage1.e2e.ts
 *
 * Скрипт танҳо бо базаи маҳаллӣ кор мекунад ва ҳамаи аккаунтҳои навро дар охир нест мекунад.
 */
import { chromium, devices, type Page } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { mkdirSync } from "node:fs";
import { requireEnv, isLocalUrl } from "../../scripts/env";
import { unfold, signPledge } from "./helpers";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
if (!isLocalUrl(url)) throw new Error("Ин санҷиш танҳо барои базаи маҳаллӣ аст");
const admin = createClient(url, requireEnv("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const TEST_PW = process.env.TEST_ACCOUNTS_PASSWORD ?? "VaznOff-Test-2026";
const SHOTS = process.env.E2E_SHOTS ?? "docs/screenshots";
mkdirSync(SHOTS, { recursive: true });

let failures = 0;
function check(cond: unknown, label: string) {
  console.log(`${cond ? "✓" : "✗"} ${label}`);
  if (!cond) failures++;
}
const rand9 = () => "907" + String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
const shot = (p: Page, name: string) => p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

async function login(p: Page, phone9: string, password: string) {
  await p.goto(`${BASE}/login`);
  await p.locator("#phone").fill(phone9);
  await p.locator("#password").fill(password);
  await p.getByRole("button", { name: "Ворид шудан" }).click();
}
async function logout(p: Page) {
  await p.goto(`${BASE}/profile`);
  await p.getByRole("button", { name: "Баромадан" }).click();
  await p.waitForURL(`${BASE}/`);
}
async function userIdByPhone(phone: string) {
  const { data } = await admin.from("profiles").select("id").eq("phone", phone).maybeSingle();
  return data?.id as string | undefined;
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"], deviceScaleFactor: 2, locale: "tg-TJ" });
  const p = await ctx.newPage();
  const created: string[] = [];

  try {
    // 1. Саҳифаи асосӣ
    await p.goto(BASE);
    check(await p.getByRole("link", { name: "Сабти ном — ройгон" }).first().isVisible(), "Саҳифаи асосӣ: тугмаи сабти ном");
    const og = await p.locator('meta[property="og:image"]').getAttribute("content");
    const img = await p.request.get(`${BASE}${og ? new URL(og).pathname : "/нест"}`, { maxRedirects: 0 });
    check(img.status() === 200 && img.headers()["content-type"] === "image/jpeg" && (await img.body()).length < 300_000, "Расми линк барои Telegram ва WhatsApp кушода мешавад");
    await shot(p, "stage1-01-landing");

    // 2. Ҳимояи саҳифаҳо
    await p.goto(`${BASE}/home`);
    check(p.url().startsWith(`${BASE}/login`), "Бе вуруд /home → /login");

    // 3. Сабти номи мизоҷ (6 қадам)
    const phone9 = rand9();
    const phone = `+992${phone9}`;
    const pw = "Sinov-12345";
    await p.goto(`${BASE}/signup/client`);
    await p.getByRole("button", { name: "Давом" }).click();
    check(await p.getByText("Ном ва насабро пурра нависед").isVisible().catch(() => false)
      || (await p.locator("[aria-invalid=true]").count()) > 0, "Хатоҳои санҷиш бо забони тоҷикӣ");
    await p.locator("#full_name").fill("Мизоҷи Нав");
    await p.locator("#phone").fill(phone9);
    await p.locator("#password").fill(pw);
    await p.locator("#password2").fill(pw);
    await p.getByRole("button", { name: "Давом" }).click();

    await p.getByRole("radio", { name: "Мард", exact: true }).click();
    await p.locator("#age").fill("38");
    await p.locator("#height").fill("176");
    await p.locator("#weight").fill("112,5");
    await p.locator("#goal").fill("60");
    check(await p.getByText(/хеле кам/i).first().isVisible().catch(() => false), "Огоҳӣ: вазни мақсад хеле кам (BMI < 20)");
    await p.locator("#goal").fill("85");
    await p.waitForTimeout(200);
    await shot(p, "stage1-02-signup-body");
    await p.getByRole("button", { name: "Давом" }).click();

    await p.locator("#city").click(); await p.getByRole("option", { name: "Душанбе" }).click();
    await p.getByRole("radio", { name: /Дар хона/ }).click();
    await p.getByRole("checkbox", { name: "Гантел" }).click();
    await p.getByRole("button", { name: "Давом" }).click();

    await p.getByRole("radio", { name: /Навомӯз/ }).click();
    const day = (name: string) => p.getByRole("checkbox", { name, exact: true });
    const chosen = () => p.locator("[role=checkbox][aria-checked=true]").count();
    check((await chosen()) === 0, "Рӯзҳоро сайт ба ҷойи мизоҷ интихоб намекунад");
    await day("Дш").click();
    await day("Чш").click();
    await p.getByRole("button", { name: "Давом" }).click();
    check(await p.getByText("Аз 3 то 5 рӯзро интихоб кунед").isVisible(), "Бо 2 рӯз пеш рафтан намешавад");
    await day("Шб").click();
    check(await p.getByText("Ҳафтаи шумо").isVisible() && !(await p.getByText("Аз 3 то 5 рӯзро интихоб кунед").isVisible()), "Бо 3 рӯз ҳафта нишон дода мешавад ва хато меравад");
    await day("Сш").click(); await day("Ҷм").click();
    await day("Яш").click({ force: true });
    check((await chosen()) === 5, "Аз 5 рӯз зиёд интихоб намешавад");
    await shot(p, "stage1-02b-signup-days");
    await day("Сш").click(); await day("Ҷм").click();
    await p.getByRole("button", { name: "Давом" }).click();

    const noButtons = p.getByRole("radio", { name: "Не", exact: true });
    for (let i = 0; i < (await noButtons.count()); i++) await noButtons.nth(i).click();
    check(await p.getByText("Пеш аз оғоз бо духтур маслиҳат кунед").first().isVisible(), "BMI > 35 → огоҳии духтур");
    await shot(p, "stage1-03-signup-health");
    await p.getByRole("button", { name: "Давом" }).click();

    // Бе аҳд ва розигӣ сабти ном намешавад
    await p.getByRole("button", { name: "Имзо мекунам" }).click();
    check(await p.getByText("Ҳар бандро хонед ва қайд кунед").isVisible(), "Бе аҳд сабти ном намешавад");
    check(await p.getByText("Мизоҷи Нав").isVisible() && await p.getByRole("checkbox", { name: /Душанбе, Чоршанбе, Шанбе/i }).isVisible(), "Дар аҳд ном ва рӯзҳои худи мизоҷ навишта шудааст");
    check((await p.locator("dl").first().innerText()).includes("27,5"), "Дар аҳд роҳи худи мизоҷ: 27,5 кг");
    const points = p.getByRole("checkbox");
    const total = await points.count();
    check(total === 6, "Аҳд 5 банд ва розигӣ дорад");
    for (let i = 1; i < total; i++) await points.nth(i).check();
    await p.getByRole("button", { name: "Имзо мекунам" }).click();
    check(await p.getByText("Ҳар бандро хонед ва қайд кунед").isVisible() && p.url().includes("/signup/client"), "Агар як банд қабул нашавад, сабти ном намешавад");
    await points.nth(0).check();
    // рӯзҳо иваз шаванд, банди рӯзҳоро аз нав қабул кардан лозим
    for (let i = 0; i < 2; i++) { await p.getByRole("button", { name: "Ба қафо" }).click(); await p.waitForTimeout(300); }
    await day("Чш").click(); await day("Пш").click();
    for (let i = 0; i < 2; i++) await p.getByRole("button", { name: "Давом" }).click();
    check(!(await points.nth(0).isChecked()) && await points.nth(1).isChecked(), "Рӯзҳо иваз шуданд: банди рӯзҳо аз нав имзо мехоҳад");
    for (let i = 0; i < 2; i++) { await p.getByRole("button", { name: "Ба қафо" }).click(); await p.waitForTimeout(300); }
    await day("Пш").click(); await day("Чш").click();
    for (let i = 0; i < 2; i++) await p.getByRole("button", { name: "Давом" }).click();
    for (let i = 0; i < 5; i++) await points.nth(i).check();
    await p.getByRole("checkbox", { name: /розӣ ҳастам/ }).check();
    await shot(p, "stage1-03b-signup-pledge");
    await p.getByRole("button", { name: "Имзо мекунам" }).click();
    await p.getByRole("heading", { name: "Шумо ҷиддӣ ҳастед?" }).waitFor();
    await shot(p, "stage1-03c-signup-sure");
    await p.getByRole("button", { name: "Не, боз фикр мекунам" }).click();
    check(await p.getByRole("button", { name: "Имзо мекунам" }).isVisible() && p.url().includes("/signup/client"), "«Не, боз фикр мекунам» ба аҳд бармегардонад, сабти ном намешавад");
    await signPledge(p);
    await p.waitForURL(`${BASE}/onboarding/welcome`, { timeout: 20000 });
    await p.getByRole("heading", { name: /^Хуш омадед, / }).waitFor({ timeout: 15000 });
    await shot(p, "stage1-04a-welcome-client");
    await p.getByRole("link", { name: "Сар кардем" }).click();
    await p.waitForURL(`${BASE}/onboarding/telegram`, { timeout: 20000 });
    check(true, "Сабти ном → хушомад → саҳифаи пайвасти Telegram");
    await shot(p, "stage1-04-onboarding-telegram");
    const uid = await userIdByPhone(phone);
    if (uid) created.push(uid);
    const { data: cp } = await admin.from("client_profiles").select("*").eq("user_id", uid!).single();
    check(cp && Number(cp.start_weight) === 112.5 && cp.train_location === "home" && cp.level === "beginner"
      && JSON.stringify(cp.training_days) === "[1,3,6]" && cp.stage === 1, "Маълумоти мизоҷ дар база дуруст сабт шуд");

    // 4. Саҳифаи асосии мизоҷ
    await p.getByRole("link", { name: "Ҳоло не, баъдтар" }).click();
    await p.waitForURL(`${BASE}/home`);
    // саҳифа аввал skeleton нишон медиҳад (loading.tsx) — то пайдо шудани мундариҷа интизор мешавем
    await p.getByText("Пеш аз оғоз бо духтур маслиҳат кунед").waitFor({ timeout: 15000 }).catch(() => {});
    check(await p.getByText("Пеш аз оғоз бо духтур маслиҳат кунед").isVisible(), "/home: огоҳии духтур");
    check(await p.getByText(/Тахминан ба мақсад мерасед/).isVisible(), "/home: санаи тахминӣ");
    await shot(p, "stage1-05-client-home");

    // 5. Мизоҷ ба /admin роҳ надорад
    await p.goto(`${BASE}/admin`);
    await p.waitForURL(`${BASE}/home`, { timeout: 15000 }).catch(() => {});
    check(p.url() === `${BASE}/home`, "Мизоҷ → /admin манъ (ба /home)");

    // 6. Профил: ном, сатҳ, рӯзи вазнкашӣ
    await p.goto(`${BASE}/profile`);
    await unfold(p, "personal");
    await p.locator("#pf-name").fill("Мизоҷи Нав Санҷишӣ");
    await p.locator("form").filter({ has: p.locator("#pf-name") }).getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.getByText("Нигоҳ дошта шуд").waitFor();
    await unfold(p, "schedule");
    const clientForm = p.locator("form").filter({ has: p.locator("#pf-weigh") });
    await clientForm.getByRole("radio", { name: /Миёна/ }).click();
    check(await p.getByText(/барнома аз марҳилаи аввали сатҳи нав/).isVisible(), "Огоҳии ивази сатҳ");
    await p.locator("#pf-weigh").click(); await p.getByRole("option", { name: "Душанбе" }).click();
    await clientForm.getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.locator("#schedule").getByText("Профил нав шуд").waitFor();
    const { data: cp2 } = await admin.from("client_profiles").select("level, stage, weigh_day, training_days").eq("user_id", uid!).single();
    const { data: pr2 } = await admin.from("profiles").select("full_name").eq("id", uid!).single();
    check(pr2?.full_name === "Мизоҷи Нав Санҷишӣ" && cp2?.level === "intermediate" && cp2?.stage === 2
      && cp2?.weigh_day === 1 && JSON.stringify(cp2?.training_days) === "[1,3,6]", "Профил нав шуд: сатҳ → марҳила 2, рӯзҳои худи мизоҷ мемонанд");
    await shot(p, "stage1-06-profile");

    // 7. Иваз кардани парол → баромадан → вуруд бо пароли нав
    const pwNew = "Sinov-67890";
    await unfold(p, "password");
    await p.locator("#pw-cur").fill(pw);
    await p.locator("#pw-new").fill(pwNew);
    await p.locator("#pw-new2").fill(pwNew);
    await p.getByRole("button", { name: "Иваз кардани парол" }).click();
    await p.getByText("Парол иваз шуд").waitFor();
    await logout(p);
    await login(p, phone9, pw);
    check(await p.getByText("Рақам ё парол нодуруст аст").waitFor({ timeout: 10000 }).then(() => true, () => false), "Пароли кӯҳна кор намекунад");
    await login(p, phone9, pwNew);
    await p.waitForURL(`${BASE}/home`);
    check(true, "Вуруд бо пароли нав → /home");

    // 8. Нест кардани аккаунт
    await p.goto(`${BASE}/profile`);
    await unfold(p, "delete");
    await p.getByRole("button", { name: "Нест кардани аккаунт" }).click();
    await p.locator("#del-pw").fill(pwNew);
    await p.getByRole("button", { name: "Ҳа, нест кунед" }).click();
    await p.waitForURL(`${BASE}/?deleted=1`);
    check(await p.getByText("Аккаунт ва ҳамаи маълумоти шумо нест карда шуд.").isVisible(), "Аккаунт нест шуд");
    const { data: gone } = await admin.auth.admin.getUserById(uid!);
    const { count } = await admin.from("client_profiles").select("user_id", { count: "exact", head: true }).eq("user_id", uid!);
    check(!gone?.user && count === 0, "Дар база ҳеҷ чиз намонд");

    // 9. Сабти номи тренер → бе интизори админ фавран тасдиқ мешавад
    const tPhone9 = rand9();
    // Бот анҷоми аниматсияро интизор намешавад. Бо ҳаракат Playwright то ором шудани форма меистод ва пур кардан ≈ 1,2 сония мегирифт: маҳз ҳадди ҳимоя
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(`${BASE}/signup/trainer`);
    await p.locator("#full_name").fill("Тренери Нав");
    await p.locator("#phone").fill(tPhone9);
    await p.locator("#password").fill(pw);
    await p.locator("#password2").fill(pw);
    await p.getByRole("radio", { name: "Мард", exact: true }).click();
    await p.locator("#city").click(); await p.getByRole("option", { name: "Хуҷанд" }).click();
    await p.locator("#exp").fill("6");
    await p.getByRole("checkbox").first().check();
    // Ҳимоя аз бот: форма, ки зудтар аз 1,2 сония фиристода шавад, қабул намешавад
    await p.getByRole("button", { name: "Сабти ном" }).click();
    await p.getByText("Форма хеле зуд фиристода шуд").first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Форма хеле зуд фиристода шуд").first().isVisible(), "Ҳимоя аз бот: фиристодани хеле зуд рад шуд");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.waitForTimeout(1300);
    await p.getByRole("button", { name: "Сабти ном" }).click();
    await p.waitForURL(`${BASE}/onboarding/welcome`, { timeout: 20000 });
    await p.getByRole("heading", { name: /^Хуш омадед, / }).waitFor({ timeout: 15000 });
    await shot(p, "stage1-04b-welcome-trainer");
    await p.getByRole("link", { name: "Сар кардем" }).click();
    await p.waitForURL(`${BASE}/onboarding/telegram`, { timeout: 20000 });
    const tid = await userIdByPhone(`+992${tPhone9}`);
    if (tid) created.push(tid);
    const { data: tp } = await admin.from("trainer_profiles").select("approved").eq("user_id", tid!).single();
    check(tp?.approved === true, "Тренери нав худкор тасдиқ шуд (бе админ)");
    await p.goto(`${BASE}/trainer`);
    // loading.tsx аввал skeleton нишон медиҳад — то пайдо шудани матн интизор мешавем
    await p.getByRole("heading", { name: "Гурӯҳҳои ман" }).waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByRole("heading", { name: "Гурӯҳҳои ман" }).isVisible(), "Тренери нав: «Гурӯҳҳои ман» фавран");
    check(!(await p.getByText("Интизори тасдиқи админ").isVisible()), "Тренери нав: огоҳии «интизори тасдиқ» нест");
    check(await p.getByText("Профил ҳоло тасдиқ нашудааст").count() === 0, "Тренери нав: огоҳии тасдиқ нест");
    await shot(p, "stage1-07-trainer-approved");
    await logout(p);

    // 10. Админ: пароли нав барои мизоҷ
    await login(p, "900000003", TEST_PW);
    await p.waitForURL(`${BASE}/admin`);
    // Бе reload: layout бояд менюи корбари воридшударо нишон диҳад
    await p.locator("nav a[href='/admin/exercises']").first().waitFor({ state: "attached", timeout: 10000 }).catch(() => {});
    check(await p.locator("nav a[href='/admin/exercises']").count() > 0, "Пас аз вуруд меню фавран пайдо мешавад");
    check(await p.locator("div.rounded-2xl").filter({ hasText: "Тренери Нав" }).getByRole("button", { name: "Тасдиқ" }).count() === 0,
      "Тренери нав дар навбати тасдиқи админ нест");
    await shot(p, "stage1-08-admin");

    await unfold(p, "reset");
    await p.locator("#rp-phone").fill("900000001");
    await p.getByRole("button", { name: "Пароли нав додан" }).click();
    const tempPw = (await p.locator(".tracking-wider").first().textContent())?.trim() ?? "";
    check(tempPw.length === 10, "Админ пароли муваққатӣ гирифт");
    await shot(p, "stage1-09-admin-reset");
    await logout(p);
    await login(p, "900000001", tempPw);
    await p.waitForURL(`${BASE}/home`);
    check(true, "Мизоҷи санҷишӣ бо пароли муваққатӣ ворид шуд");
    await logout(p);
  } finally {
    // тоза кардан
    for (const id of created) await admin.auth.admin.deleteUser(id).catch(() => {});
    const { data: c } = await admin.from("profiles").select("id").eq("phone", "+992900000001").single();
    if (c) await admin.auth.admin.updateUserById(c.id, { password: TEST_PW });
    await browser.close();
  }
  console.log(failures === 0 ? "\nҲамаи санҷишҳо гузаштанд ✅" : `\n${failures} санҷиш нагузашт ❌`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
