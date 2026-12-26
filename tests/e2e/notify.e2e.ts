/**
 * Санҷиши браузерӣ: хабар ба худи телефон (Web Push), расми натиҷа ва акси хӯрок аз рӯйхати админ.
 * Хидмати push-и Google/Apple дар ин ҷо қалбакӣ аст (порти 8097): он паёмро мисли телефон мекушояд.
 * Сервер бояд бо PUSH_TEST_ORIGIN=http://127.0.0.1:8097 кор кунад.
 */
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { Client } from "pg";
import { chromium, devices, type BrowserContext, type Locator, type Page } from "playwright";
import { siteUrl } from "../../src/lib/site";
import { BASE, admin, check, day, failed, login, logout, makeClient, settled, shot, unfold } from "./helpers";

const ORIGIN = "http://127.0.0.1:8097";
const device = createECDH("prime256v1");
device.generateKeys();
const auth = randomBytes(16), p256dh = device.getPublicKey();
type Got = { url: string; ttl: string; m: { title: string; body: string; path: string } };
const got: Got[] = [];
const gone = new Set<string>();

function decrypt(b: Buffer) {
  const salt = b.subarray(0, 16), srv = b.subarray(21, 86), data = b.subarray(86);
  const h = (ikm: Buffer, s: Buffer, info: string | Buffer, n: number) => Buffer.from(hkdfSync("sha256", ikm, s, info, n));
  const ikm = h(device.computeSecret(srv), auth, Buffer.concat([Buffer.from("WebPush: info\0"), p256dh, srv]), 32);
  const d = createDecipheriv("aes-128-gcm", h(ikm, salt, "Content-Encoding: aes128gcm\0", 16), h(ikm, salt, "Content-Encoding: nonce\0", 12));
  d.setAuthTag(data.subarray(-16));
  return JSON.parse(Buffer.concat([d.update(data.subarray(0, -16)), d.final()]).subarray(0, -1).toString());
}
const service = createServer((q, r) => {
  const parts: Buffer[] = [];
  q.on("data", (x) => parts.push(x));
  q.on("end", () => {
    if (!gone.has(q.url!)) got.push({ url: q.url!, ttl: String(q.headers.ttl), m: decrypt(Buffer.concat(parts)) });
    r.statusCode = gone.has(q.url!) ? 410 : 201;
    r.end();
  });
});

/** Браузери санҷишӣ ба Google пайваст намешавад: танҳо худи обуна иваз карда мешавад, дигар ҳама чиз воқеӣ аст */
const fakeSubscribe = (ctx: BrowserContext, url: string) => ctx.addInitScript(`{
  const url = ${JSON.stringify(url)}, keys = ${JSON.stringify({ p256dh: p256dh.toString("base64url"), auth: auth.toString("base64url") })};
  const make = () => ({
    endpoint: url, options: { applicationServerKey: Uint8Array.from(JSON.parse(localStorage.getItem("e2e-push"))).buffer },
    toJSON: () => ({ endpoint: url, keys }), unsubscribe: async () => { localStorage.removeItem("e2e-push"); return true; },
  });
  PushManager.prototype.getSubscription = async () => (localStorage.getItem("e2e-push") ? make() : null);
  PushManager.prototype.subscribe = async (o) => { localStorage.setItem("e2e-push", JSON.stringify([...o.applicationServerKey])); return make(); };
}`);

const visit = async (p: Page, path: string) => { await p.goto(BASE + path); await settled(p); };
const devicesOf = async (id: string) => (await admin.from("push_subscriptions").select("id", { count: "exact", head: true }).eq("user_id", id)).count;

async function main() {
  await new Promise<void>((ok) => service.listen(8097, "127.0.0.1", ok));
  const db = new Client({ connectionString: process.env.TEST_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres" });
  await db.connect();
  const secret = (await db.query("select decrypted_secret as s from vault.decrypted_secrets where name = 'vaznoff_cron_secret'")).rows[0].s;
  const tick = async () => (await fetch(`${BASE}/api/cron/tick`, { method: "POST", headers: { "x-cron-secret": secret } })).json();
  // headless shell хабарро ҳамеша манъ мекунад, браузери пурра не
  const browser = await chromium.launch({ channel: "chromium" });
  const phone = { ...devices["Pixel 7"], deviceScaleFactor: 1, locale: "tg-TJ" };
  const errors: string[] = [];
  const made: string[] = [];
  const conf = {
    get: async (key: string) => (await admin.from("app_config").select("value").eq("key", key).maybeSingle()).data?.value ?? null,
    set: async (key: string, value: string) => { await admin.from("app_config").upsert({ key, value }).throwOnError(); },
  };
  const home = await conf.get("site_url");
  const watch = (p: Page) => { p.on("pageerror", (e) => errors.push(String(e))); return p; };
  try {
    const c = await makeClient("Ҷовид Каримов", 56, 98, [[-49, 97.4], [-35, 96], [-21, 94.8], [-7, 93.6], [0, 93]]);
    made.push(c.id);
    await admin.from("workouts").insert(Array.from({ length: 24 }, (_, i) => ({ client_id: c.id, workout_date: day(-55 + i * 2), status: "done" as const })));
    const ctx = await browser.newContext(phone);
    await fakeSubscribe(ctx, `${ORIGIN}/send/a`);
    await ctx.grantPermissions(["notifications"], { origin: BASE });
    ctx.setDefaultTimeout(12000);
    const p = watch(await ctx.newPage());
    await login(p, c.phone9);
    await p.waitForURL(/\/home/);

    // 1. Фаъол кардан дар Профил
    await visit(p, "/profile");
    await unfold(p, "push");
    const on = p.getByRole("button", { name: "Хабарро фаъол кардан" });
    await on.click();
    await p.getByText("Хабар ба телефон фаъол шуд").waitFor({ timeout: 15000 });
    check(got.length === 1 && got[0].m.title.startsWith("Тайёр!"), "Фаъол шуд ва паёми санҷишӣ ба телефон омад");
    check((await devicesOf(c.id)) === 1, "Телефон дар база сабт шуд");
    await shot(p, "push-on");
    await visit(p, "/profile");
    await unfold(p, "push");
    check(await p.getByText("Хабар ба ин телефон меояд.").waitFor({ timeout: 10000 }).then(() => true, () => false), "Баъди аз нав кушодан ҳолат «фаъол» мемонад");

    // 2. Хабари нав бо cron мерасад, як бор
    await admin.from("notifications").insert({ user_id: c.id, kind: "workout_reminder", title: "Тренировка баъд аз 30 дақиқа ⏰", body: "Имрӯз соати 18:00", data: { path: "/workout" } });
    const r1 = await tick(), r2 = await tick();
    const mine = got.filter((g) => g.m.title.startsWith("Тренировка баъд"));
    check(mine.length === 1 && mine[0].m.path === "/workout" && mine[0].ttl === "1800", `Хабар ба телефон расид ва такрор нашуд (${r1.pushed}, ${r2.pushed})`);
    // Тик дер монд: «баъд аз 30 дақиқа»-и кӯҳна намеравад, паёми муҳими ҳамон вақт меравад
    const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
    await admin.from("push_subscriptions").update({ created_at: ago(120) }).eq("user_id", c.id);
    await admin.from("notifications").insert([
      { user_id: c.id, kind: "workout_reminder", title: "Ёдраскунии кӯҳна", body: "x", created_at: ago(45) },
      { user_id: c.id, kind: "stage_up", title: "Паёми ҳамон вақт", body: "x", created_at: ago(45) },
    ]);
    await tick();
    check(!got.some((g) => g.m.title === "Ёдраскунии кӯҳна") && got.filter((g) => g.m.title === "Паёми ҳамон вақт").length === 1, "Ёдраскунии тренировкае, ки вақташ гузашт, фиристода намешавад");

    // 3. Service worker-и ҳақиқӣ хабарро нишон медиҳад
    const cdp = await ctx.newCDPSession(p);
    let reg = "";
    cdp.on("ServiceWorker.workerRegistrationUpdated", (e) => { reg = e.registrations.find((x) => x.scopeURL.startsWith(BASE))?.registrationId ?? reg; });
    await cdp.send("ServiceWorker.enable");
    await p.waitForTimeout(500);
    await cdp.send("ServiceWorker.deliverPushMessage", { origin: BASE, registrationId: reg, data: JSON.stringify({ title: "Ҷамъбасти ҳафта", body: "Вазн 0,6 кг кам шуд.", path: "/progress", tag: "weekly_summary" }) });
    await p.waitForTimeout(700);
    const shown = await p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => ({ t: n.title, b: n.body, d: n.data, i: n.icon, g: n.badge })));
    check(shown.length === 1 && shown[0].t === "Ҷамъбасти ҳафта" && shown[0].d.path === "/progress", "Телефон хабарро нишон медиҳад");
    for (const u of [shown[0]?.i, shown[0]?.g]) check(!!u && (await fetch(u)).ok, `Расми хабар ҳаст: ${u?.split("/").pop()}`);

    // 4. Расми натиҷа: бе вазн, бо вазн, фиристодан ва нигоҳ доштан
    await visit(p, "/progress");
    await p.evaluate(() => {
      const w = window as unknown as { sent: { text: string; type: string; size: number } };
      navigator.canShare = () => true;
      navigator.share = async (d) => { w.sent = { text: d!.text!, type: d!.files![0].type, size: d!.files![0].size }; };
    });
    const canvas = p.locator("dialog[open] canvas");
    const ink = () => canvas.evaluate((e) => { const x = e as HTMLCanvasElement; return x.width ? x.toDataURL().length : 0; });
    await p.getByRole("button", { name: "Натиҷаро ба дӯстон нишон додан" }).click();
    await p.getByRole("button", { name: "Фиристодан" }).waitFor({ timeout: 10000 });
    const before = await ink();
    await shot(p, "share-card");
    await p.getByLabel("Вазни аввал ва ҳозираро ҳам нишон додан").check();
    await p.waitForTimeout(500);
    check(before > 10000 && (await ink()) !== before, "Расм сохта мешавад, вазн танҳо бо иҷозат илова мешавад");
    await p.getByRole("button", { name: "Фиристодан" }).click();
    const sent = await p.evaluate(() => (window as unknown as { sent: { text: string; type: string; size: number } }).sent);
    check(sent?.type === "image/png" && sent.size > 10000 && sent.text === `Ман бо VaznOff 5 кг кам кардам. ${siteUrl()}`, `Ба дӯстон меравад: ${sent?.text}`);
    const [file] = await Promise.all([p.waitForEvent("download"), p.getByRole("link", { name: "Расмро нигоҳ доштан" }).click()]);
    check(file.suggestedFilename() === "vaznoff.png", "Расм дар телефон нигоҳ дошта мешавад");

    // 5. «Баромадан» телефонро аз рӯйхат мебарорад; телефони «мурда» худаш нест мешавад
    await logout(p);
    check((await devicesOf(c.id)) === 0, "Баъди баромадан хабарҳо ба ин телефон намеоянд");
    gone.add("/send/dead");
    await admin.from("push_subscriptions").insert({ user_id: c.id, endpoint: `${ORIGIN}/send/dead`, p256dh: p256dh.toString("base64url"), auth: auth.toString("base64url"), created_at: new Date(Date.now() - 60000).toISOString() });
    await admin.from("notifications").insert({ user_id: c.id, kind: "workout_reminder", title: "Санҷиш", body: "x" });
    await tick();
    check((await devicesOf(c.id)) === 0, "Телефоне, ки барномаро нест кард, аз рӯйхат меравад");

    // 6. iPhone дар Safari: аввал ба экран гузоштан лозим
    const ios = await browser.newContext({ ...devices["iPhone 13"], defaultBrowserType: undefined, deviceScaleFactor: 1 } as object);
    await ios.addInitScript(() => { delete (window as { PushManager?: unknown }).PushManager; });
    const ip = watch(await ios.newPage());
    await login(ip, c.phone9);
    await ip.waitForURL(/\/home/);
    await visit(ip, "/onboarding/telegram");
    check(await ip.getByText("Аввал VaznOff-ро ба экрани iPhone гузоред").waitFor({ timeout: 10000 }).then(() => true, () => false), "Дар iPhone қадамҳо нишон дода мешаванд");
    await shot(ip, "push-ios");

    // 7. Мизоҷи нав: ҳоло натиҷа нест, тугма ҳам нест
    const fresh = await makeClient("Сомон Назаров", 2, 98, [[0, 95]]);
    made.push(fresh.id);
    const np = watch(await (await browser.newContext(phone)).newPage());
    await login(np, fresh.phone9);
    await np.waitForURL(/\/home/);
    await visit(np, "/progress");
    check(!(await np.getByRole("button", { name: "Натиҷаро ба дӯстон нишон додан" }).isVisible()), "−3 кг дар 2 рӯз ба расм намеравад");

    // 8. Админ аксро аз худи рӯйхат мегузорад. Рӯйхати хӯрокҳо дар хотираи сервер аст, бинобар ин ҳама тағйир аз худи сайт
    const ap = watch(await (await browser.newContext(phone)).newPage());
    await login(ap, "900000003");
    await ap.waitForURL(/\/admin/);

    // Домен иваз шуд: ёдраскуниҳо ва ботро админ бо як пахш мегузаронад
    check(await ap.getByText("Ёдраскуниҳо кор мекунанд. Охирин бор:").waitFor({ timeout: 10000 }).then(() => true, () => false), "Админ мебинад, ки ёдраскуниҳо кор мекунанд");
    await conf.set("site_url", "https://suroghai-kuhna.example");
    await visit(ap, "/admin");
    await shot(ap, "admin-move");
    const move = ap.getByRole("button", { name: "Ба ин суроға гузаронидан" });
    await move.click();
    check(await ap.getByText("Тайёр. Ёдраскуниҳо ва бот акнун аз").waitFor({ timeout: 10000 }).then(() => true, () => false) && await conf.get("site_url") === siteUrl(), "Админ ёдраскуниҳоро ба суроғаи нав гузаронд");
    await conf.set("last_tick", ago(60));
    await visit(ap, "/admin");
    check(await ap.getByText("Ёдраскуниҳо истодаанд").isVisible() && await move.count() === 0, "База як соат занг назад: админ огоҳ мешавад");

    await visit(ap, "/admin/foods?f=nophoto");
    const dishRow = async (dish: string) => (await admin.from("foods").select("id, image_url").eq("name_tj", dish).single()).data!;
    /** Акс аз рӯйхати «Бе акс»; пайванди акс аз база */
    const put = async (input: Locator, dish: string) => {
      await input.setInputFiles("public/icons/icon-512.png");
      for (let i = 0; i < 30; i++) { await ap.waitForTimeout(300); const { image_url } = await dishRow(dish); if (image_url) return image_url; }
      return null;
    };
    /** «Аксро нест кардан» дар саҳифаи худи хӯрок: файл ҳам нест мешавад */
    const drop = async (dish: string) => {
      await visit(ap, `/admin/foods/${(await dishRow(dish)).id}`);
      await ap.getByRole("button", { name: "Аксро нест кардан" }).click();
      await ap.getByRole("button", { name: "Аксро нест кардан" }).waitFor({ state: "detached", timeout: 10000 });
      return (await dishRow(dish)).image_url === null;
    };
    const input = ap.locator("main li input[type=file]").first();
    const name = (await input.getAttribute("aria-label"))!.replace("Акс барои ", "");
    await shot(ap, "food-photos");
    const url = await put(input, name);
    check(!!url && (await fetch(url)).ok, `Акс аз рӯйхат гузошта шуд: ${name}`);
    await ap.getByRole("heading", { name: /^Акс дорад: 1 аз/ }).waitFor({ timeout: 10000 }).catch(() => {});
    check(await ap.getByRole("heading", { name: /^Акс дорад: 1 аз/ }).isVisible(), "Ҳисоби аксҳо нав шуд");
    if (url) {
      // 9. Мизоҷ акси админро мебинад, калон мекунад; агар файл набошад, расми кашидашуда меистад
      await visit(np, "/food");
      const zoom = np.locator("#breakfast .fig-zoom-btn");
      const eats = (await zoom.getAttribute("aria-label"))!.replace("Калон кардан: ", "");
      if (eats !== name) {
        await visit(ap, "/admin/foods?f=nophoto");
        check(!!(await put(ap.getByLabel(`Акс барои ${eats}`, { exact: true }), eats)), `Акс барои таоми мизоҷ: ${eats}`);
      }
      await visit(np, "/food");
      check(await np.locator("#breakfast img.dish-photo:not([data-wait])").waitFor({ timeout: 8000 }).then(() => true, () => false), `Мизоҷ акси воқеиро мебинад: ${eats}`);
      await zoom.click();
      const big = np.getByRole("dialog", { name: eats });
      check(await big.getByRole("img", { name: eats }).isVisible() && await big.getByRole("list", { name: "Таркиб" }).isVisible(), "Акс калон кушода шуд, таркиб дар зераш");
      await np.waitForTimeout(700);
      await shot(np, "food-photo-big");
      await np.keyboard.press("Escape");
      await big.waitFor({ state: "detached", timeout: 5000 });
      check(await zoom.evaluate((b) => b === document.activeElement), "Баъди пӯшидан фокус ба ҳамон расм бармегардад");
      await np.route(/\/exercise-media\//, (r) => r.abort());
      await visit(np, "/food");
      check(await np.locator("#breakfast .dish-live .dish-art").waitFor({ timeout: 8000 }).then(() => true, () => false), "Акс бор нашуд: расми кашидашуда ба ҷояш");
      await np.unroute(/\/exercise-media\//);
      check(await drop(eats) && (eats === name || await drop(name)), "Админ аксҳоро нест кард");
      await visit(np, "/food");
      check(await np.locator("#breakfast .dish-live .dish-art").waitFor({ timeout: 8000 }).then(() => true, () => false)
        && await np.locator("#breakfast img.dish-photo").count() === 0, "Баъди нест кардани акс мизоҷ дарҳол расми кашидашударо мебинад");
    }
    check(errors.length === 0, `Хатоҳои JavaScript: ${errors.length ? errors.join(" | ") : "нест"}`);
  } finally {
    if (home) await conf.set("site_url", home);
    for (const id of made) await admin.auth.admin.deleteUser(id);
    await browser.close();
    await db.end();
    service.close();
  }
  console.log(failed() ? `\n${failed()} санҷиш нагузашт` : "\nҲамаи санҷишҳои хабар ва расм гузаштанд");
  process.exit(failed() ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
