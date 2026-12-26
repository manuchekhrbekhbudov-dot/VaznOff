/**
 * Санҷиши браузерии хӯрок, пешрафт ва тренер.
 * Аккаунтҳо: мизоҷ +992 90 000 00 01, тренер +992 90 000 00 02 (танҳо базаи маҳаллӣ).
 * Дар охир сабтҳои имрӯзаи санҷиш нест карда мешаванд.
 */
import { chromium, devices } from "playwright";
import { BASE, admin, check, failed, idle, login, logout, settled, shot, todayDushanbe, userIdByPhone } from "./helpers";

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"], deviceScaleFactor: 2, locale: "tg-TJ" });
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  const clientId = (await userIdByPhone("+992900000001"))!;
  const trainerId = (await userIdByPhone("+992900000002"))!;
  const today = todayDushanbe().iso;
  const { data: tp } = await admin.from("trainer_profiles").select("invite_code").eq("user_id", trainerId).single();

  const cleanup = async () => {
    await admin.from("food_logs").delete().eq("client_id", clientId).eq("eaten_on", today);
    await admin.from("weight_logs").delete().eq("client_id", clientId).eq("log_date", today);
    await admin.from("measurements").delete().eq("client_id", clientId).eq("measured_on", today);
    await admin.from("daily_metrics").delete().eq("client_id", clientId).eq("day", today);
    await admin.from("client_profiles").update({ weekly_goal_pct: null }).eq("user_id", clientId);
  };

  try {
    await cleanup();

    // 1. Пешрафт
    await login(p, "900000001");
    await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/progress`);
    await settled(p);
    const sheet = p.locator("dialog[open]");
    await p.getByRole("button", { name: "Вазн", exact: true }).first().click();
    await sheet.getByLabel("Вазни имрӯза (кг)").fill("абв");
    check(await sheet.getByText("Вазн: рақам нависед, аз 30 то 300 кг").isVisible() && await sheet.getByRole("button", { name: "Нигоҳ доштан" }).isDisabled(),
      "Вазн бо ҳарф қабул намешавад — хатои фаҳмо");
    await sheet.getByLabel("Вазни имрӯза (кг)").fill("88,4");
    await sheet.getByRole("button", { name: "Нигоҳ доштан" }).click();
    await sheet.waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
    const { data: w } = await admin.from("weight_logs").select("weight, by_trainer").eq("client_id", clientId).eq("log_date", today).single();
    check(Number(w?.weight) === 88.4 && w?.by_trainer === false, "Мизоҷ вазнро навишт (88,4 кг, вергул қабул шуд)");
    await p.locator("#m-waist").fill("95");
    await p.getByRole("button", { name: "Андозаҳоро нигоҳ доштан" }).click();
    await p.getByText("Андозаҳо нигоҳ дошта шуданд").waitFor({ timeout: 10000 }).catch(() => {});
    const { data: m } = await admin.from("measurements").select("waist").eq("client_id", clientId).eq("measured_on", today).maybeSingle();
    check(Number(m?.waist) === 95, "Андозаи камар нигоҳ дошта шуд (майдонҳои дигар холӣ — хато нест)");
    await p.locator("#sleep").fill("6,5");
    await p.locator("#sleep").locator("xpath=ancestor::form").getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.waitForTimeout(1500);
    const { data: dm } = await admin.from("daily_metrics").select("sleep_hours, steps").eq("client_id", clientId).eq("day", today).maybeSingle();
    check(Number(dm?.sleep_hours) === 6.5 && dm?.steps == null, "Хоб бе қадамҳо нигоҳ дошта шуд");
    await shot(p, "s4-01-progress");

    // 2. Хӯрок
    await p.goto(`${BASE}/food`);
    await settled(p);
    check(await p.getByText("Норми рӯз:").isVisible(), "Норми калорияи рӯз нишон дода мешавад");
    // «Иваз кардан»: се таом, «Таомҳои дигар» — се таоми дигар, баъд ба хӯроки аввала
    const lunch = p.locator("#lunch"), dish = lunch.getByRole("heading", { level: 3 }), was = await dish.innerText();
    const offers = () => p.locator("#swap-lunch li .font-semibold > span:first-child").allInnerTexts();
    await lunch.getByRole("button", { name: "Иваз кардан" }).click();
    const first = await offers();
    await p.getByRole("button", { name: "Таомҳои дигар" }).click();
    const second = await offers();
    check(first.length === 3 && second.length === 3 && !second.some((x) => first.includes(x)), `Боз се таоми дигар: ${second.join(", ")}`);
    await shot(p, "s3-00-swap");
    await p.locator("#swap-lunch li button").first().click();
    await lunch.getByRole("heading", { name: second[0], exact: true }).waitFor({ timeout: 10000 }).catch(() => {});
    await lunch.getByText("Таркиб ва тарзи пухтан").click();
    check(await dish.innerText() === second[0] && await lunch.locator("ol li").count() >= 2, `Дар меню акнун «${second[0]}» бо тарзи пухтан`);
    await lunch.getByRole("button", { name: "Хӯроки аввалаи меню" }).click();
    await lunch.getByRole("heading", { name: was, exact: true }).waitFor({ timeout: 10000 }).catch(() => {});
    check(await dish.innerText() === was, "Хӯроки аввалаи меню баргашт");
    await p.getByRole("button", { name: /Аз меню хӯрдам/ }).first().click();
    await p.getByText("Аз меню сабт шуд").first().waitFor({ timeout: 10000 }).catch(() => {});
    const { data: menuRows } = await admin.from("food_logs").select("kcal, grams, from_menu, food:foods(kcal_100)")
      .eq("client_id", clientId).eq("eaten_on", today).eq("meal", "breakfast");
    check((menuRows ?? []).length > 0 && menuRows!.every((r) => r.from_menu), "«Аз меню хӯрдам» наҳориро навишт");
    check((menuRows ?? []).every((r) => Math.abs(Number(r.kcal) - Number((r.food as { kcal_100: number }).kcal_100) * Number(r.grams) / 100) < 1),
      "Калория дар сервер аз база ҳисоб шуд");
    await p.locator('section[aria-labelledby="meal-snack"] summary', { hasText: "Чизи дигар хӯрдам" }).click();
    await p.locator("#q-snack").fill("себ");
    await p.locator("ul button", { hasText: "Себ" }).first().click();
    await p.getByRole("button", { name: /Илова кардан · \d+ ккал/ }).click();
    await p.getByText("Илова шуд").first().waitFor({ timeout: 10000 }).catch(() => {});
    const { data: apple } = await admin.from("food_logs").select("kcal, grams").eq("client_id", clientId).eq("eaten_on", today).eq("meal", "snack").maybeSingle();
    check(Number(apple?.grams) === 180 && Number(apple?.kcal) === 93.6, "Себ, порсияи миёна: 180 г = 93,6 ккал");
    await p.locator('section[aria-labelledby="meal-dinner"] summary', { hasText: "Чизи дигар хӯрдам" }).click();
    await p.locator('section[aria-labelledby="meal-dinner"]').getByRole("tab", { name: "Бо дасти худ" }).click();
    await p.locator("#n-dinner").fill("Кабоби гӯшт");
    await p.locator("#n-dinner").locator("xpath=ancestor::form").getByRole("button", { name: "Илова кардан" }).click();
    await p.getByText("Калория: рақам нависед").waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Калория: рақам нависед").isVisible(), "Хӯроки дастӣ бе калория қабул намешавад");
    await shot(p, "s3-01-food");
    await logout(p);

    // 3. «Тренери ман»
    await admin.from("trainer_clients").update({ status: "ended" }).eq("client_id", clientId).in("status", ["pending", "active"]);
    await login(p, "900000001");
    await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/profile/trainer`);
    await settled(p);
    await p.locator("#tcode").fill("ZZZZZZ");
    await p.getByRole("button", { name: "Ёфтан" }).click();
    await p.getByText("Бо ин рамз тренер ёфт нашуд").waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Бо ин рамз тренер ёфт нашуд").isVisible(), "Рамзи нодуруст — хатои фаҳмо");
    await p.locator("#tcode").fill(tp!.invite_code.toLowerCase());
    await p.getByRole("button", { name: "Ёфтан" }).click();
    await p.getByRole("button", { name: "Дархост" }).first().click();
    await p.getByText("Дархост фиристода шуд").first().waitFor({ timeout: 10000 }).catch(() => {});
    const { data: link } = await admin.from("trainer_clients").select("status").eq("client_id", clientId).in("status", ["pending", "active"]).maybeSingle();
    check(link?.status === "pending", "Дархост ба тренер фиристода шуд");
    await shot(p, "s5-01-client-request");
    await logout(p);

    // 4. Тренер
    await login(p, "900000002");
    await p.waitForURL(`${BASE}/trainer`);
    await settled(p);
    check(await p.getByText("Дархостҳои нав").isVisible(), "Тренер дархостро мебинад");
    await p.getByRole("button", { name: "Қабул" }).first().click();
    await p.getByText("Дархостҳои нав").waitFor({ state: "detached", timeout: 10000 }).catch(() => {});
    const { data: link2 } = await admin.from("trainer_clients").select("status").eq("client_id", clientId).in("status", ["pending", "active"]).maybeSingle();
    check(link2?.status === "active", "Тренер мизоҷро қабул кард");
    await p.goto(`${BASE}/trainer/clients/${clientId}`);
    await settled(p);
    await p.locator("#tkg").fill("88");
    await p.getByRole("button", { name: "Нигоҳ доштан" }).first().click();
    await p.getByText("Вазн нигоҳ дошта шуд").waitFor({ timeout: 10000 }).catch(() => {});
    await idle(p);
    const { data: tw } = await admin.from("effective_weights").select("weight, by_trainer").eq("client_id", clientId).eq("log_date", today).single();
    check(Number(tw?.weight) === 88 && tw?.by_trainer === true, "Вазни тренер асосӣ ҳисоб мешавад");
    const pct = await p.locator("#pct option").nth(1).getAttribute("value");
    await p.locator("#pct").selectOption(pct!);
    await p.getByRole("button", { name: "Нигоҳ доштан" }).nth(1).click();
    await p.getByText("Норми калория ва барнома худкор аз нав ҳисоб мешаванд").waitFor({ timeout: 10000 }).catch(() => {});
    await idle(p);
    const { data: cp } = await admin.from("client_profiles").select("weekly_goal_pct").eq("user_id", clientId).single();
    check(Number(cp?.weekly_goal_pct) === Number(pct), `Тренер суръати камшавиро ${pct}% гузошт`);
    await p.getByRole("button", { name: "Шарҳ навиштан" }).first().click();
    await p.getByRole("button", { name: "Офарин!" }).click();
    await p.getByRole("button", { name: "Шарҳро фиристодан" }).click();
    // «Офарин!» дар тугмаи тайёр ҳам ҳаст, пас худи шарҳи сабтшударо интизор мешавем
    const note = p.locator("li p", { hasText: "Офарин!" }).first();
    await p.getByText("Шарҳ нигоҳ дошта шуд").waitFor({ timeout: 10000 }).catch(() => {});
    await note.waitFor({ timeout: 10000 }).catch(() => {});
    check(await note.isVisible() && await p.getByText("Шарҳ нигоҳ дошта шуд").isVisible(), "Тренер ба хӯрок шарҳ навишт, паёми тасдиқ ҳаст");
    await shot(p, "s5-02-trainer-client");
    // Хӯроки вазнинро ба мизоҷ фиристодан мумкин нест
    await p.locator("button[aria-expanded]").filter({ hasText: "нисфирӯзӣ" }).first().click();
    await p.getByRole("tab", { name: "Хӯроки дигар" }).click();
    await p.locator("#sg-n").fill("Оши палав");
    await p.locator("#sg-cg").fill("350");
    await p.locator("#sg-k").fill("700");
    check(await p.getByText("Хӯроки вазнин").first().isVisible() && await p.getByRole("button", { name: "Ба мизоҷ фиристодан" }).isDisabled(),
      "Тренер: оши палав — огоҳии сурх, фиристодан баста");
    await shot(p, "s5-03-trainer-heavy");
    // loading.tsx ҷавобро ҷараён медиҳад, бинобар ин саҳифаи «ёфт нашуд»-ро аз рӯи матн месанҷем
    await p.goto(`${BASE}/trainer/clients/00000000-0000-0000-0000-000000000000`);
    await p.getByText("Саҳифа ёфт нашуд").first().waitFor({ timeout: 10000 }).catch(() => {});
    check(await p.getByText("Саҳифа ёфт нашуд").first().isVisible(), "Тренер мизоҷи бегонаро намебинад («ёфт нашуд»)");
    await logout(p);

    // 5. Мизоҷ шарҳро мебинад
    await login(p, "900000001");
    await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/food`);
    await settled(p);
    check(await p.getByText(/Тренер: ?Офарин!/).first().isVisible(), "Мизоҷ шарҳи тренерро мебинад");
    await logout(p);
    check(errors.length === 0, `Хатои JavaScript нест${errors.length ? `: ${errors[0]}` : ""}`);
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
