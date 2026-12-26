/**
 * Санҷиши браузерӣ: интернети бад. Байни браузер ва сайт прокси меистад, ки пайвастро мебурад, ҷавобро гум мекунад
 * ё саҳифаро дар нима қатъ мекунад. Ҳеҷ чиз набояд ду бор навишта шавад, навишта гум шавад ё тугма мурда монад.
 */
import http, { type IncomingMessage } from "node:http";
import type { Socket } from "node:net";
import { chromium, type BrowserContextOptions, type Page } from "playwright";
import { BASE, TEST_PW, admin, check, failed, userIdByPhone } from "./helpers";

type Mode = "ok" | "off" | "hang" | "lost" | "500" | "old" | "cut";
const PORT = 3019;
const SITE = `http://localhost:${PORT}`;
const isAction = (q: IncomingMessage) => q.method === "POST" && !!q.headers["next-action"];
const isHtml = (q: IncomingMessage) => /text\/html/.test(q.headers.accept ?? "");

/** Прокси: mode то нахустин дархости мувофиқ (once) ё то иваз шудан кор мекунад */
async function badNet() {
  const target = new URL(BASE);
  const st = { mode: "ok" as Mode, once: false, cutAt: 9000, dropFiles: 0, seen: [] as { action: boolean; url: string }[] };
  const dropped = new Map<string, number>();
  const sockets = new Set<Socket>();
  const server = http.createServer((q, a) => {
    const action = isAction(q);
    const url = q.url ?? "/";
    if (!url.startsWith("/_next/") && !url.startsWith("/icons/") && q.method !== "HEAD") st.seen.push({ action, url });
    if (st.dropFiles && /^\/_next\/static\/[^?]+\.(js|css)/.test(url)) {
      const n = (dropped.get(url) ?? 0) + 1;
      dropped.set(url, n);
      if (n <= st.dropFiles) return void q.socket.destroy();
    }
    const fits = { ok: false, off: true, hang: true, lost: action, "500": action, old: action, cut: isHtml(q) }[st.mode];
    const mode: Mode = fits ? st.mode : "ok";
    if (fits && st.once) st.mode = "ok";
    if (mode === "off") return void q.socket.destroy();
    if (mode === "hang") return;
    if (mode === "500") { a.writeHead(500); return void a.end("Internal Server Error"); }
    const up = http.request({ host: target.hostname, port: target.port, method: q.method, path: url, headers: mode === "old" ? { ...q.headers, "next-action": `00${"ab".repeat(20)}` } : q.headers }, (r) => {
      if (mode === "lost") { r.resume(); r.on("end", () => a.socket?.destroy()); return; }
      a.writeHead(r.statusCode ?? 502, r.headers);
      if (mode !== "cut") return void r.pipe(a);
      let left = st.cutAt;
      r.on("data", (d: Buffer) => { if (left <= 0) return; a.write(d.subarray(0, left)); left -= d.length; if (left <= 0) setTimeout(() => a.socket?.destroy(), 80); });
    });
    up.on("error", () => a.socket?.destroy());
    a.on("close", () => up.destroy());
    q.pipe(up);
  });
  server.on("connection", (s) => { sockets.add(s); s.on("close", () => sockets.delete(s)); s.on("error", () => {}); });
  await new Promise<void>((ok) => server.listen(PORT, "127.0.0.1", ok));
  return {
    st, dropped,
    set(mode: Mode, once = false) { st.mode = mode; st.once = once; if (mode === "off") for (const s of sockets) s.destroy(); },
    close() { for (const s of sockets) s.destroy(); server.close(); },
  };
}

/** Ҳамаи тугмаҳо ва майдонҳои саҳифа ба React пайвастанд */
const alive = () => {
  const all = [...document.querySelectorAll("main button, main input:not([type=hidden]), main a")];
  return all.length > 0 && document.readyState === "complete" && !document.querySelector("[data-wait]") && all.every((x) => Object.keys(x).some((k) => k.startsWith("__reactFiber$")));
};

async function main() {
  const net = await badNet();
  const browser = await chromium.launch();
  const errors: string[] = [];
  const open = async (o: BrowserContextOptions = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "tg-TJ", serviceWorkers: "block", ...o });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("dialog", (d) => void d.accept());
    return p;
  };
  const enter = async (p: Page, phone: string, path: string) => {
    await p.goto(`${SITE}/login`);
    await p.locator("#phone").fill(phone);
    await p.locator("#password").fill(TEST_PW);
    await p.getByRole("button", { name: "Ворид шудан" }).click();
    await p.waitForURL(`${SITE}${path}`, { timeout: 20000 });
  };
  const sees = (p: Page, text: string, timeout = 9000) => p.getByText(text).first().waitFor({ timeout }).then(() => true, () => false);
  const on = (p: Page, path: string, h1: string) => p.locator("main h1", { hasText: h1 }).waitFor({ timeout: 15000 }).then(() => new URL(p.url()).pathname === path, () => false);
  const uid = (await userIdByPhone("+992900000001"))!;
  const today = async () => (await admin.from("food_logs").select("created_at").eq("client_id", uid)).data ?? [];
  let newcomer: string | undefined;

  try {
    const p = await open();
    await enter(p, "900000001", "/home");

    // 1. Меню пахш шуд, интернет нест
    await p.waitForFunction(alive);
    net.set("off");
    await p.locator(".tabbar a[href='/food']").click();
    check(await sees(p, "Интернет нест. Вақте баргардад, худаш давом мекунад."), "Бе интернет: сайт сабабро мегӯяд");
    check(p.url().endsWith("/home") && !(await p.getByText("Хатое рух дод").count()), "Саҳифаи пештара ҷояш монд, экрани хато нест");
    net.set("ok");
    check(await on(p, "/food", "Хӯрок"), "Интернет баргашт: саҳифа худаш кушода шуд");

    // 2. Сервер хӯрокро навишт, вале ҷавобаш гум шуд
    await admin.from("food_logs").delete().eq("client_id", uid);
    await p.reload();
    await p.waitForFunction(alive);
    net.st.seen = [];
    net.set("lost", true);
    await p.getByRole("button", { name: /Аз меню хӯрдам/ }).first().click();
    const said = await sees(p, "Офарин! Аз меню сабт шуд");
    const rows = await today();
    check(said && net.st.seen.filter((x) => x.action).length === 2, "Ҷавоб гум шуд: дархост худаш такрор шуд");
    check(rows.length > 0 && new Set(rows.map((r) => r.created_at)).size === 1, "Хӯрок ду бор навишта нашуд");

    // 3. Бозгашт бо меню дар 30 сония бе дархост; амали худи одам саҳифаро нав мекунад
    await p.locator(".tabbar a[href='/progress']").click();
    await on(p, "/progress", "Пешрафт");
    net.st.seen = [];
    await p.locator(".tabbar a[href='/food']").click();
    check(await on(p, "/food", "Хӯрок") && net.st.seen.length === 0, "Бозгашт ба саҳифаи навакак дида: фаврӣ, бе дархост");
    await p.getByRole("button", { name: "Нест кардан" }).first().click();
    await p.waitForFunction(() => !document.querySelector('[aria-busy="true"]'));
    await p.locator(".tabbar a[href='/home']").click();
    await on(p, "/home", "Салом");
    check(net.st.seen.some((x) => x.url.startsWith("/home")), "Баъди амал саҳифаи дигар аз нав хонда мешавад");

    // 4. Хатои сервер ва нусхаи кӯҳнаи сайт
    await p.goto(`${SITE}/progress`);
    await p.waitForFunction(alive);
    const sleep = p.locator("form", { has: p.locator("#sleep") });
    await p.locator("#sleep").fill("7,5");
    net.set("500", true);
    await sleep.getByRole("button").click();
    check(await sees(p, "Сервер ҷавоб надод. Боз кӯшиш кунед.") && (await p.locator("#sleep").inputValue()) === "7,5", "Хатои сервер: паёми фаҳмо, навишта ҷояш монд");
    let loads = 0;
    p.on("load", () => void loads++);
    net.set("old", true);
    await sleep.getByRole("button").click();
    check(await sees(p, "Сайт нав шуд. Саҳифа ҳозир аз нав кушода мешавад."), "Сайт нав нашр шуд: гуфта мешавад");
    await p.waitForTimeout(3500);
    check(loads === 1, "ва саҳифа як бор аз нав кушода мешавад");

    // 5. Ҳар файли сайт бори аввал бор намешавад
    const f = await open({ storageState: await p.context().storageState() });
    net.st.dropFiles = 1;
    await f.goto(`${SITE}/food`, { waitUntil: "commit" });
    check(await f.waitForFunction(alive, undefined, { timeout: 20000 }).then(() => true, () => false) && net.dropped.size > 10, `Ҳамаи файлҳо (${net.dropped.size}) як бор канда шуданд: ҳар тугма кор мекунад`);
    net.st.dropFiles = 0;

    // 6. HTML дар нима канда шуд
    net.set("cut", true);
    await f.goto(`${SITE}/food`, { waitUntil: "commit" }).catch(() => {});
    await f.waitForTimeout(2000);
    const dead = !(await f.evaluate(alive).catch(() => false));
    check(dead && (await f.waitForFunction(alive, undefined, { timeout: 25000 }).then(() => true, () => false)), "Саҳифа дар нима канда шуд: худаш аз нав кушода шуд");
    await f.context().close();

    // 7. Пайваст ҳаст, вале ҷавоб намеояд
    net.set("hang");
    await p.locator(".tabbar a[href='/food']").click();
    await p.waitForTimeout(5000);
    const early = await p.locator(".net-pill").count();
    check(!early && (await sees(p, "Интернет суст аст. Каме сабр кунед…", 6000)), "Ҷавоб 8 сония наомад: «Интернет суст аст»");
    net.set("off");
    net.set("ok");
    check(await on(p, "/food", "Хӯрок"), "Баъди барқарор шудан саҳифа кушода шуд");

    // 8. Саҳифаи офлайн
    const s = await open({ storageState: await p.context().storageState(), serviceWorkers: "allow" });
    await s.goto(`${SITE}/home`);
    await s.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 15000 });
    net.set("off");
    await s.goto(`${SITE}/progress`).catch(() => {});
    check(await sees(s, "Интернет нест ё суст аст"), "Сайт бе интернет кушода шуд: саҳифаи фаҳмо");
    await s.getByRole("button", { name: "Аз нав кӯшиш кардан" }).click();
    check(await sees(s, "Ҳоло ҳам пайваст нашуд."), "Тугмаи «Аз нав кӯшиш кардан» ҷавоб медиҳад");
    net.set("ok");
    check(await on(s, "/progress", "Пешрафт"), "Интернет баргашт: саҳифа худаш кушода шуд");
    await s.context().close();

    // 9. Баромадан ва вуруди корбари дигар: маълумоти кӯҳна дар хотираи телефон намемонад
    await p.goto(`${SITE}/profile`);
    await p.waitForFunction(alive);
    await p.getByRole("button", { name: "Баромадан" }).click();
    await p.waitForURL(`${SITE}/`);
    await enter(p, "900000002", "/trainer");
    await on(p, "/trainer", "");
    check(!(await p.locator(".tabbar a[href='/food']").count()), "Корбари дигар ворид шуд: менюи мизоҷи пештара нест");
    await p.goBack().catch(() => {});
    await p.waitForTimeout(1500);
    check(!(await p.getByText("Салом, Мизоҷи").count()), "Тугмаи «ба қафо»: саҳифаи мизоҷи пештара кушода намешавад");
    await p.context().close();

    // 10. Сабти ном: сервер аккаунт сохт, вале ҷавоб гум шуд
    const n = await open();
    const phone = `93${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
    await n.goto(`${SITE}/signup/trainer`);
    await n.waitForFunction(alive);
    await n.locator("#full_name").fill("Санҷиши Интернет");
    await n.locator("#phone").fill(phone);
    await n.locator("#password").fill(TEST_PW);
    await n.locator("#password2").fill(TEST_PW);
    await n.getByRole("radio", { name: "Мард", exact: true }).click();
    await n.locator("#city").click(); await n.getByRole("option", { name: "Хуҷанд" }).click();
    await n.locator("#exp").fill("3");
    await n.getByRole("checkbox").first().check();
    await n.waitForTimeout(1500);
    net.set("lost", true);
    await n.getByRole("button", { name: "Сабти ном" }).click();
    const into = await n.waitForURL(`${SITE}/onboarding/welcome`, { timeout: 25000 }).then(() => true, () => false);
    newcomer = await userIdByPhone(`+992${phone}`);
    check(into && newcomer, "Сабти ном бо ҷавоби гумшуда: одам ба аккаунташ даромад, на «рақам банд аст»");
    await n.context().close();

    check(errors.length === 0, `Ягон хатои JavaScript нест ${errors.slice(0, 2).join(" | ")}`);
  } finally {
    if (newcomer) await admin.auth.admin.deleteUser(newcomer);
    await browser.close();
    net.close();
  }
  if (failed()) { console.error(`Ноком: ${failed()}`); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
