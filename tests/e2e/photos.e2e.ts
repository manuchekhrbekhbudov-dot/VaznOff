/**
 * Санҷиши браузерии аксҳои шахсӣ: табақ ва «пеш ва баъд».
 * Акси табақро мизоҷ ва тренераш мебинанд, «пеш ва баъд»-ро танҳо худи мизоҷ.
 * Аккаунтҳо: мизоҷ …01, тренер …02, админ …03 (танҳо базаи маҳаллӣ). Дар охир ҳама аксу сабти санҷиш нест мешавад.
 */
import { chromium, devices, type Browser, type Locator } from "playwright";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BASE, admin, check, failed, login, settled, todayDushanbe, userIdByPhone } from "./helpers";

const loaded = (img: Locator) => img.evaluate(async (e: HTMLImageElement) => {
  for (let i = 0; i < 100 && !(e.complete && e.naturalWidth); i++) await new Promise((r) => setTimeout(r, 100));
  return e.naturalWidth > 0;
});

async function main() {
  const browser: Browser = await chromium.launch();
  const phone = { ...devices["Pixel 7"], deviceScaleFactor: 1, locale: "tg-TJ" };
  const ctx = await browser.newContext(phone);
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  const clientId = (await userIdByPhone("+992900000001"))!;
  const trainerId = (await userIdByPhone("+992900000002"))!;
  const today = todayDushanbe().iso;
  const { data: links } = await admin.from("trainer_clients").select("id, status, trainer_id").eq("client_id", clientId).in("status", ["pending", "active"]);
  const file = join(tmpdir(), "vaznoff-photo.png");
  writeFileSync(file, await sharp({ create: { width: 900, height: 1200, channels: 3, background: "#16a34a" } }).png().toBuffer());

  const cleanup = async () => {
    await admin.from("food_logs").delete().eq("client_id", clientId).eq("custom_name", "Санҷиши акс");
    await admin.from("progress_photos").delete().eq("client_id", clientId).eq("taken_on", today);
    for (const b of ["food-photos", "progress-photos"]) {
      const { data } = await admin.storage.from(b).list(clientId);
      const mine = (data ?? []).filter((f) => Date.now() - new Date(f.created_at!).getTime() < 3600000).map((f) => `${clientId}/${f.name}`);
      if (mine.length) await admin.storage.from(b).remove(mine);
    }
  };
  /** Ҳолати ҷавоби суроғаи акс барои корбар (бо cookie-и ӯ) ё меҳмон */
  const statusFor = async (phone9: string | null, urls: string[]) => {
    const c = await browser.newContext(phone);
    if (phone9) {
      const page = await c.newPage();
      await login(page, phone9);
      await page.waitForURL((u) => !u.pathname.startsWith("/login"));
    }
    const out: number[] = [];
    for (const u of urls) out.push((await c.request.get(BASE + u)).status());
    await c.close();
    return out.join();
  };

  try {
    await cleanup();
    if (!links?.some((l) => l.status === "active" && l.trainer_id === trainerId)) {
      await admin.from("trainer_clients").update({ status: "ended" }).eq("client_id", clientId).in("status", ["pending", "active"]);
      await admin.from("trainer_clients").insert({ client_id: clientId, trainer_id: trainerId, status: "active" });
    }
    const { data: log, error } = await admin.from("food_logs")
      .insert({ client_id: clientId, eaten_on: today, meal: "snack", custom_name: "Санҷиши акс", kcal: 100 }).select("id").single();
    if (error) throw error;
    const pathOf = async () => (await admin.from("food_logs").select("photo_path").eq("id", log.id).single()).data?.photo_path as string | null;
    const until = async (ok: () => Promise<boolean>) => { for (let i = 0; i < 60 && !(await ok()); i++) await p.waitForTimeout(150); };

    // 1. Акси табақ
    await login(p, "900000001");
    await p.waitForURL(/\/home/);
    await p.goto(`${BASE}/food`);
    await settled(p);
    const row = p.locator("li", { hasText: "Санҷиши акс" });
    await row.locator("input[type=file]").setInputFiles(file);
    await until(async () => !!(await pathOf()));
    const first = await pathOf();
    check(first?.startsWith(`${clientId}/food-`) && /\.(webp|jpg)$/.test(first), "Акси табақ фишурда ва дар папкаи худи мизоҷ нигоҳ дошта шуд");
    const img = row.getByRole("img", { name: "Акси табақ" });
    await img.waitFor();
    check(await loaded(img), "Мизоҷ акси табақро мебинад");
    // ҳамон файл бори дуюм: браузер танҳо ҳангоми холӣ будани майдон хабар медиҳад
    await row.locator("input[type=file]").setInputFiles(file);
    await until(async () => (await pathOf()) !== first);
    const second = (await pathOf())!;
    check(second !== first, "Ҳамон аксро дубора интихоб кардан мумкин аст");
    const stored = async (path: string) => !!(await admin.storage.from("food-photos").list(clientId)).data?.some((f) => path.endsWith(f.name));
    await until(async () => !(await stored(first!))); // файли кӯҳна баъди навиштани роҳи нав нест мешавад
    check(await stored(second) && !(await stored(first!)), "Акси кӯҳна аз анбор нест шуд");

    const tc = await browser.newContext(phone);
    const tp = await tc.newPage();
    await login(tp, "900000002");
    await tp.waitForURL(`${BASE}/trainer`);
    await tp.goto(`${BASE}/trainer/clients/${clientId}`);
    await settled(tp);
    const day = tp.locator("details:has(img[alt='Акси табақ'])").first();
    if (!(await day.evaluate((d: HTMLDetailsElement) => d.open))) await day.locator("summary").first().click();
    const dish = day.getByRole("img", { name: "Акси табақ" }).first();
    await dish.scrollIntoViewIfNeeded();
    check(await loaded(dish), "Тренер акси табақро дар саҳифаи мизоҷ мебинад");
    await tc.close();

    // 2. «Пеш ва баъд»
    await p.goto(`${BASE}/progress`);
    await settled(p);
    const send = p.getByRole("button", { name: "Аксҳоро бор кардан" });
    const input = p.locator("input[type=file]").first();
    await input.setInputFiles(file);
    await send.click();
    const before = p.getByRole("img", { name: "Акси аввал" });
    await before.waitFor({ timeout: 15000 });
    await before.scrollIntoViewIfNeeded();
    check(await loaded(before), "Мизоҷ акси «пеш ва баъд»-ро мебинад");
    check(await send.isDisabled(), "Баъди бор кардан майдон холӣ шуд");
    await input.setInputFiles(file);
    check(await send.isEnabled(), "Ҳамон аксро боз интихоб кардан мумкин аст");
    const { data: photo } = await admin.from("progress_photos").select("front_path").eq("client_id", clientId).eq("taken_on", today).single();

    // 3. Кӣ мебинад: [табақ, «пеш ва баъд»]
    const urls = [`/api/photo/food-photos/${second}`, `/api/photo/progress-photos/${photo!.front_path}`];
    const [guest, trainer, adm] = await Promise.all([statusFor(null, urls), statusFor("900000002", urls), statusFor("900000003", urls)]);
    check(guest === "404,404", `Меҳмон ҳеҷ аксро намебинад (${guest})`);
    check(trainer === "200,404", `Тренер акси табақро мебинад, «пеш ва баъд»-ро не (${trainer})`);
    check(adm === "404,404", `Админ аксҳои мизоҷро намебинад (${adm})`);
    const own = async (u: string) => (await ctx.request.get(BASE + u)).status();
    check(await own(`/api/photo/exercise-media/${second}`) === 404 && await own(`/api/photo/food-photos/${clientId}/..%2F..%2Fx.webp`) === 404, "Анбори дигар ва роҳи нодуруст: 404");

    // 4. Нест кардан
    await p.locator("figure", { has: before }).getByRole("button", { name: /Нест кардан/ }).click();
    await before.waitFor({ state: "detached", timeout: 15000 });
    check(await own(urls[1]) === 404, "Акси нестшуда дигар кушода намешавад");
    await p.goto(`${BASE}/food`);
    await settled(p);
    await row.getByRole("button", { name: "Нест кардан" }).click();
    await row.waitFor({ state: "detached", timeout: 15000 });
    check(await own(urls[0]) === 404, "Сабти хӯрок бо аксаш нест шуд");
    check(!errors.length, `Хатои JS нест ${errors.join(" | ")}`);
  } finally {
    await cleanup();
    await browser.close();
  }
  const f = failed();
  console.log(f === 0 ? "\nҲамаи санҷишҳо гузаштанд ✅" : `\n${f} санҷиш нагузашт ❌`);
  process.exit(f === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
