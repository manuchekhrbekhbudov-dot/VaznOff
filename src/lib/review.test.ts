import { describe, expect, it } from "vitest";
import { cleanReview, isRude, publicName, reviewProblem, reviewResult, waitReason } from "./review";

describe("матни отзыв", () => {
  it("фосилаҳо тоза мешаванд, хатҳои нав мемонанд", () => {
    expect(cleanReview("  Бисёр   хуб\r\n\r\n\r\n\r\n раҳмат​ \t")).toBe("Бисёр хуб\n\nраҳмат");
  });
  it("отзыви муқаррарӣ қабул мешавад", () => {
    for (const t of [
      "Аз 95 то 82 кг расидам. Меню оддӣ аст, ҳама чиз аз бозори худамон.",
      "Дар 18 ҳафта 12,5 кг кам кардам, 5 рӯз дар ҳафта машқ.",
      "Вазн: 120 → 95. Акнун 10 000 қадам осон аст!",
      "Очень помогло. Спасибо тренеру и ребятам.",
      "Аввал душвор буд.Баъд одат шуд.Ҳоло хуб.",
      "Бе тренер ҳам шуд; 3-4 ҳафта тоқат кунед, баъд осон мешавад.",
    ]) expect(reviewProblem(t), t).toBeNull();
  });
  it("кӯтоҳ ва дароз", () => {
    expect(reviewProblem("Хуб")).toMatch(/10 ҳарф/);
    expect(reviewProblem("а".repeat(501))).toMatch(/500 ҳарф/);
  });
  it("пайванд, номи саҳифа ва рақами телефон қабул намешавад", () => {
    for (const t of [
      "Дар ин ҷо харед https://example.com", "Каналам t.me/slim_tj аъло", "Ба ман нависед @farrukh_fit дар инста",
      "магазин chai-slim.ru арзон аст", "Сайти мо vazn.tj беҳтар",
    ]) expect(reviewProblem(t), t).toMatch(/Пайванд/);
    for (const t of ["Занг занед 90 123 45 67", "Рақами ман +992 (90) 123-45-67", "Навис: 901234567 ман ёрӣ медиҳам"]) {
      expect(reviewProblem(t), t).toMatch(/телефон/);
    }
  });
  it("ном дар сайт: кӯтоҳ, бе пайванд, рақам ва дашном", () => {
    expect(["Фаррух Раҳимов", "Комрон", "Алӣ Ҳусейн Саидов"].map(publicName)).toEqual(["Фаррух Р.", "Комрон", "Алӣ Ҳ."]);
    expect(["t.me/slim арзон", "Занг 901234567", "chai-slim.ru", "Сука Блядов"].map(publicName)).toEqual([null, null, null, null]);
  });
  it("дашном ба админ меравад, калимаҳои муқаррарӣ не", () => {
    for (const t of ["Это полная хуйня, не работает", "Блядь, как тяжело", "заебали уже ваши тренировки", "сука тяжело было"]) expect(isRude(t), t).toBe(true);
    for (const t of [
      "Худам кардам, ҳуҷҷат лозим нест", "Мехурдам кам, хурок хуб", "Оббозӣ ва давидан", "Требовалось терпение", "Хлеб и рыба без масла",
      "Ребята помогли", "Тренер требует порядок", "Небольшой рост силы", "Потребление воды выросло", "Рӯзи мубад нест, кори хуб", "Блюда вкусные, рублями дешевле",
      "сукачка", "Барои худаш",
    ]) expect(isRude(t), t).toBe(false);
  });
});

describe("натиҷа", () => {
  const pts = (...rows: [string, number][]) => rows.map(([date, kg]) => ({ date, kg }));
  const start = { startKg: 92, startDate: "2026-08-01" };
  it("суръати муқаррарӣ: дарҳол дар сайт", () => {
    const points = pts(["2026-08-01", 92], ["2026-08-08", 90.4], ["2026-09-05", 87.5], ["2026-10-31", 80]);
    expect(reviewResult({ ...start, reached: points[3], points })).toEqual({ lostKg: 12, days: 91, weeks: 13, doubt: null });
  });
  it("125 → 78 дар як рӯз: рақам нишон дода намешавад", () => {
    const points = pts(["2026-12-21", 125], ["2026-12-22", 78]);
    const r = reviewResult({ startKg: 125, startDate: "2026-12-21", reached: points[1], points });
    expect(r).toEqual({ lostKg: 47, days: 1, weeks: 1, doubt: "fast" });
    expect(waitReason(r, "Ҳамааш хуб")).toBe("Натиҷа нобовар аст: −47 кг дар 1 рӯз");
  });
  it("мақсади 1 кг дар рӯзи дуюм ҳам ба админ меравад", () => {
    const points = pts(["2026-08-01", 92], ["2026-08-02", 91]);
    expect(reviewResult({ ...start, reached: points[1], points }).doubt).toBe("fast");
  });
  it("вазн танҳо як бор навишта шуд — аввал админ", () => {
    const points = pts(["2026-08-01", 92], ["2026-10-31", 80.5]);
    const r = reviewResult({ ...start, reached: points[1], points });
    expect(r.doubt).toBe("few");
    expect(waitReason(r, "Ҳамааш хуб")).toBe("Вазн кам навишта шудааст: −11,5 кг дар 91 рӯз");
  });
  it("сабаб барои админ: дашном ё матни ивазшуда", () => {
    expect(waitReason(null, "полная хуйня")).toMatch(/калимаи қабеҳ/);
    expect(waitReason(null, "Ҳамааш хуб")).toMatch(/иваз кард/);
  });
  it("хеле тез (2 кг дар ҳафта) — аввал админ", () => {
    const points = pts(["2026-08-01", 92], ["2026-08-15", 87], ["2026-08-29", 83], ["2026-09-12", 80]);
    expect(reviewResult({ ...start, reached: points[3], points }).doubt).toBe("fast");
  });
});
