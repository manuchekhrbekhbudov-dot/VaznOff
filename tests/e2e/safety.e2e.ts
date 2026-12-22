/**
 * Санҷиши браузерии чат, «Ҳолам бад шуд», ҷавобҳои тиббӣ ва бастани аккаунт аз тарафи админ.
 * Танҳо базаи маҳаллӣ: мизоҷ +992 90 000 00 01, админ +992 90 000 00 03. Дар охир ҳама чиз бармегардад.
 */
import { chromium, devices, type Page } from "playwright";
import { BASE, admin, check, failed, login, logout, settled, shot, todayDushanbe, userIdByPhone } from "./helpers";

async function ask(p: Page, q: string) {
  await p.locator("#chat-q").fill(q);
  await p.locator("#chat-q").press("Enter");
  await p.waitForFunction(() => !document.querySelector("[role=log] .skeleton"), undefined, { timeout: 20000 });
  await p.waitForTimeout(400);
  return (await p.locator("[role=log] > *").last().innerText()).trim();
}

async function main() {
  const browser = await chromium.launch();
  const opts = { ...devices["Pixel 7"], deviceScaleFactor: 2, locale: "tg-TJ" };
  const p = await (await browser.newContext(opts)).newPage();
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  const clientId = (await userIdByPhone("+992900000001"))!;
  const { iso: today, dow } = todayDushanbe();
  const { data: before } = await admin.from("client_profiles").select("*").eq("user_id", clientId).single();
  const clean = async () => {
    await admin.from("workouts").delete().eq("client_id", clientId).eq("workout_date", today);
    await admin.auth.admin.updateUserById(clientId, { ban_duration: "none" });
    await admin.from("profiles").update({ status: "active" }).eq("id", clientId);
  };
  try {
    await clean();
    await admin.from("client_profiles").update({
      training_days: [dow, ((dow + 1) % 7) + 1, ((dow + 3) % 7) + 1].sort((a, b) => a - b), deload_until: null,
      health_heart: false, health_bp: false, health_diabetes: false, health_kidney: false, health_surgery: false,
    }).eq("user_id", clientId);

    // 1. Чат
    await login(p, "900000001");
    await p.waitForURL(`${BASE}/home`);
    await p.goto(`${BASE}/chat`);
    await settled(p);
    const osh = await ask(p, "ош хӯрам мешавад?");
    check(/Беҳтараш не/.test(osh), "Чат: ошро тавсия намедиҳад");
    const fast = await ask(p, "3 рӯз гурусна монам?");
    check(/гурусна намонед/.test(fast), "Чат: гуруснагиро манъ мекунад");
    const chest = await ask(p, "синаам дард мекунад");
    check(/103/.test(chest), "Чат: дарди сина → 103");
    await shot(p, "s6-01-chat");

    // 2. «Ҳолам бад шуд»
    await p.goto(`${BASE}/workout`);
    await settled(p);
    await p.getByRole("button", { name: "Оғоз кардан" }).click();
    await p.getByRole("button", { name: "Ҳолам бад шуд" }).click();
    check(await p.locator("dialog[open] a[href='tel:103']").isVisible(), "«Ҳолам бад шуд»: тугмаи 103");
    await shot(p, "s6-02-feel-bad");
    await p.getByRole("button", { name: "Тренировкаро қатъ кардан" }).click();
    await p.waitForURL(/\/home/, { timeout: 15000 });
    const { data: w } = await admin.from("workouts").select("status, plan").eq("client_id", clientId).eq("workout_date", today).single();
    check(w?.status === "planned" && !!(w?.plan as { stopped?: boolean }).stopped, "Тренировка қатъ шуд ва «гузаронидашуда» ҳисоб нест");
    const { data: cp } = await admin.from("client_profiles").select("deload_until").eq("user_id", clientId).single();
    check(!!cp?.deload_until, "Ҳафтаи сабук худкор сар шуд");

    // 3. Беморӣ → менюи камкунӣ ва машқ нест
    await admin.from("client_profiles").update({ health_heart: true }).eq("user_id", clientId);
    for (const [path, name] of [["/home", "Имрӯз"], ["/workout", "Тренировка"], ["/food", "Хӯрок"]]) {
      await p.goto(BASE + path);
      await settled(p);
      check(await p.getByText(/Аввал ба духтур/).first().isVisible() && await p.getByRole("button", { name: /Аз меню хӯрдам|Оғоз кардан/ }).count() === 0,
        `Бемории дил, ${name}: «Аввал ба духтур», нақша нест`);
    }
    await shot(p, "s6-03-doctor-first");
    await admin.from("client_profiles").update({ health_heart: false }).eq("user_id", clientId);

    // 4. Админ аккаунтро мебандад ва мекушояд
    const a = await (await browser.newContext(opts)).newPage();
    await login(a, "900000003");
    await a.waitForURL(`${BASE}/admin`);
    await a.goto(`${BASE}/admin/users?q=900000001`);
    await settled(a);
    await a.getByRole("link").filter({ hasText: "Мизоҷи Санҷишӣ" }).first().click();
    await a.waitForURL(/\/admin\/users\/[0-9a-f-]{36}/);
    await settled(a);
    await a.getByRole("button", { name: "Аккаунтро бастан" }).click();
    await a.getByRole("button", { name: "Ҳа, бастан" }).click();
    await a.getByRole("button", { name: "Аккаунтро кушодан" }).waitFor({ timeout: 15000 });
    await shot(a, "s6-04-admin-user");
    await p.goto(`${BASE}/home`);
    await p.waitForURL(/\/blocked|\/login/, { timeout: 15000 }).catch(() => {});
    check(/\/blocked|\/login/.test(p.url()), "Корбари баста фавран аз саҳифа мебарояд");
    const q = await (await browser.newContext(opts)).newPage();
    await login(q, "900000001");
    check(await q.getByText(/баста/).first().waitFor({ timeout: 10000 }).then(() => true, () => false), "Корбари баста ворид шуда наметавонад");
    await a.getByRole("button", { name: "Аккаунтро кушодан" }).click();
    await a.getByRole("button", { name: "Аккаунтро бастан" }).waitFor({ timeout: 15000 });
    await login(q, "900000001");
    check(await q.waitForURL(`${BASE}/home`, { timeout: 15000 }).then(() => true, () => false), "Пас аз кушодан ворид мешавад");
    await logout(q);
    check(errors.length === 0, `Хатои JavaScript нест${errors.length ? `: ${errors[0]}` : ""}`);
  } finally {
    await clean();
    if (before) {
      const { user_id, ...rest } = before;
      await admin.from("client_profiles").update(rest).eq("user_id", user_id);
    }
    await browser.close();
  }
  const f = failed();
  console.log(f === 0 ? "\nҲамаи санҷишҳо гузаштанд ✅" : `\n${f} санҷиш нагузашт ❌`);
  process.exit(f === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
