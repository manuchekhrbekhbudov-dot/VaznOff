/**
 * Санҷиши браузерии гурӯҳҳои тренер: тренер гурӯҳ мекушояд, мизоҷ бо рамз ҳамроҳ мешавад,
 * рейтинг бо розигӣ. Аккаунтҳо: тренер +992 90 000 00 02, мизоҷ +992 90 000 00 01.
 * Дар охир гурӯҳи санҷишӣ нест карда мешавад.
 */
import { chromium, devices } from "playwright";
import { BASE, admin, check, failed, login, logout, settled, shot, userIdByPhone } from "./helpers";

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"], deviceScaleFactor: 2, locale: "tg-TJ" });
  const p = await ctx.newPage();
  const trainerId = (await userIdByPhone("+992900000002"))!;
  const clientId = (await userIdByPhone("+992900000001"))!;
  const NAME = "Гурӯҳи санҷишии субҳ";

  const cleanup = async () => {
    await admin.from("group_members").delete().eq("client_id", clientId);
    await admin.from("trainer_groups").delete().eq("trainer_id", trainerId).eq("name", NAME);
  };

  try {
    await cleanup();

    // 1. Тренер гурӯҳ мекушояд
    await login(p, "900000002");
    await p.waitForURL(`${BASE}/trainer`);
    await settled(p);
    await shot(p, "groups-01-trainer-home");
    await p.getByRole("button", { name: "Гурӯҳи нав кушодан" }).click();
    await p.getByRole("button", { name: "Кушодан" }).click();
    await p.getByText("Номи гурӯҳ ақаллан 2 ҳарф").first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Номи гурӯҳ ақаллан 2 ҳарф").first().isVisible(), "Номи холӣ — хатои фаҳмо");
    await p.locator("#g-name").fill(NAME);
    await p.locator("#g-desc").fill("Душанбе, чоршанбе, ҷумъа — соати 7:00");
    await p.getByRole("button", { name: "Кушодан" }).click();
    await p.waitForURL(/\/trainer\/groups\/\d+$/, { timeout: 15000 });
    await settled(p);
    const code = (await p.getByTestId("join-code").textContent())?.trim() ?? "";
    check(/^[0-9A-F]{6}$/.test(code), "Гурӯҳ кушода шуд ва рамзи 6-аломата дорад");
    const groupUrl = p.url();
    await shot(p, "groups-02-trainer-group-empty");
    await logout(p);

    // 2. Мизоҷ бо рамз ҳамроҳ мешавад
    await login(p, "900000001");
    await p.waitForURL(`${BASE}/home`);
    await settled(p);
    check(await p.getByText("Гурӯҳ ва рейтинг").isVisible(), "/home: корти «Гурӯҳ ва рейтинг»");
    await p.goto(`${BASE}/group`);
    await settled(p);
    await p.locator("#code").fill("ABC");
    await p.getByRole("button", { name: "Ҳамроҳ шудан" }).click();
    await p.getByText("Рамз 6 аломат дорад").first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Рамз 6 аломат дорад").first().isVisible(), "Рамзи кӯтоҳ — хатои фаҳмо");
    await p.goto(`${BASE}/group?code=${code.toLowerCase()}`);
    await settled(p);
    check(await p.getByText(NAME).first().isVisible(), "Пайванд бо рамз гурӯҳро нишон медиҳад");
    check(await p.locator("#code").inputValue() === code, "Рамз аз пайванд худкор пур шуд");
    await shot(p, "groups-03-client-join");
    await p.getByRole("checkbox").check();
    await p.getByRole("button", { name: "Ҳамроҳ шудан" }).click();
    await p.getByRole("heading", { name: NAME }).waitFor({ timeout: 15000 }).catch(() => {});
    check(await p.getByRole("heading", { name: NAME }).isVisible(), "Мизоҷ ба гурӯҳ ҳамроҳ шуд");
    check(await p.getByText("(шумо)").isVisible(), "Рейтинг: мизоҷ худашро мебинад");
    await shot(p, "groups-04-client-group");

    // 3. Розигиро хомӯш мекунад
    await p.getByRole("checkbox").uncheck();
    await p.getByText("Номи шумо аз рейтинг пинҳон шуд").waitFor({ timeout: 10000 }).catch(() => {});
    const { data: m } = await admin.from("group_members").select("show_in_rating").eq("client_id", clientId).single();
    check(m?.show_in_rating === false, "Розигӣ барои рейтинг хомӯш шуд");
    await p.goto(`${BASE}/home`);
    await settled(p);
    check(await p.getByRole("link").filter({ hasText: NAME }).getByText("Рейтинги гурӯҳро бинед").isVisible(), "/home: номи гурӯҳи мизоҷ");
    await logout(p);

    // 4. Тренер аъзоро мебинад
    await login(p, "900000002");
    await p.waitForURL(`${BASE}/trainer`);
    await p.goto(groupUrl);
    await settled(p);
    check(await p.getByRole("heading", { name: "Аъзо (1)" }).isVisible(), "Тренер: 1 аъзо");
    check(await p.getByText("Охирин тренировка").isVisible(), "Тренер: охирин тренировка");
    check(await p.getByText("номаш аз дигарон пинҳон").isVisible(), "Тренер мебинад, ки мизоҷ номашро пинҳон кардааст");
    await shot(p, "groups-05-trainer-group");
    await p.getByRole("link").filter({ hasText: "Мизоҷи Санҷишӣ" }).first().click();
    await p.waitForURL(/\/trainer\/clients\//);
    await settled(p);
    check(await p.locator("a[href='tel:+992900000001']").first().isVisible(), "Тренер телефони мизоҷи худро мебинад");
    await logout(p);
  } finally {
    await cleanup();
    await browser.close();
  }
  const f = failed();
  console.log(f === 0 ? "\nҲамаи санҷишҳо гузаштанд ✅" : `\n${f} санҷиш нагузашт ❌`);
  process.exit(f === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
