/** Барномаи занон дар браузер: сабти ном, калория, фигураи зан, ҳомила, тренери зан ва гурӯҳи занона. */
import { chromium, devices, type Page } from "playwright";
import { BASE, admin, check, day, failed, login, logout, makeClient, settled, shot, unfold, userIdByPhone, signPledge } from "./helpers";

const created: string[] = [];
const groups: number[] = [];
const PW = "Sinov-12345";
const rand9 = () => `98${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
const next = (p: Page) => p.getByRole("button", { name: "Давом" }).click();

/** Сабти номи пурра ҳамчун зан; `pregnant` — ҷавоб ба саволи ҳомиладорӣ */
async function signup(p: Page, name: string, pregnant: boolean) {
  const phone9 = rand9();
  await p.goto(`${BASE}/signup/client`);
  await p.locator("#full_name").fill(name);
  await p.locator("#phone").fill(phone9);
  await p.locator("#password").fill(PW);
  await p.locator("#password2").fill(PW);
  await next(p);
  await p.locator("#age").fill("30");
  await p.locator("#height").fill("165");
  await p.locator("#weight").fill("80");
  await p.locator("#goal").fill("65");
  if (!pregnant) {
    await next(p);
    check(await p.getByText("Мард ё зан-ро интихоб кунед").isVisible(), "Бе интихоби мард ё зан пеш рафтан намешавад");
  }
  await p.getByRole("radio", { name: "Зан", exact: true }).click();
  if (!pregnant) await shot(p, "women-01-body");
  await next(p);
  await p.locator("#city").click(); await p.getByRole("option", { name: "Душанбе" }).click();
  await p.getByRole("radio", { name: /Дар хона/ }).click();
  await p.getByRole("checkbox", { name: "Гантел" }).click();
  check(!(await p.getByRole("checkbox", { name: /Турник|Гиря/ }).count()) && await p.getByText("Турник ва гиря лозим нест").isVisible(), "Асбобҳои зан: бе турник ва гиря");
  if (!pregnant) await shot(p, "women-01b-home");
  await next(p);
  await p.getByRole("radio", { name: /Миёна/ }).click();
  for (const d of ["Дш", "Чш", "Ҷм", "Шб"]) await p.getByRole("checkbox", { name: d, exact: true }).click();
  await next(p);
  const ask = p.getByRole("radiogroup", { name: /Ҳомила ҳастед/ });
  const no = p.getByRole("radio", { name: "Не", exact: true });
  for (let i = 0; i < (await no.count()); i++) await no.nth(i).click();
  check(await p.getByText("Ҳомила ҳастед ё кӯдакро шир медиҳед?").isVisible(), "Аз зан ҳомиладорӣ пурсида мешавад");
  if (pregnant) await ask.getByRole("radio", { name: "Ҳа", exact: true }).click();
  await shot(p, pregnant ? "women-02-health-yes" : "women-02-health-no");
  await next(p);
  check(await p.getByText("Аввал ба духтур меравам", { exact: false }).isVisible() === pregnant, pregnant ? "Аҳди ҳомила: аввал ба духтур" : "Аҳди зани солим: рӯзҳои машқ");
  for (const c of await p.getByRole("checkbox").all()) await c.check();
  await shot(p, pregnant ? "women-02b-pledge-yes" : "women-02b-pledge-no");
  check((await p.locator("dl").count()) === (pregnant ? 0 : 1), pregnant ? "Дар аҳди ҳомила мақсади вазн нест" : "Дар аҳд рақамҳои роҳ ҳастанд");
  await signPledge(p);
  await p.waitForURL(`${BASE}/onboarding/welcome`, { timeout: 20000 });
  await p.getByRole("heading", { name: /^Хуш омадед, / }).waitFor({ timeout: 15000 });
  check((await p.locator(".confetti").count()) === (pregnant ? 0 : 1), pregnant ? "Хушомади ҳомила ором аст" : "Хушомад бо ном");
  await shot(p, pregnant ? "women-02c-welcome-yes" : "women-02c-welcome-no");
  const id = (await userIdByPhone(`+992${phone9}`))!;
  created.push(id);
  return { id, phone9 };
}
const text = (p: Page) => p.locator("main").innerText();
/** Дар саҳифа кадом фигура намоён аст */
const figures = (p: Page) => p.evaluate(() => ({
  woman: [...document.querySelectorAll("main .fw")].filter((e) => getComputedStyle(e).display !== "none").length,
  man: [...document.querySelectorAll("main .fm")].filter((e) => getComputedStyle(e).display !== "none").length,
}));

async function main() {
  const browser = await chromium.launch();
  const ctx = () => browser.newContext({ ...devices["Pixel 7"], locale: "ru-RU" });
  const p = await (await ctx()).newPage();
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  try {
    // 1. Зани солим
    const w = await signup(p, "Зани Солим", false);
    const { data: cp } = await admin.from("client_profiles").select("sex, health_pregnant").eq("user_id", w.id).single();
    check(cp?.sex === "female" && cp.health_pregnant === false, "Дар база: зан, ҳомила не");
    await p.goto(`${BASE}/food`); await settled(p);
    const food = await text(p);
    // (800 + 1031,25 − 150 − 161) × 1,55 − 500 = 1856,5 → 1860
    check(/1\s?860/.test(food), "Калорияи рӯз бо формулаи зан: 1860 ккал");
    await p.getByText("Норм чӣ тавр ҳисоб шуд?").click();
    // рӯйхат бо аниматсия кушода мешавад: дар 1–2 кадри аввал браузер матнро ҳанӯз «пинҳон» мешуморад
    check(await p.getByText(/Ҳеҷ гоҳ аз 1200 ккал кам намешавад/).waitFor({ timeout: 3000 }).then(() => true, () => false), "Ҳадди поён барои зан 1200 ккал");
    await shot(p, "women-03-food");
    await p.goto(`${BASE}/workout`); await settled(p);
    let f = await figures(p);
    check(f.woman > 0 && f.man === 0, `Дар «Машқ» танҳо фигураи зан (${f.woman} қисм)`);
    await shot(p, "women-04-workout");
    await p.goto(`${BASE}/exercises/goblet_squat`); await settled(p);
    f = await figures(p);
    check(f.woman > 0 && f.man === 0, "Дар саҳифаи машқ фигураи зан");
    await shot(p, "women-05-exercise");
    await p.goto(`${BASE}/home`); await settled(p); await shot(p, "women-06-home");

    // 2. Тренери зан
    const { data: t } = await admin.from("profiles").select("id, full_name").eq("phone", "+992900000002").single();
    const { data: was } = await admin.from("trainer_profiles").select("sex").eq("user_id", t!.id).single();
    try {
      await admin.from("trainer_profiles").update({ sex: "male" }).eq("user_id", t!.id);
      await p.goto(`${BASE}/profile/trainer?w=1`); await settled(p);
      check(await p.getByText(t!.full_name, { exact: true }).count() === 0, "«Танҳо тренери зан»: тренери мард нест");
      await admin.from("trainer_profiles").update({ sex: "female" }).eq("user_id", t!.id);
      await p.goto(`${BASE}/profile/trainer`); await settled(p);
      await p.getByRole("link", { name: "Танҳо тренери зан" }).click();
      await p.waitForURL(/w=1/);
      check(await p.getByText(t!.full_name, { exact: true }).first().isVisible(), "«Танҳо тренери зан»: тренери зан ҳаст");
      await shot(p, "women-07-trainers");
    } finally {
      await admin.from("trainer_profiles").update({ sex: was!.sex }).eq("user_id", t!.id);
    }

    // 3. Ҷавобро дар «Профил» иваз мекунад → «Аввал ба духтур»
    const save = async () => {
      await p.getByRole("button", { name: "Нигоҳ доштан" }).locator("visible=true").first().click();
      await p.getByText("Профил нав шуд").locator("visible=true").first().waitFor({ timeout: 10000 });
    };
    await p.goto(`${BASE}/profile`); await settled(p);
    await unfold(p, "health");
    await p.getByRole("radiogroup", { name: /Ҳомила ҳастед/ }).getByRole("radio", { name: "Ҳа", exact: true }).click();
    await save();
    await p.goto(`${BASE}/workout`); await settled(p);
    check(/духтур/i.test(await text(p)) && await p.getByRole("button", { name: /Оғоз/ }).count() === 0, "Баъди «Ҳа» тренировка баста мешавад");
    await p.goto(`${BASE}/profile`); await settled(p);
    await unfold(p, "body");
    await p.getByRole("radio", { name: "Мард", exact: true }).click();
    await save();
    const { data: m } = await admin.from("client_profiles").select("sex, health_pregnant").eq("user_id", w.id).single();
    check(m?.sex === "male" && m.health_pregnant === null, "Дар «Профил» ҷинсро иваз кардан мумкин аст");
    await p.goto(`${BASE}/exercises/goblet_squat`); await settled(p);
    f = await figures(p);
    check(f.man > 0 && f.woman === 0, "Барои мард фигураи пешина мемонад");
    await logout(p);

    // 4. Зани ҳомила
    const h = await signup(p, "Зани Ҳомила", true);
    for (const path of ["home", "food", "workout"]) {
      await p.goto(`${BASE}/${path}`); await settled(p);
      const s = await text(p);
      check(/Аввал ба духтур/i.test(s), `Ҳомила, /${path}: «Аввал ба духтур»`);
      if (path === "food") check(!/камбуд \d/i.test(s) && !/Аз меню/i.test(s), "Ҳомила: менюи камкунӣ нест");
      await shot(p, `women-08-pregnant-${path}`);
    }
    const { data: hp } = await admin.from("client_profiles").select("health_pregnant").eq("user_id", h.id).single();
    check(hp?.health_pregnant === true, "Дар база: ҳомила");
    await logout(p);

    // 5. Мизоҷи пешина («мард») дар «Профил» зан-ро интихоб мекунад: саволи ҳомиладорӣ худаш кушода мешавад
    const old = await makeClient("Мизоҷи Пешина", 10, 95, []);
    created.push(old.id);
    await login(p, old.phone9); await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/profile`); await settled(p);
    await unfold(p, "body");
    await p.getByRole("radio", { name: "Зан", exact: true }).click();
    await p.getByRole("button", { name: "Нигоҳ доштан" }).locator("visible=true").first().click();
    const ask = p.getByRole("radiogroup", { name: /Ҳомила ҳастед/ });
    await ask.waitFor({ timeout: 10000 });
    await shot(p, "women-10-profile-ask");
    await ask.getByRole("radio", { name: "Не", exact: true }).click();
    await p.getByRole("button", { name: "Нигоҳ доштан" }).locator("visible=true").first().click();
    await p.getByText("Профил нав шуд").locator("visible=true").first().waitFor({ timeout: 10000 });
    const { data: o } = await admin.from("client_profiles").select("sex, health_pregnant").eq("user_id", old.id).single();
    check(o?.sex === "female" && o.health_pregnant === false, "Мизоҷи пешина дар «Профил» ба «Зан» гузашт");
    await logout(p);

    // 6. Гурӯҳи занона
    await login(p, "900000002"); await p.waitForURL(/\/trainer/);
    await p.goto(`${BASE}/trainer`); await settled(p);
    await p.getByRole("button", { name: /Гурӯҳи нав кушодан/ }).click();
    await p.locator("#g-name").fill("Гурӯҳи занон");
    await p.getByRole("radio", { name: "Танҳо занон" }).click();
    await shot(p, "women-09-group-form");
    await p.getByRole("button", { name: "Кушодан", exact: true }).click();
    await p.waitForURL(/\/trainer\/groups\/\d+/, { timeout: 15000 });
    const gid = Number(p.url().split("/").pop());
    groups.push(gid);
    const { data: g } = await admin.from("trainer_groups").select("women_only, join_code").eq("id", gid).single();
    check(g?.women_only === true, "Гурӯҳ «Танҳо занон» сохта шуд");
    await logout(p);
    const man = await makeClient("Мизоҷи Мард", 10, 95, []);
    created.push(man.id);
    await login(p, man.phone9); await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/group?code=${g!.join_code}`); await settled(p);
    await p.getByRole("button", { name: /Ҳамроҳ/ }).click();
    await p.getByText("Ин гурӯҳ танҳо барои занон аст").first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Ин гурӯҳ танҳо барои занон аст").first().isVisible(), "Мард ба гурӯҳи занона дохил шуда наметавонад");
    await logout(p);

    // 7. Рӯзи гузаронидашуда: дар «Имрӯз» аҳд ба ёд меояд
    const dow = (new Date(`${day(0)}T00:00:00Z`).getUTCDay() || 7), back = (n: number) => ((dow - n + 6) % 7) + 1;
    const { error: e7 } = await admin.from("client_profiles").update({ training_days: [dow, back(2), back(4)].sort(), created_at: `${day(-3)}T06:00:00Z` }).eq("user_id", man.id);
    if (e7) throw e7;
    await login(p, man.phone9); await p.waitForURL(/\/home/); await settled(p);
    check(await p.getByText("Рӯзи навбатӣ имрӯз аст", { exact: false }).isVisible(), "Машқ гузаронида шуд: «Имрӯз» ба бозгашт даъват мекунад");
    await shot(p, "women-11-comeback");
    check(errors.length === 0, `Хатои JavaScript нест ${errors.join("; ").slice(0, 200)}`);
  } finally {
    for (const id of groups) await admin.from("trainer_groups").delete().eq("id", id);
    for (const id of created) await admin.auth.admin.deleteUser(id);
    await browser.close();
  }
  console.log(failed() ? `\n${failed()} хато` : "\nҲама гузашт");
  process.exit(failed() ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
