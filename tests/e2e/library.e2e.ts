/**
 * Санҷиши браузерӣ: китобхонаи машқҳо. Ҷустуҷӯ, бахш, асбоб, «ба қафо», одамчаҳои сабук, саҳифаи машқи нав, тағйири админ.
 */
import { chromium, devices } from "playwright";
import { BASE, admin, check, failed, login, settled } from "./helpers";

async function main() {
  const { data: all } = await admin.from("exercises").select("slug, name_tj, equipment, plan_use, category, muscle_group").eq("active", true).eq("verified", true);
  const total = all!.length;
  const browser = await chromium.launch();
  const errors: string[] = [];
  const open = async (phone: string, locale = "tg") => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "tg-TJ" });
    await ctx.addCookies([{ name: "vz-locale", value: locale, url: BASE }]);
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    if (locale === "tg") await login(p, phone);
    else { await p.goto(`${BASE}/login`); await p.locator("#phone").fill(phone); await p.locator("#password").fill("VaznOff-Test-2026"); await p.locator("form button[type=submit]").click(); }
    await p.waitForURL(/\/(home|admin)/);
    return p;
  };
  const rows = (p: Awaited<ReturnType<typeof open>>) => p.locator("main ul.card li a[href^='/exercises/']");
  const heads = (p: Awaited<ReturnType<typeof open>>) => rows(p).locator("b").allInnerTexts();
  /** Суроға дарҳол иваз мешавад, рӯйхат чанд кадр баъд: мисли одам то нав шуданаш интизор мешавем */
  const listed = (p: Awaited<ReturnType<typeof open>>, count: number) =>
    p.waitForFunction((n) => document.querySelectorAll("main ul.card li a[href^='/exercises/']").length === n, count, { timeout: 3000 }).then(() => true, () => false);

  try {
    const p = await open("900000001");
    const res = await p.goto(`${BASE}/exercises`);
    const kb = (await res!.body()).length / 1024;
    await settled(p);
    check(await p.getByText(`${total} машқ бо техника`).isVisible(), `Рӯйхат: ҳамаи ${total} машқ`);
    check(kb < 300 && (await p.evaluate(() => document.querySelectorAll("*").length)) < 5000, `Саҳифа сабук аст (${Math.round(kb)} КБ)`);
    await p.waitForFunction(() => document.querySelectorAll(".lazy-fig > svg").length > 3);
    const drawn = await p.evaluate(() => { const f = [...document.querySelectorAll(".lazy-fig")]; return { near: f.filter((e) => e.getBoundingClientRect().top < innerHeight).every((e) => e.firstElementChild), far: f.filter((e) => e.getBoundingClientRect().top > innerHeight + 900).every((e) => !e.firstElementChild) }; });
    check(drawn.near && drawn.far, "Одамчаҳо танҳо наздики экран кашида мешаванд");
    await p.mouse.wheel(0, 1600);
    await p.waitForTimeout(700);
    check(await p.evaluate(() => [...document.querySelectorAll(".lazy-fig")].filter((e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).every((e) => e.firstElementChild)), "Ҳангоми поён рафтан одамчаҳои нав пайдо мешаванд");

    // Бахш → асбоб → ҷустуҷӯ → машқ → ба қафо
    await p.evaluate(() => scrollTo(0, 0));
    await p.getByRole("link", { name: "Пой", exact: true }).click();
    await p.waitForURL(/\?g=legs/);
    const legs = all!.filter((e) => e.muscle_group === "legs" && ["strength", "core"].includes(e.category));
    check(await listed(p, legs.length), `Бахши «Пой»: ${legs.length} машқ`);
    await p.getByLabel("Асбоб").selectOption("dumbbell");
    check((await listed(p, legs.filter((e) => e.equipment === "dumbbell").length)) && /e=dumbbell/.test(p.url()), "Асбоб «Гантел»: танҳо машқҳои гантел");
    await p.getByLabel("Асбоб").selectOption("");
    const search = p.getByLabel("Ҷустуҷӯи машқ");
    await search.fill("ПЛАНКА");
    await p.waitForURL(/q=/);
    check((await heads(p)).length >= 5 && (await heads(p)).includes("Планка"), "Ҷустуҷӯ «ПЛАНКА»");
    await rows(p).filter({ hasText: "Планкаи паҳлӯ" }).first().click();
    await p.waitForURL(/\/exercises\/side_plank/);
    await p.goBack();
    await p.waitForURL(/\/exercises\?/);
    await rows(p).first().waitFor();
    check((await search.inputValue()) === "ПЛАНКА" && (await heads(p)).includes("Планка"), "«Ба қафо»: ҷустуҷӯ дар ҷояш мемонад");
    await search.fill("приседания");
    await p.waitForTimeout(200);
    const ru = await rows(p).count();
    await search.fill("squat");
    await p.waitForTimeout(200);
    check(ru > 0 && (await rows(p).count()) > 5, "Ҷустуҷӯ бо русӣ ва англисӣ");
    await search.fill("ъъъ");
    check(await p.getByText("Ёфт нашуд. Номи дигар нависед").isVisible(), "Чизе ёфт нашуд: гап фаҳмо аст");
    await p.getByRole("button", { name: "Ҷустуҷӯро тоза кардан" }).click();

    // Гармкунӣ ва кашиш: одамчаи калон
    await p.goto(`${BASE}/exercises?g=warm`);
    await settled(p);
    check((await rows(p).count()) === all!.filter((e) => e.category === "stretch").length, "Гармкунӣ ва кашиш: ҳамаи кашишҳо");
    await p.locator("section").filter({ has: p.getByRole("heading", { name: "Гармкунӣ" }) }).locator("li button").first().click();
    await p.locator("dialog[open] svg").first().waitFor();
    check(true, "Сатри гармкунӣ одамчаро калон мекунад");
    await p.keyboard.press("Escape");

    // Саҳифаи машқи нав: миқдор, манбаъ, бе рақами калорияи хурд
    await p.goto(`${BASE}/exercises/calf_stretch`);
    await settled(p);
    check(await p.getByText("2 × 30 с ҳар тараф").isVisible(), "Кашиш: 2 × 30 сония, ҳар тараф");
    check((await p.getByRole("link", { name: /Mayo Clinic/ }).getAttribute("href"))?.startsWith("https://www.mayoclinic.org/"), "Манбаи техника: пайванд ба Mayo Clinic");
    check(!(await p.locator("main .chip-energy").count()) && await p.getByText("калория қариб намесӯзад").isVisible(), "Кашиш: ба ҷои «≈ 1 ккал» гапи рост");
    check(await p.getByText("Ин машқ иловагӣ аст").isVisible(), "Машқи иловагӣ: ба барнома намедарояд, инро менависем");
    await p.context().close();

    // Русӣ ва англисӣ: номҳо аз base
    const ruP = await open("900000001", "ru");
    await ruP.goto(`${BASE}/exercises?g=balance`);
    await settled(ruP);
    await ruP.waitForTimeout(800);
    const names = await heads(ruP);
    check(names.length >= 10 && names.every((n) => !/[ғӣқӯҳҷ]/i.test(n)), `Русӣ: номи машқҳо тарҷума шудааст (${names[0]})`);
    await ruP.context().close();

    // Админ номро иваз мекунад: рӯйхати мизоҷ дарҳол нав мешавад (хотираи сервер тоза мешавад)
    const a = await open("900000003");
    const { data: ex } = await admin.from("exercises").select("id, name_tj").eq("slug", "calf_stretch").single();
    const rename = async (name: string) => {
      await a.goto(`${BASE}/admin/exercises/${ex!.id}`);
      await settled(a);
      await a.locator("#ex-name").fill(name);
      await a.getByRole("button", { name: /^Нигоҳ доштан/ }).click();
      await a.locator("main").getByRole("status").or(a.locator("main [role=alert]")).first().waitFor({ timeout: 10000 }).catch(() => {});
      await a.waitForTimeout(500);
    };
    try {
      await rename("Кашиши соқ (санҷиш)");
      const { data: now } = await admin.from("exercises").select("name_tj, plan_use, dose_reps, each_side, source_url").eq("id", ex!.id).single();
      check(now!.name_tj === "Кашиши соқ (санҷиш)" && now!.plan_use === "none" && now!.dose_reps === "30 с" && now!.each_side && !!now!.source_url, "Админ номро иваз кард, майдонҳои дигар ҳамонанд");
      await a.goto(`${BASE}/exercises?g=warm`);
      await settled(a);
      check(await a.getByText("Кашиши соқ (санҷиш)").isVisible(), "Рӯйхат дарҳол номи навро нишон медиҳад");
    } finally {
      await rename(ex!.name_tj);
    }
    const { data: back } = await admin.from("exercises").select("name_tj").eq("id", ex!.id).single();
    check(back!.name_tj === ex!.name_tj, "Номи аввала баргашт");
    check(errors.length === 0, `Дар саҳифаҳо хато нест${errors.length ? `: ${errors[0]}` : ""}`);
  } finally {
    await browser.close();
  }
  console.log(failed() ? `\n✗ ${failed()} санҷиш нагузашт` : "\nҲама гузашт");
  process.exit(failed() ? 1 : 0);
}
main();
