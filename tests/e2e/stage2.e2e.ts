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
    await p.getByRole("link", { name: "Аввал нақшаро дидан" }).click();
    await p.waitForURL(`${BASE}/workout`);
    await settled(p);
    for (const t of ["Гармкунӣ", "Машқҳо", "Кардиои сабук", "Кашиш"]) {
      check(await p.getByText(new RegExp(`^${t} · `)).first().isVisible(), `Қисм: ${t}`);
    }
    await p.getByRole("button", { name: "Оғоз кардан" }).click();
    await p.locator("[data-exercise]").first().waitFor();
    const cards = await p.locator("[data-exercise]").count();
    check((await p.getByRole("img", { name: /^Намунаи машқ: / }).count()) === cards, "Ҳар машқ расми намуна дорад");
    await shot(p, "stage2-02-workout");

    // Машқи аввал: Goblet squat бо гантел
    const first = p.locator("[data-exercise]").first();
    const line = await first.locator("p.text-sm").first().textContent();
    check(/3 × 10–12 — гантел \d+ кг — истироҳат 60–90 сония/.test(line ?? ""), `Сатри машқ: «${line}»`);
    check(await first.getByText(/Тавсия барои шумо: \d+–\d+ кг/).isVisible(), "Диапазони тавсияшуда дар паҳлӯ");
    const slug = await first.getAttribute("data-exercise");
    const { data: ex } = await admin.from("exercises").select("id").eq("slug", slug!).single();

    // Вазни хеле вазнин → огоҳӣ ва «Не»
    await first.getByLabel(/Вазн барои/).fill("40");
    await first.getByLabel(/Вазн барои/).blur();
    check(await first.getByText("Ин вазн барои шумо вазнин аст, хатари ҷароҳат ҳаст. Боварӣ доред?").isVisible(), "Огоҳии +20% аз диапазон");
    await first.getByRole("button", { name: "Не", exact: true }).click();

    // Таймери истироҳат
    await first.getByRole("button", { name: "Истироҳат" }).click();
    await p.waitForTimeout(2200);
    const t = (await first.locator(".font-mono").textContent()) ?? "";
    check(/^1:1[0-3]$/.test(t), `Таймери истироҳат кор мекунад (${t})`);

    // «Иҷро кардам» → «Осон» → вазн +2
    const startW = Number((await first.getByLabel(/Вазн барои/).inputValue()));
    await first.getByRole("button", { name: "Иҷро кардам" }).click();
    await first.getByRole("button", { name: "Осон" }).click();
    await p.getByText(/Дафъаи навбатӣ: \d+ кг/).waitFor();
    const { data: w } = await admin.from("exercise_weights").select("weight_kg").eq("client_id", clientId).eq("exercise_id", ex!.id).single();
    check(Number(w?.weight_kg) === startW + 2, `«Осон» → вазн ${startW} → ${w?.weight_kg} кг (+2, машқи калон)`);

    // Машқи дуюм → «Душвор»
    const second = p.locator("[data-exercise]").nth(1);
    await second.getByRole("button", { name: "Иҷро кардам" }).click();
    await second.getByRole("button", { name: "Душвор" }).click();
    await p.waitForTimeout(800);

    // Иваз кардани машқи сеюм
    const third = p.locator("[data-exercise]").nth(2);
    const oldName = await third.locator("p.font-bold").textContent();
    const swap = third.getByRole("button", { name: /Иваз кардан/ });
    if (await swap.count()) {
      await swap.click();
      await third.locator("div.mt-1 button").first().click();
      await p.getByText(/Иваз шуд:/).waitFor();
      await p.locator("[data-exercise]").nth(2).getByText(/Ба ҷои «/).waitFor();
      const newName = await p.locator("[data-exercise]").nth(2).locator("p.font-bold").textContent();
      check(newName !== oldName, `Машқ иваз шуд: ${oldName} → ${newName}`);
    }

    // Кардио — бе савол
    const cardio = p.locator("[data-exercise]").last();
    await cardio.getByRole("button", { name: "Иҷро кардам" }).click();
    await p.waitForTimeout(800);
    check(await p.getByText(/Иҷро шуд: 3 аз/).isVisible(), "Ҳисоби иҷро: 3 машқ");

    // Тамом → «Хеле»
    await p.getByRole("button", { name: "Тренировка тамом шуд" }).click();
    await p.getByRole("radio", { name: "Хеле" }).click();
    await p.getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.waitForURL(/\/home\?finished=1/);
    await settled(p);
    check(await p.getByText(/Тренировкаи навбатӣ 20% кӯтоҳтар/).isVisible(), "«Хеле хаста» → тренировкаи навбатӣ 20% кӯтоҳтар");
    check(await p.getByText("Тренировкаи имрӯз иҷро шуд ✅").isVisible(), "/home: имрӯз иҷро шуд");
    const { data: done } = await admin.from("workouts").select("status, fatigue").eq("client_id", clientId).eq("workout_date", today).single();
    check(done?.status === "done" && done?.fatigue === "high", "Дар база: done, fatigue=high");
    await shot(p, "stage2-03-home-done");

    // Китобхона ва таърихи вазн
    await p.goto(`${BASE}/exercises/${slug}`);
    await settled(p);
    check(await p.getByText("Вазнҳои шумо").isVisible(), "Саҳифаи машқ: таърихи вазнҳо");
    check(await p.getByRole("img", { name: /^Намунаи машқ: / }).isVisible(), "Саҳифаи машқ: расми намунаи ҳаракат");
    check(await p.getByText("Видео ҳоло нест — админ илова мекунад").isVisible(), "Видео холӣ — админ пур мекунад");
    await shot(p, "stage2-04-exercise");
    await p.goto(`${BASE}/exercises?g=legs`);
    await settled(p);
    check((await p.locator("ul li").count()) >= 10, "Китобхона: филтри «Пой»");
    // Менюи поён ҳангоми scroll дар поёни экран мемонад (position: fixed вайрон нашавад)
    await p.mouse.wheel(0, 1500);
    await p.waitForTimeout(400);
    const navBox = await p.locator("nav.glass.fixed").boundingBox();
    const vh = p.viewportSize()!.height;
    check(navBox && Math.abs(navBox.y + navBox.height - vh) < 2, "Менюи поён ҳангоми scroll намоён");

    // Мизоҷ ба админ роҳ надорад
    await p.goto(`${BASE}/admin/exercises`);
    await settled(p);
    check(!p.url().includes("/admin"), "Мизоҷ → /admin/exercises манъ");

    // Рӯзи истироҳат
    await admin.from("client_profiles").update({ training_days: [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== dow).slice(0, 3) }).eq("user_id", clientId);
    await admin.from("workouts").delete().eq("client_id", clientId).eq("workout_date", today);
    await p.goto(`${BASE}/workout`);
    await settled(p);
    check(await p.getByText("Имрӯз истироҳат — 30 дақиқа пиёдагардӣ тавсия мешавад").isVisible(), "Рӯзи истироҳат: пиёдагардӣ");

    // Ҳафтаи сабук пас аз 2 ҳафта
    await admin.from("client_profiles").update({ created_at: new Date(Date.now() - 20 * 86400000).toISOString() }).eq("user_id", clientId);
    await admin.from("workouts").delete().eq("client_id", clientId);
    await p.goto(`${BASE}/home`);
    await settled(p);
    check(await p.getByText("Хуш омадед! Аз ҳафтаи сабук оғоз кунем?").isVisible(), "Пас аз 2 ҳафта: пешниҳоди ҳафтаи сабук");
    await p.getByRole("button", { name: "Ҳа, ҳафтаи сабук" }).click();
    await p.getByText(/Ҳафтаи сабук то .*20% камтар/).waitFor();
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
