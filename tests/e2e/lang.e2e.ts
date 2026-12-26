/**
 * Санҷиши браузерӣ: русӣ ва англисӣ. Саҳифа аз лаҳзаи пайдо шуданаш тарҷумашуда аст, ҳатто вақте тугмаҳо ҳанӯз
 * зинда нашудаанд. React матни худро бе хато меёбад, матнҳои навро ҳам тарҷумон мегирад.
 */
import { chromium, type Page } from "playwright";
import { BASE, TEST_PW, admin, check, failed } from "./helpers";

const TJ = /[ӣӯқғҳҷӢӮҚҒҲҶ]/;
/** Матнҳои тоҷикие, ки одам дар экран мебинад (номи одамон translate="no" дорад). nodeValue не, data: он чи дар экран аст */
const tajik = () => {
  const main = document.querySelector("main"), out: string[] = [];
  if (!main || getComputedStyle(main).visibility === "hidden") return out;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    if (!/[ӣӯқғҳҷӢӮҚҒҲҶ]/.test(n.data) || n.parentElement!.closest("script,style,[translate='no']")) continue;
    const r = n.parentElement!.getBoundingClientRect();
    if (r.width && r.height && getComputedStyle(n.parentElement!).visibility !== "hidden") out.push(n.data.trim().slice(0, 60));
  }
  return out;
};
const alive = () => Object.keys(document.querySelector("main h1") ?? {}).some((k) => k.startsWith("__reactFiber$"));
/** Матне, ки дар экран аст */
const h1 = (p: Page) => p.evaluate(() => (document.querySelector("main h1") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim() ?? "");

async function main() {
  const browser = await chromium.launch();
  const errors: string[] = [];
  const open = async (locale: string) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "tg-TJ", serviceWorkers: "block" });
    await ctx.addCookies([{ name: "vz-locale", value: locale, url: BASE }]);
    const p = await ctx.newPage();
    // #418: React матни саҳифаро нашинохт ва онро аз нав сохт
    p.on("pageerror", (e) => errors.push(String(e)));
    p.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) errors.push(m.text()); });
    return p;
  };
  /** Файлҳои JS дер меоянд: одам саҳифаро мебинад, вале React ҳанӯз нест */
  const slowJs = (p: Page, ms: number) => p.route(/_next\/static\/chunks\/.*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, ms)); await r.continue().catch(() => {}); });
  const enter = async (p: Page, phone: string) => {
    await p.goto(`${BASE}/login`);
    await p.locator("#phone").fill(phone);
    await p.locator("#password").fill(TEST_PW);
    await p.locator("form button[type=submit]").click();
    await p.waitForURL(/\/(home|trainer)/);
  };

  try {
    // Меҳмон: пеш аз React ва баъди он
    for (const [locale, title] of [["ru", "Худейте"], ["en", "Lose weight"]] as const) {
      const p = await open(locale);
      await slowJs(p, 2500);
      await p.goto(BASE, { waitUntil: "commit" });
      await p.waitForFunction(() => { const m = document.querySelector("main h1"); return m && getComputedStyle(m).visibility !== "hidden"; });
      const early = { h1: await h1(p), alive: await p.evaluate(alive), tajik: await p.evaluate(tajik) };
      check(early.h1.startsWith(title) && !early.alive && !early.tajik.length, `${locale}: саҳифа пеш аз тугмаҳо тарҷума шудааст («${early.h1.slice(0, 40)}»${early.tajik.length ? `, тоҷикӣ: ${early.tajik.slice(0, 3)}` : ""})`);
      await p.waitForFunction(alive);
      await p.waitForTimeout(900);
      check((await h1(p)) === early.h1 && !(await p.evaluate(tajik)).length, `${locale}: баъди зинда шудани тугмаҳо матн бетағйир монд`);
      check(!(await p.evaluate(() => Object.hasOwn(document.querySelector("main h1")!, "textContent"))), `${locale}: ниқоби матн гирифта шуд`);
      await p.unroute(/_next\/static\/chunks\/.*\.js/);
      await p.locator("header a[href='/login']").click();
      await p.waitForURL(`${BASE}/login`);
      await p.locator("#phone").waitFor();
      check(!TJ.test(await h1(p)) && !(await p.evaluate(tajik)).length, `${locale}: саҳифаи навбатӣ ҳам тарҷумашуда кушода шуд («${await h1(p)}»)`);
      await p.context().close();
    }

    // Саҳифаҳое, ки матнашон дар қисми дуюми луғат аст: тоҷикӣ ҳеҷ гоҳ дида намешавад
    {
      const p = await open("ru");
      await p.exposeFunction("seen", (t: string[]) => { flash.push(...t); });
      const flash: string[] = [];
      await p.addInitScript(`(() => { const tajik = ${tajik}; const look = () => { const t = tajik(); if (t.length) window.seen(t); else requestAnimationFrame(look); }; requestAnimationFrame(look); })()`);
      for (const path of ["/faq", "/terms", "/privacy", "/sources"]) { await p.goto(BASE + path); await p.waitForTimeout(500); }
      check(!flash.length, `ru: саволҳо, шартҳо, махфият ва манбаъҳо бе лаҳзаи тоҷикӣ${flash.length ? ` (${flash.slice(0, 3)})` : ""}`);
      await p.context().close();
    }

    // Мизоҷ: номи машқу хӯрок аз база, матни нав баъди пахш
    {
      const p = await open("en");
      await enter(p, "900000001");
      const { data: ex } = await admin.from("exercises").select("slug, name_alt").eq("active", true).eq("verified", true).order("id").limit(1).single();
      await p.goto(`${BASE}/exercises/${ex!.slug}`);
      const en = ex!.name_alt!.split(" / ")[0]; // номҳо аз база меоянд: бори аввали сервер камтар дертар
      await p.waitForFunction((n) => (document.querySelector("main h1") as HTMLElement | null)?.innerText.trim() === n, en, { timeout: 5000 }).catch(() => {});
      check((await h1(p)) === en, `en: номи машқ аз база ба англисӣ («${await h1(p)}»)`);
      await p.goto(`${BASE}/exercises`);
      await p.locator("main select").first().selectOption("dumbbell");
      await p.waitForURL(/e=dumbbell/);
      await p.waitForTimeout(400);
      check(!(await p.evaluate(tajik)).length, `en: матни нав баъди пахш ҳам тарҷума шуд${(await p.evaluate(tajik)).slice(0, 3)}`);
      await p.context().close();
    }

    // Луғат бори аввал нарасид: саҳифа пинҳон намемонад, баъд худаш тарҷума мешавад
    {
      const p = await open("ru");
      let tries = 0;
      await p.route(/\/lang\/ru\.js/, (r) => (++tries === 1 ? r.abort() : r.continue()));
      const from = Date.now();
      await p.goto(`${BASE}/login`, { waitUntil: "commit" });
      await p.waitForFunction(() => { const m = document.querySelector("main h1"); return m && getComputedStyle(m).visibility !== "hidden"; });
      const shown = Date.now() - from;
      const ok = await p.waitForFunction(() => !/[ӣӯқғҳҷ]/.test(document.querySelector("main")!.innerText), undefined, { timeout: 8000 }).then(() => true, () => false);
      check(shown < 3800 && ok && tries === 2, `Луғат нарасид: саҳифа баъди ${(shown / 1000).toFixed(1)} с намоён, баъд тарҷума шуд`);
      errors.splice(0, errors.length, ...errors.filter((e) => !/ERR_FAILED/.test(e)));
      await p.context().close();
    }

    // Иваз кардани забон дар саҳифа
    {
      const p = await open("tg");
      await p.goto(BASE);
      const tg = await h1(p);
      check(TJ.test(tg) && !(await p.evaluate(() => performance.getEntriesByType("resource").some((e) => /\/lang\//.test(e.name)))), "tg: луғат бор намешавад");
      const choose = async (code: string) => { await p.locator("header button[aria-haspopup]").click(); await p.locator(`[role=menuitemradio][lang=${code}]`).click(); };
      await choose("ru");
      await p.waitForFunction(() => !/[ӣӯқғҳҷ]/.test(document.querySelector("main h1")!.textContent!));
      check((await h1(p)).startsWith("Худейте"), "Тоҷикӣ → русӣ бе аз нав кушодан");
      await choose("en");
      await p.waitForFunction(() => /^Lose/.test((document.querySelector("main h1") as HTMLElement | null)?.innerText ?? ""));
      check(true, "Русӣ → англисӣ");
      await choose("tg");
      await p.waitForFunction((t) => (document.querySelector("main h1") as HTMLElement | null)?.innerText.replace(/\s+/g, " ").trim() === t, tg);
      check(true, "Англисӣ → тоҷикӣ");
      await p.context().close();
    }
    check(!errors.length, `Ягон хатои браузер нест${errors.length ? `: ${errors.slice(0, 3).join(" | ").slice(0, 400)}` : ""}`);
  } finally {
    await browser.close();
  }
  if (failed()) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
