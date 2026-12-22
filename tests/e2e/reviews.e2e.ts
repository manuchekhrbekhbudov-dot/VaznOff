/**
 * Санҷиши браузерӣ: мизоҷ ба мақсад расид → вазифаи нав (вазнро нигоҳ доштан) → барнома отзыв мепурсад → отзыв дар сайт.
 * Ду мизоҷи муваққатӣ сохта мешаванд ва дар охир нест мешаванд. Тренер …02, админ …03 (танҳо базаи маҳаллӣ).
 */
import { chromium, devices, type Locator, type Page } from "playwright";
import { phoneToLoginEmail } from "../../src/lib/phone";
import { BASE, TEST_PW, admin, check, failed, login, settled, shot, todayDushanbe, unfold, userIdByPhone } from "./helpers";

const day = (offset: number) => new Date(Date.now() + 5 * 3600000 + offset * 86400000).toISOString().slice(0, 10);

/** Мизоҷе, ки `days` рӯз пеш сабти ном шуд */
async function makeClient(name: string, days: number, startKg: number, logs: [offset: number, kg: number][]) {
  const phone9 = `98${String(Math.floor(Math.random() * 1e7)).padStart(7, "0")}`;
  const phone = `+992${phone9}`;
  const { data, error } = await admin.auth.admin.createUser({
    email: phoneToLoginEmail(phone), password: TEST_PW, email_confirm: true, user_metadata: { role: "client", full_name: name, phone, consent: true },
  });
  if (error) throw error;
  const id = data.user.id;
  const { error: e2 } = await admin.from("client_profiles").insert({
    user_id: id, birth_year: 1990, height_cm: 175, start_weight: startKg, goal_weight: 80, city_id: 1, train_location: "home", home_equipment: [],
    level: "beginner", training_days: [1, 3, 5], training_time: "18:00", weigh_day: todayDushanbe().dow,
    created_at: `${day(-days)}T06:00:00Z`, health_kidney: false, health_surgery: false,
  });
  if (e2) throw e2;
  if (logs.length) {
    const { error: e3 } = await admin.from("weight_logs").insert(logs.map(([o, weight]) => ({ client_id: id, log_date: day(o), weight, by_trainer: false })));
    if (e3) throw e3;
  }
  return { id, phone9, name };
}

/** Саҳифа бо мӯҳтаво: бе ин санҷиши «ин матн нест» ҳангоми боршавӣ ҳам мегузашт */
async function visit(p: Page, path: string) {
  await p.goto(BASE + path);
  await settled(p);
}

async function weigh(p: Page, kg: string) {
  await visit(p, "/progress");
  await p.getByRole("button", { name: "Вазн", exact: true }).first().click();
  const sheet = p.locator("dialog[open]");
  await sheet.getByLabel("Вазни имрӯза (кг)").fill(kg);
  await sheet.getByRole("button", { name: "Нигоҳ доштан" }).click();
  await sheet.waitFor({ state: "hidden", timeout: 15000 });
  await p.waitForTimeout(600);
}

/** Ҷавоби сервер дарҳол намеояд */
const appears = (l: Locator) => l.first().waitFor({ timeout: 10000 }).then(() => true, () => false);

const kinds = async (userId: string) => ((await admin.from("notifications").select("kind").eq("user_id", userId)).data ?? []).map((n) => n.kind);

async function main() {
  const browser = await chromium.launch();
  const phone = { ...devices["Pixel 7"], deviceScaleFactor: 1, locale: "tg-TJ" };
  const errors: string[] = [];
  const open = async () => {
    const p = await (await browser.newContext(phone)).newPage();
    p.on("pageerror", (e) => errors.push(String(e)));
    return p;
  };
  const guest = await open();
  const see = async (path: string, text: string) => {
    await visit(guest, path);
    return guest.getByText(text).first().isVisible();
  };
  const trainerId = (await userIdByPhone("+992900000002"))!;
  // рақами дароз дар матн рақами телефон ҳисоб мешавад, бинобар ин ҳарфҳо
  const mark = `Санҷиши ${Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 8)}`;
  const made: string[] = [];
  try {
    const farrukh = await makeClient("Фаррух Раҳимов", 91, 92, [[-84, 90.6], [-70, 89], [-56, 87.1], [-42, 85.4], [-28, 83.6], [-14, 81.8], [-7, 80.9]]);
    made.push(farrukh.id);
    const joker = await makeClient("Ҷонибек Саидов", 1, 125, []);
    made.push(joker.id);
    await admin.from("trainer_clients").insert({ client_id: farrukh.id, trainer_id: trainerId, status: "active" });

    // 1. Пеш аз мақсад: вазифаи нав ва формаи отзыв нест
    const p = await open();
    const asked: string[] = [];
    p.on("dialog", (d) => { asked.push(d.message()); void d.accept(); });
    await login(p, farrukh.phone9);
    await p.waitForURL(/\/home/);
    await settled(p);
    check(!(await p.getByText("Вазифаи нав").count()) && !(await p.getByText("Лутфан ба мо отзыв монед").count()), "80,9 кг: вазифаи нав ва хоҳиши отзыв ҳоло нест");
    await visit(p, "/reviews");
    check(await p.getByRole("heading", { name: "Отзывҳои мизоҷон" }).isVisible() && !(await p.locator("#write").count()), "Пеш аз мақсад формаи отзыв нест");
    await visit(p, "/food");

    // 2. Ба мақсад расид
    await weigh(p, "79,8");
    check(!asked.length, "Фарқи 1,1 кг: саволи «дуруст аст?» намебарояд");
    check(await p.getByText("Табрик! Шумо ба мақсад расидед").isVisible() && await p.getByRole("heading", { name: "Вазифаи нав: вазнро нигоҳ доред" }).isVisible(), "«Пешрафт»: табрик ва вазифаи нав");
    check(await p.getByText("аз 77,6 то 82,4 кг").first().isVisible(), "Доираи нав: 77,6–82,4 кг");
    check(await p.getByRole("img", { name: /Доираи шумо аз 77,6 то 82,4 кг/ }).isVisible(), "Шкала доираи сабзро нишон медиҳад");
    const norm = Number((await p.getByText(/^Хӯрок: ≈/).innerText()).match(/≈ (\d+)/)?.[1]);
    check(norm > 2300, `Норма бе камбуд: ${norm} ккал`);
    check(await p.getByText("Лутфан ба мо отзыв монед").isVisible(), "Барнома мегӯяд: «Лутфан ба мо отзыв монед»");
    await shot(p, "s7-01-progress-goal");
    await visit(p, "/home");
    check(await p.getByRole("heading", { name: "Вазифаи нав: вазнро нигоҳ доред" }).isVisible() && await p.getByText("Вазни ин ҳафта навишта шуд").isVisible(), "«Имрӯз»: картаи вазифаи нав, вазни ҳафта қайд шудааст");
    await p.waitForTimeout(700);
    await shot(p, "s7-02-home-goal");
    await weigh(p, "79,5");
    check((await kinds(farrukh.id)).filter((k) => k === "goal_reached").length === 1, "Табрик як бор меравад, ҳатто агар вазн ду бор навишта шавад");
    const { data: tn } = await admin.from("notifications").select("body, data").eq("user_id", trainerId).eq("kind", "goal_reached_client").contains("data", { client_id: farrukh.id });
    check(tn?.length === 1 && /Фаррух Раҳимов: аз 92 то 79,8 кг/.test(tn[0].body), "Тренер хабар гирифт");

    // 3. Отзыв
    await visit(p, "/home");
    await p.getByRole("link", { name: "Отзыв мондан" }).click();
    await p.waitForURL(/\/reviews/);
    const send = p.getByRole("button", { name: "Отзыв мондан" });
    await send.click();
    check(await appears(p.getByText("Ситораҳоро пахш кунед")) && await appears(p.getByText(/ақаллан 10 ҳарф/)), "Отзыви холӣ қабул намешавад");
    await p.getByRole("radio", { name: "5 аз 5: Аъло" }).check({ force: true });
    const text = p.locator("#rv-text");
    await text.fill("Занг занед: 90 123 45 67");
    await send.click();
    check(await appears(p.getByText(/Рақами телефонро нанависед/)), "Рақами телефон дар отзыв қабул намешавад");
    await text.fill(`${mark}. Аввал душвор буд, баъд одат шуд. <b>Раҳмат!</b>`);
    check(!(await p.getByRole("checkbox").first().isChecked()) && !(await p.getByRole("checkbox").last().isChecked()), "Ном ва натиҷа бе иҷозат нишон дода намешаванд");
    await p.getByRole("checkbox").first().check({ force: true });
    await p.getByRole("checkbox").last().check({ force: true });
    check(await p.getByText("Натиҷаамро нишон диҳед: −12,5 кг дар 13 ҳафта").isVisible(), "Натиҷаи пешниҳодшуда: −12,5 кг дар 13 ҳафта");
    await shot(p, "s7-03-review-form");
    await send.click();
    await p.getByText("Раҳмат! Отзыви шумо дар сайт аст.").waitFor({ timeout: 15000 });
    const savedAt = Date.now();
    check(true, "Отзыв дарҳол дар сайт");
    await shot(p, "s7-04-review-sent");

    // 4. Меҳмон онро мебинад
    check(await see("/reviews", mark), "Меҳмон отзывро дар /reviews мебинад");
    check(await guest.getByText("Фаррух Р.").first().isVisible() && await guest.getByText("−12,5 кг дар 13 ҳафта").first().isVisible(), "Ном (кӯтоҳ) ва натиҷа бо иҷозати мизоҷ");
    check(!(await guest.locator("#write").count()), "Меҳмон форма намебинад");
    await shot(guest, "s7-05-reviews-guest");
    check(await see("/", mark), "Отзыв дар саҳифаи асосии сайт пайдо шуд");
    await shot(guest, "s7-06-landing");
    const html = await (await guest.request.get(`${BASE}/`)).text() + await (await guest.request.get(`${BASE}/reviews`)).text();
    check(!html.includes("Раҳимов") && !html.includes(farrukh.phone9) && !html.includes(farrukh.id), "Дар саҳифаи оммавӣ насаб, рақам ва id-и мизоҷ нест");
    check(!html.includes("<b>Раҳмат!</b>"), "HTML дар матни отзыв иҷро намешавад");
    await visit(p, "/home");
    check(!(await p.getByText("Лутфан ба мо отзыв монед").count()), "Баъди отзыв барнома дигар намепурсад");

    // 5. Иваз кардан: баъди 20 сония
    await visit(p, "/reviews");
    await p.getByRole("button", { name: "Иваз кардан", exact: true }).click();
    await text.fill(`${mark}. Матни нав.`);
    await p.getByRole("button", { name: "Нигоҳ доштан" }).click();
    check(await appears(p.getByText(/Каме сабр кунед/)), "Отзывро пай дар пай иваз кардан мумкин нест");
    await p.waitForTimeout(Math.max(0, savedAt + 20500 - Date.now()));
    await p.getByRole("button", { name: "Нигоҳ доштан" }).click();
    await p.getByRole("button", { name: "Иваз кардан", exact: true }).waitFor({ timeout: 10000 });
    check(await see("/reviews", `${mark}. Матни нав.`) && await see("/", `${mark}. Матни нав.`), "Матни ивазшуда дарҳол дар сайт");

    // 6. Натиҷаи нобовар: −47 кг дар як рӯз
    const j = await open();
    j.on("dialog", (d) => { asked.push(d.message()); void d.accept(); });
    await login(j, joker.phone9);
    await j.waitForURL(/\/home/);
    await weigh(j, "78");
    check(asked.some((m) => m.includes("Вазни охирин 125 кг буд. 78 кг дуруст аст?")), "Фарқи 47 кг: барнома мепурсад, ки дуруст аст ё не");
    await visit(j, "/reviews#write");
    check(await j.getByText("Лутфан ба мо отзыв монед").isVisible() && await j.getByRole("checkbox").count() === 1, "Натиҷаи нобоварро нишон додан пешниҳод намешавад");
    await j.getByRole("radio", { name: "4 аз 5: Хуб" }).check({ force: true });
    await j.locator("#rv-text").fill(`${mark} шӯхӣ, як рӯз шуд.`);
    await j.getByRole("button", { name: "Отзыв мондан" }).click();
    await j.getByText(/Аввал админ отзывро мехонад/).waitFor({ timeout: 15000 });
    check(!(await see("/reviews", `${mark} шӯхӣ`)), "Чунин отзыв бе тасдиқи админ ба сайт намебарояд");

    // 7. Админ
    const a = await open();
    await login(a, "900000003");
    await a.waitForURL(/\/admin/);
    await settled(a);
    check(await a.getByText(/отзыв тасдиқро интизор аст/).isVisible(), "Панели админ: отзыв тасдиқро интизор аст");
    await visit(a, "/admin/reviews");
    const card = (t: string) => a.locator("li", { hasText: t });
    check(await card(`${mark} шӯхӣ`).getByText("Натиҷа нобовар аст: −47 кг дар 1 рӯз").isVisible(), "Админ сабабро мебинад");
    await shot(a, "s7-07-admin-reviews");
    await card(`${mark} шӯхӣ`).getByRole("button", { name: "Нишон додан" }).click();
    await a.getByRole("region", { name: /Дар сайт/ }).getByText(`${mark} шӯхӣ`).waitFor({ timeout: 15000 });
    check(await see("/reviews", `${mark} шӯхӣ`) && !(await guest.getByText("−47").count()), "Баъди тасдиқ дар сайт аст, бе рақами нобовар");
    check((await kinds(joker.id)).includes("review_shown"), "Мизоҷ хабар гирифт, ки отзывҳояш дар сайт аст");
    await card("Матни нав").getByRole("button", { name: "Пинҳон кардан" }).click();
    await a.getByRole("region", { name: /Пинҳон/ }).getByText("Матни нав").waitFor({ timeout: 15000 });
    check(!(await see("/reviews", "Матни нав")) && !(await see("/", "Матни нав")), "Админ пинҳон кард: дарҳол аз сайт рафт");
    await visit(p, "/reviews");
    check(await p.getByText("Админ ин отзывро аз сайт гирифт").isVisible(), "Мизоҷ мебинад, ки отзывҳояш пинҳон аст");
    const { data: old } = await admin.from("reviews").select("updated_at").eq("client_id", farrukh.id).single();
    await admin.from("reviews").update({ rating: 4 }).eq("client_id", farrukh.id);
    await card("Матни нав").getByRole("button", { name: "Нишон додан" }).click();
    check(await appears(a.getByText(/Мизоҷ отзывро ҳозир иваз кард/)), "Мизоҷ матнро дар ин миён иваз кард: админ огоҳ мешавад");
    const { data: still } = await admin.from("reviews").select("status, updated_at").eq("client_id", farrukh.id).single();
    check(still?.status === "hidden" && still.updated_at !== old?.updated_at, "Матни дар ин миён ивазшударо админ бе хондан ба сайт намебарорад");

    // 8. Вазни хато нест шуд: табрик бармегардад, отзыви нав мондан мумкин нест
    await visit(j, "/reviews");
    await j.getByRole("button", { name: "Нест кардан", exact: true }).click();
    await j.locator("form#write").waitFor({ timeout: 15000 });
    check(!(await see("/reviews", `${mark} шӯхӣ`)), "Мизоҷ отзывро нест кард: дар сайт нест");
    await admin.from("weight_logs").delete().eq("client_id", joker.id);
    await j.getByRole("radio", { name: "1 аз 5: Хеле бад" }).check({ force: true });
    await j.locator("#rv-text").fill(`${mark} дурӯғ`);
    await j.getByRole("button", { name: "Отзыв мондан" }).click();
    check(await appears(j.getByText("Отзывро баъди расидан ба мақсад мондан мумкин аст")), "Бе расидан ба мақсад сервер отзывро қабул намекунад");

    // 9. Аккаунт нест шуд — отзыв ҳам
    await admin.from("reviews").update({ status: "shown" }).eq("client_id", farrukh.id);
    await visit(p, "/profile");
    await unfold(p, "delete");
    await p.getByRole("button", { name: "Нест кардани аккаунт" }).click();
    await p.locator("#del-pw").fill(TEST_PW);
    await p.getByRole("button", { name: "Ҳа, нест кунед" }).click();
    await p.waitForURL(`${BASE}/?deleted=1`);
    const { count } = await admin.from("reviews").select("client_id", { count: "exact", head: true }).eq("client_id", farrukh.id);
    check(count === 0 && !(await see("/reviews", "Матни нав")) && !(await see("/", "Матни нав")), "Бо аккаунт отзыв ҳам нест шуд");

    check(errors.length === 0, `Хатоҳои JavaScript: ${errors.length ? errors.join(" | ") : "нест"}`);
  } finally {
    for (const id of made) {
      await admin.from("notifications").delete().contains("data", { client_id: id });
      await admin.auth.admin.deleteUser(id);
    }
    await browser.close();
  }
  console.log(failed() ? `\n${failed()} санҷиш нагузашт` : "\nҲамаи санҷишҳои отзыв гузаштанд");
  process.exit(failed() ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
