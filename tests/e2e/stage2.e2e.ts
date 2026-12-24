/**
 * Санҷиши браузерии Марҳилаи 2 (тренировка) бо мизоҷи санҷишӣ +992 90 000 00 01.
 * Иҷро: npm run build && npm start, баъд: node --env-file=.env.local --import tsx tests/e2e/stage2.e2e.ts
 * Дар охир профил ва тренировкаҳои мизоҷи санҷишӣ ба ҳолати аввал бармегарданд.
 */
import { chromium, devices } from "playwright";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { BASE, admin, check, failed, login, logout, settled, shot, todayDushanbe, userIdByPhone } from "./helpers";

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["Pixel 7"], deviceScaleFactor: 2, locale: "tg-TJ" });
  const p = await ctx.newPage();
  const clientId = (await userIdByPhone("+992900000001"))!;
  const { iso: today, dow } = todayDushanbe();
  const { data: before } = await admin.from("client_profiles").select("*").eq("user_id", clientId).single();

  const reset = async () => {
    await admin.from("workouts").delete().eq("client_id", clientId);
    await admin.from("exercise_weights").delete().eq("client_id", clientId);
    await admin.from("notifications").delete().eq("user_id", clientId);
  };

  try {
    await reset();
    // Имрӯз рӯзи тренировка, марҳилаи 2 (гантел), дар хона бо гантел
    // имрӯз ва ду рӯзи дигар бо фосила (имрӯз, +2, +4)
    const days = [dow, ((dow + 1) % 7) + 1, ((dow + 3) % 7) + 1].sort((a, b) => a - b);
    await admin.from("client_profiles").update({
      training_days: days, stage: 2, stage_started_on: today, level: "beginner",
      train_location: "home", home_equipment: ["dumbbell", "band"], pain_areas: [], health_joint: false,
      health_kidney: false, health_surgery: false,
      weight_test_started_on: null, deload_until: null, deload_offered_on: null, level_offer: null,
    }).eq("user_id", clientId);

    await login(p, "900000001");
    await p.waitForURL(`${BASE}/home`);
    await settled(p);
    check(await p.getByRole("button", { name: "Оғоз кардани тренировка" }).isVisible(), "/home: тренировкаи имрӯз ва тугмаи «Оғоз»");
    check(await p.getByText("Марҳилаи 2 «Асос»").isVisible(), "/home: марҳила нишон дода мешавад");
    await shot(p, "stage2-01-home");

    // Пешнамоиш
    await p.getByRole("link", { name: /Нақшаро дидан/ }).click();
    await p.waitForURL(`${BASE}/workout`);
    await settled(p);
    for (const t of ["Гармкунӣ", "Машқҳо", "Кардио", "Кашиш"]) {
      check(await p.getByText(new RegExp(`^${t} · `)).first().isVisible(), `Қисм: ${t}`);
    }
    const rows = await p.locator("ol li ul li").count();
    check((await p.getByText(/3 × 10–12, гантел \d+ кг/).count()) > 0, "Нақша: сет × такрор ва вазни гантел");
    await p.getByRole("button", { name: "Оғоз кардан" }).click();
    await p.locator("[data-exercise]").first().waitFor();
    check((await p.locator("[data-exercise]").count()) === rows, `Ҳамаи ${rows} машқи нақша дар тренировка ҳастанд`);
    await shot(p, "stage2-02-workout");

    // Гармкунӣ: ҳамаи ҳаракатҳоро мегузаронем
    for (let i = 0; i < 20 && !(await p.locator("article[data-open][data-exercise]").count()); i++) {
      await p.getByRole("button", { name: /^(Гузаштан|Ба машқҳо)$/ }).first().click();
      await p.waitForTimeout(150);
    }
    const card = p.locator("article[data-open][data-exercise]");
    await card.waitFor();
    check(await card.getByRole("img", { name: /^Намунаи машқ: / }).isVisible(), "Машқ одамчаи намуна дорад");
    check(await card.getByText(/Тавсия барои шумо: \d+–\d+ кг/).isVisible(), "Диапазони тавсияшуда дар паҳлӯ");
    const slug = await card.getAttribute("data-exercise");
    // Ҳангоми scroll тугмаи калони давр аз зери панели болоӣ мегузарад, на аз болои он
    const covered = await p.getByRole("button", { name: "Ҳолам бад шуд" }).evaluate(async (b) => {
      const bad: number[] = [];
      for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight; y += 12) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise(requestAnimationFrame);
        const r = b.getBoundingClientRect();
        for (const x of [r.left + 4, r.left + r.width / 2, r.right - 4]) {
          const top = document.elementFromPoint(x, r.top + r.height / 2);
          if (!top || !b.contains(top)) { bad.push(y); break; }
        }
      }
      scrollTo({ top: 0, behavior: "instant" });
      return bad;
    });
    check(!covered.length, `«Ҳолам бад шуд» ҳангоми scroll ҳеҷ гоҳ пӯшида намешавад ${covered.slice(0, 5).join(", ")}`);
    const { data: ex } = await admin.from("exercises").select("id").eq("slug", slug!).single();

    // Вазни хеле вазнин → огоҳӣ ва «Не»
    await card.getByLabel(/Вазн барои/).fill("40");
    await card.getByLabel(/Вазн барои/).blur();
    check(await card.getByText("Ин вазн барои шумо вазнин аст, хатари ҷароҳат ҳаст. Боварӣ доред?").isVisible(), "Огоҳии +20% аз диапазон");
    await card.getByRole("button", { name: "Не", exact: true }).click();
    const startW = Number((await card.getByLabel(/Вазн барои/).inputValue()).replace(",", "."));

    // Давр → истироҳат (таймер худ сар мешавад) → давр
    await card.getByRole("button", { name: "Давраи 1 тамом" }).click();
    await p.waitForTimeout(2200);
    const t = (await card.getByRole("timer").getAttribute("aria-label")) ?? "";
    check(/1:1[0-3]$/.test(t), `Таймери истироҳат кор мекунад (${t})`);
    await shot(p, "stage2-02b-rest");
    await card.getByRole("button", { name: "Гузаштан" }).click();
    await card.getByRole("button", { name: "Давраи 2 тамом" }).click();
    await card.getByRole("button", { name: "Гузаштан" }).click();
    await card.getByRole("button", { name: "Давраи охирин тамом" }).click();

    // «Осон» → вазн +2
    await card.getByRole("button", { name: "Осон" }).click();
    await p.locator(`[data-exercise="${slug}"]`).getByText(/Иҷро шуд/).waitFor();
    const { data: w } = await admin.from("exercise_weights").select("weight_kg").eq("client_id", clientId).eq("exercise_id", ex!.id).single();
    check(Number(w?.weight_kg) === startW + 2, `«Осон» → вазн ${startW} → ${w?.weight_kg} кг (+2, машқи калон)`);

    // Машқи дуюм → «Душвор»
    await card.getByRole("button", { name: "Иҷро кардам" }).click();
    await card.getByRole("button", { name: "Душвор" }).click();
    await p.getByText(/Иҷро шуд: 2 аз/).waitFor();

    // Машқи сеюмро иваз мекунем (аввалин машқе, ки ивазкунанда дорад)
    const oldName = await card.locator("h3").textContent();
    await card.getByRole("button", { name: "Иваз кардан" }).click();
    await card.locator("[data-sub]").first().click();
    await card.getByText(/Ба ҷои «/).waitFor();
    const newName = await card.locator("h3").textContent();
    check(newName !== oldName, `Машқ иваз шуд: ${oldName} → ${newName}`);

    // Кардио — бе савол
    await p.getByRole("button", { name: /^Кушодан: / }).last().click();
    await card.getByRole("button", { name: /Иҷро кардам/ }).first().click();
    await p.getByText(/Иҷро шуд: 3 аз/).waitFor({ timeout: 8000 }).catch(() => {});
    check(await p.getByText(/Иҷро шуд: 3 аз/).isVisible(), "Ҳисоби иҷро: 3 машқ");

    // Тамом → «Хеле»
    await p.getByRole("button", { name: "Тренировка тамом шуд" }).click();
    await p.getByRole("radio", { name: "Хеле" }).click();
    await p.getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.waitForURL(/\/home\?finished=1/);
    await settled(p);
    check(await p.getByText(/[Тт]ренировкаи навбатӣ 20% кӯтоҳтар/).first().isVisible(), "«Хеле хаста» → тренировкаи навбатӣ 20% кӯтоҳтар");
    check(await p.getByText("Тренировкаи имрӯз иҷро шуд").isVisible(), "/home: имрӯз иҷро шуд");
    const { data: done } = await admin.from("workouts").select("status, fatigue").eq("client_id", clientId).eq("workout_date", today).single();
    check(done?.status === "done" && done?.fatigue === "high", "Дар база: done, fatigue=high");
    await shot(p, "stage2-03-home-done");

    // Китобхона ва таърихи вазн
    await p.goto(`${BASE}/exercises/${slug}`);
    await settled(p);
    check(await p.getByText("Вазнҳои шумо").isVisible(), "Саҳифаи машқ: таърихи вазнҳо");
    check(await p.getByRole("img", { name: /^Намунаи машқ: / }).isVisible(), "Саҳифаи машқ: расми намунаи ҳаракат");
    check(await p.getByText(/Видео ҳоло нест — админ илова мекунад/).isVisible(), "Видео холӣ — админ пур мекунад");
    await shot(p, "stage2-04-exercise");
    await p.goto(`${BASE}/exercises?g=legs`);
    await settled(p);
    check((await p.locator("ul li").count()) >= 10, "Китобхона: филтри «Пой»");
    // Менюи поён ҳангоми scroll дар поёни экран мемонад (position: fixed вайрон нашавад)
    await p.mouse.wheel(0, 1500);
    await p.waitForTimeout(400);
    const navBox = await p.locator("nav.tabbar").boundingBox();
    const bar = await p.locator(".tabbar-glass").boundingBox();
    const vh = p.viewportSize()!.height;
    check(navBox && Math.abs(navBox.y + navBox.height - vh) < 2 && bar && bar.y > vh - 100 && bar.y + bar.height <= vh, "Менюи поён ҳангоми scroll намоён");

    // Мизоҷ ба админ роҳ надорад
    await p.goto(`${BASE}/admin/exercises`);
    // саҳифа бо stream меояд: гузариш баъди loading.tsx мешавад
    await p.waitForURL((u) => !u.pathname.startsWith("/admin"), { timeout: 10000 }).catch(() => {});
    check(!p.url().includes("/admin"), "Мизоҷ → /admin/exercises манъ");

    // Рӯзи истироҳат
    await admin.from("client_profiles").update({ training_days: [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== dow).slice(0, 3) }).eq("user_id", clientId);
    await admin.from("workouts").delete().eq("client_id", clientId).eq("workout_date", today);
    await p.goto(`${BASE}/workout`);
    await settled(p);
    check(await p.getByRole("heading", { name: "Имрӯз истироҳат" }).isVisible() || await p.getByText(/роҳгардии тез|Пиёдагардии тез|Велосипедронӣ/).first().isVisible(), "Рӯзи дигар: истироҳати фаъол ё кардио");

    // Ҳафтаи сабук пас аз 2 ҳафта
    await admin.from("client_profiles").update({ created_at: new Date(Date.now() - 20 * 86400000).toISOString() }).eq("user_id", clientId);
    await admin.from("workouts").delete().eq("client_id", clientId);
    await p.goto(`${BASE}/home`);
    await settled(p);
    check(await p.getByText("Хуш омадед! Аз ҳафтаи сабук оғоз кунем?").isVisible(), "Пас аз 2 ҳафта: пешниҳоди ҳафтаи сабук");
    await p.getByRole("button", { name: "Ҳа, ҳафтаи сабук" }).click();
    await p.getByText("Хуш омадед! Аз ҳафтаи сабук оғоз кунем?").waitFor({ state: "detached", timeout: 10000 });
    const { data: dl } = await admin.from("client_profiles").select("deload_until").eq("user_id", clientId).single();
    check(!!dl?.deload_until, "deload_until гузошта шуд");
    await logout(p);

    // Админ: акси машқ
    await login(p, "900000003");
    await p.waitForURL(`${BASE}/admin`);
    await settled(p);
    await p.getByRole("link", { name: /Китобхонаи машқҳо/ }).click();
    await p.waitForURL(`${BASE}/admin/exercises`);
    await settled(p);
    await shot(p, "stage2-05-admin-exercises");
    await p.locator("ul li a").first().click();
    await p.waitForURL(/\/admin\/exercises\/\d+/);
    await settled(p);
    const img = "/tmp/vaznoff-e2e.png";
    writeFileSync(img, await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#16a34a" } }).png().toBuffer());
    await p.locator("#ex-img-file").setInputFiles(img);
    await p.getByText("Акс нигоҳ дошта шуд").waitFor({ timeout: 20000 });
    const exId = Number(p.url().split("/").pop());
    const { data: withImg } = await admin.from("exercises").select("image_url").eq("id", exId).single();
    check(withImg?.image_url?.endsWith(".webp"), "Админ акс бор кард (WebP, фишурда)");
    await shot(p, "stage2-06-admin-exercise");
    await p.getByRole("button", { name: "Нест кардани акс" }).click();
    await p.waitForTimeout(1000);
    const { data: noImg } = await admin.from("exercises").select("image_url").eq("id", exId).single();
    check(noImg?.image_url === null, "Админ аксро нест кард");
    const path = withImg!.image_url!.split("/exercise-media/")[1];
    const { data: left } = await admin.storage.from("exercise-media").list(path.split("/")[0]);
    check(!left?.some((f) => path.endsWith(f.name)), "Файли акс аз захира ҳам нест шуд");
    await logout(p);
  } finally {
    await reset();
    if (before) {
      const { user_id, ...rest } = before;
      await admin.from("client_profiles").update(rest).eq("user_id", user_id);
    }
    await browser.close();
  }
  console.log(failed() === 0 ? "\nҲамаи санҷишҳо гузаштанд ✅" : `\n${failed()} санҷиш нагузашт ❌`);
  process.exit(failed() === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
