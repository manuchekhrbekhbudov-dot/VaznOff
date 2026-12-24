// Расми линки сайт (Telegram, WhatsApp): src/app/opengraph-image.jpg, 1200×630.
// Аз худи саҳифаи асосӣ сохта мешавад (ҳамон логотип, шрифт ва одамча). Сайт бояд дар localhost:3000 кор кунад:
//   NODE_PATH=$(npm root -g) node scripts/og-image.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await p.goto(process.env.APP_URL ?? "http://localhost:3000/");
await p.waitForTimeout(1500);
await p.evaluate(() => {
  const logo = document.querySelector('header [aria-label="VaznOff"]').cloneNode(true);
  // бо қолаби худаш (рангҳои контур аз .land-figure меоянд), дар ҳолати аввали машқ
  const stage = document.querySelector(".land-stage").cloneNode(false);
  const figure = document.querySelector(".land-figure"); const fig = figure.cloneNode(true);
  const box = figure.querySelector("svg").getBoundingClientRect();
  const title = document.querySelector(".land-title").textContent;
  const o = document.createElement("div");
  o.style.cssText = "position:fixed;inset:0;background:#f4f7f3;overflow:hidden;z-index:9999";
  o.innerHTML = `<div id="l" style="position:absolute;left:64px;top:52px;transform-origin:0 0;transform:scale(1.75)"></div>
    <div class="land-title" style="position:absolute;left:64px;top:172px;width:660px;font-size:74px;line-height:1.08;max-width:none">${title}</div>
    <div style="position:absolute;left:64px;top:440px;font-size:31px;line-height:1.35;color:#3f4f45">Барои мардон ва занони Тоҷикистон,<br>дар зал ё хона</div>
    <div style="position:absolute;left:64px;right:64px;top:572px;height:6px;border-radius:3px;background:linear-gradient(90deg,#16A34A 55%,#b9c6bb 55%)"></div>
    <div id="m" style="position:absolute;right:-90px;top:4px"></div>`;
  document.body.append(o);
  o.querySelector("#l").append(logo);
  const h = 590;
  stage.style.cssText = `padding:0;position:static;--fig:${h}px`;
  fig.style.cssText = `position:static;transform:none;height:${h}px;width:${(h * box.width) / box.height}px`;
  stage.append(fig); o.querySelector("#m").append(stage);
  document.getAnimations().forEach((a) => { a.pause(); a.currentTime = 0; });
  fig.querySelectorAll("svg").forEach((v) => { v.pauseAnimations?.(); v.setCurrentTime?.(0); });
});
await p.waitForTimeout(300);
await p.screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 88 });
await b.close();
