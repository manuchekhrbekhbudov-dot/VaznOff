/**
 * Санҷиши браузерӣ: менюи поён бо ангушт. Пахш, кашидан, бекор кардан, «ҳаракати кам», калиди ноаёни iPhone.
 * Ламсҳо воқеианд (CDP). Худи ларзишро дар компютер санҷидан мумкин нест: танҳо телефони воқеӣ.
 */
import { chromium, devices, type BrowserContextOptions } from "playwright";
import { BASE, check, failed, login } from "./helpers";

type Pt = { x: number; y: number };

async function main() {
  const browser = await chromium.launch();
  const errors: string[] = [];
  const start = async (o: BrowserContextOptions = {}, init?: string) => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: "tg-TJ", ...o });
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    await login(p, "900000001");
    await p.waitForURL(/\/home/);
    await p.waitForTimeout(1200);
    const cdp = await ctx.newCDPSession(p);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: Pt) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
    const tabs = await p.$$eval(".tabbar ul a", (as) => as.map((a) => { const r = a.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
    const lens = () => p.locator(".tabbar-drop").evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, h: r.height }; });
    const tap = async (i: number, ms = 50) => { await touch("touchStart", tabs[i]); await p.waitForTimeout(ms); await touch("touchEnd"); };
    const drag = async (path: Pt[], held?: () => Promise<void>) => {
      await touch("touchStart", path[0]);
      for (let i = 1; i < path.length; i++) for (let k = 1; k <= 12; k++) {
        await touch("touchMove", { x: path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 12, y: path[i - 1].y + ((path[i].y - path[i - 1].y) * k) / 12 });
        await p.waitForTimeout(12);
      }
      await p.waitForTimeout(220);
      await held?.();
      await touch("touchEnd");
    };
    const at = async (path: string) => { const ok = await p.waitForURL((u) => u.pathname === path, { timeout: 8000 }).then(() => true, () => false); await p.waitForTimeout(700); return ok; };
    const stays = async (path: string) => { await p.waitForTimeout(700); return new URL(p.url()).pathname === path; };
    return { p, tabs, lens, tap, drag, at, stays, close: () => ctx.close() };
  };

  try {
    {
      const m = await start(), t = m.tabs;
      await m.tap(3);
      check(await m.at("/progress"), "Пахши оддӣ саҳифаро мекушояд");
      await m.drag([t[3], t[0]], async () => {
        const l = await m.lens();
        check(Math.abs(l.x - t[0].x) < 5 && l.h > 64, "Ҳангоми кашидан линза зери ангушт аст ва калон шудааст");
        check(new URL(m.p.url()).pathname === "/progress", "То раҳо накунед, саҳифа иваз намешавад");
      });
      check(await m.at("/home"), "Дар кадом тугма раҳо кунед, ҳамон кушода мешавад");
      await m.drag([t[0], t[4], t[0]]);
      check(await m.stays("/home"), "Рафту баргашт: ҳеҷ чиз кушода нашуд");
      await m.drag([t[0], t[2], { x: t[2].x, y: t[2].y - 300 }]);
      check(await m.stays("/home"), "Ангушт аз меню дур рафт: бекор шуд");
      await m.tap(4, 600);
      check(await m.at("/profile"), "Доштани тугма ҳам онро мекушояд");
      const y = await m.p.evaluate(() => scrollY);
      await m.drag([t[2], { x: t[2].x + 3, y: t[2].y - 260 }]);
      check(await m.stays("/profile") && (await m.p.evaluate(() => scrollY)) > y + 60, "Ҳаракати амудӣ саҳифаро мебарад, на менюро");
      await m.p.locator(".tabbar ul a").nth(1).focus();
      await m.p.keyboard.press("Enter");
      check(await m.at("/workout"), "Клавиатура кор мекунад");
      await m.close();
    }
    {
      const m = await start({ reducedMotion: "reduce" }), t = m.tabs;
      await m.drag([t[0], t[2]], async () => { const l = await m.lens(); check(Math.abs(l.x - t[2].x) < 4 && l.h < 58, "«Ҳаракати кам»: линза бе фанар ва бе калоншавӣ меравад"); });
      check(await m.at("/food"), "«Ҳаракати кам»: кашидан кор мекунад");
      await m.close();
    }
    {
      // Chromium калиди iPhone-ро намешиносад: танҳо мантиқи навигатсия санҷида мешавад
      const m = await start({ ...devices["iPhone 15"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 },
        "Object.defineProperty(HTMLInputElement.prototype,'switch',{get(){return this.hasAttribute('switch')},configurable:true});"), t = m.tabs;
      check(await m.p.evaluate((q) => !!document.elementFromPoint(q.x, q.y)?.closest(".tabbar-pad[aria-hidden]"), t[1]), "iPhone: калиди ларзиш болои меню аст, вале хонандаи экран онро намебинад");
      await m.tap(2);
      check(await m.at("/food"), "iPhone: пахши оддӣ");
      const n = await m.p.evaluate(() => history.length);
      await m.drag([t[2], t[4]]);
      check(await m.at("/profile"), "iPhone: кашидан");
      check((await m.p.evaluate(() => history.length)) === n + 1, "iPhone: саҳифа танҳо як бор кушода шуд");
      await m.close();
    }
    check(errors.length === 0, `Бе хатои JavaScript (${errors.slice(0, 2).join(" | ") || "0"})`);
  } finally {
    await browser.close();
  }
  if (failed()) { console.error(`Ноком: ${failed()}`); process.exit(1); }
}
main().catch((e) => { console.error(e); process.exit(1); });
