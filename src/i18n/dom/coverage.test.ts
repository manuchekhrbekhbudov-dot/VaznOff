import { describe, expect, it } from "vitest";
import { uiStrings } from "../../../scripts/i18n-strings.mjs";
import { DICT } from "./dict";
import { baseOf, hash, makeTranslator, partOf, translator } from "./engine";
import { splitDict } from "./files";
import { COOLDOWN_STEPS, warmupSteps, type Pain } from "@/lib/training/plan";

describe("луғати тарҷумаи интерфейс", () => {
  const have = new Set(DICT.map((r) => r[0].replace(/\s+/g, " ").trim()));

  it("ҳар матни тоҷикии код тарҷумаи русӣ ва англисӣ дорад", () => {
    const miss = (uiStrings() as { file: string; text: string }[]).filter((s) => !have.has(s.text));
    expect(miss.map((s) => `${s.file}: ${s.text}`)).toEqual([]);
  });

  it("ҳар сатри луғат ҳар се забонро дорад ва {0}-ҳо мувофиқанд", () => {
    for (const [tg, ru, en] of DICT) {
      expect(ru && en, tg).toBeTruthy();
      const ph = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join();
      expect(ph(ru), tg).toBe(ph(tg));
      expect(ph(en), tg).toBe(ph(tg));
    }
  });

  it("ҳаракатҳои гармкунӣ ва кашиш: ном ва «чанд дақиқа» ҷудо-ҷудо тарҷума доранд", () => {
    const pains: Pain[][] = [[], ["knee"]];
    const lines = [...pains.flatMap((pain_areas) => [warmupSteps({ pain_areas }), warmupSteps({ pain_areas }, true)]).flat(), ...COOLDOWN_STEPS];
    const parts = [...new Set(lines.flatMap((l) => l.split(" — ")))].filter((x) => !/^[\d ×]+$/.test(x));
    const ru = makeTranslator("ru");
    const en = makeTranslator("en");
    expect(parts.filter((x) => !ru(x) || !en(x))).toEqual([]);
  });

  it("матнҳое, ки худи база менависад (хабарҳо ва хатоҳои рамзи гурӯҳ), тарҷума доранд", () => {
    const texts = ["Тренировка баъд аз 30 дақиқа", "Имрӯз соати 18:00 тренировка доред. Об ва дастмолро фаромӯш накунед!", "Мо шуморо интизорем",
      "Мизоҷ 3 тренировкаро гузаронд", "Ҷамшед Ғаффоров се тренировкаи охиринро иҷро накард. Шояд ба ӯ дастгирӣ лозим бошад.", "Чанд рӯз аз шумо хабар нест",
      "Гурӯҳ бо ин рамз ёфт нашуд", "Шумо аллакай дар гурӯҳ ҳастед. Аввал аз он бароед.", "Шумо тренери дигар доред. Аввал аз он ҷудо шавед.",
      "Ин гурӯҳ танҳо барои занон аст", "Ин мақсад хеле кам аст: BMI аз 18,5 поён меравад"];
    const ru = makeTranslator("ru"), en = makeTranslator("en");
    expect(texts.filter((x) => !ru(x) || !en(x))).toEqual([]);
    expect(ru(texts[1])).toBe("Сегодня в 18:00 у вас тренировка. Не забудьте воду и полотенце!");
    expect(en(texts[4])).toBe("Ҷамшед Ғаффоров missed the last three workouts. Your support may help.");
  });

  it("луғат барои телефон: ду қисм ҳамаи матнҳоро доранд, рақамҳои кӯтоҳ такрор намешаванд, тарҷумон худкифо аст", () => {
    const { main, more } = splitDict(), sent = new Set([...main, ...more].map((r) => r[0]));
    expect(DICT.filter((r) => !sent.has(r[0]))).toEqual([]);
    expect(more.length).toBeGreaterThan(400);
    const all = partOf("ru", [...main, ...more]);
    expect(new Set(all.keys.match(/.{9}/g)).size).toBe(all.words.length);
    // Дар телефон танҳо матни функсия ҳаст, import нест
    const alone = <T,>(f: T): T => new Function(`return ${f}`)();
    const tr = alone(translator)(baseOf("en"), alone(hash));
    tr.add(partOf("en", main));
    tr.names([["Нишасту хез", "Squat"]]);
    expect([tr("Пешрафт"), tr("Вазни мақсад: на камтар аз 40 кг"), tr("2 × 1 косаи хурд (300 г)"), tr("Нишасту хез"), tr("Хуҷанд", "city")])
      .toEqual(["Progress", "Goal weight: at least 40 kg", "2 × 1 small bowl (300 g)", "Squat", "Khujand"]);
  });

  it("матни аллакай тарҷумашуда дубора иваз намешавад", () => {
    const ru = makeTranslator("ru");
    const en = makeTranslator("en");
    const again = DICT.filter(([tg, r, e]) => !/\{\d+\}/.test(tg) && ((ru(r) !== null && ru(r) !== r) || (en(e) !== null && en(e) !== e)))
      .map(([tg, r, e]) => `${tg} → ${r} → ${ru(r)} | ${e} → ${en(e)}`);
    expect(again).toEqual([]);
  });

  it("матн, қолиб, сана ва шаҳрро тарҷума мекунад", () => {
    const ru = makeTranslator("ru");
    const en = makeTranslator("en");
    expect(ru("Пешрафт")).toBe("Прогресс");
    expect(ru("  Андозагирии навбатӣ пас аз ")).toBe(" Следующий замер через ");
    expect(ru("Охирин вазн: 84.5 кг")).toBe("Последний вес: 84.5 кг");
    expect(en("Вазни мақсад: на камтар аз 40 кг")).toBe("Goal weight: at least 40 kg");
    expect(ru("21 декабр 2026")).toBe("21 декабря 2026");
    expect(ru("Душанбе")).toBe("Понедельник");
    expect(ru("Душанбе", "city")).toBeNull(); // ҳамон ном — бетағйир
    expect(ru("Хуҷанд", "city")).toBe("Худжанд");
    expect(en("Хуҷанд", "city")).toBe("Khujand");
    expect(ru("3 × 10–12 ҳар тараф")).toBe("3 × 10–12 на каждую сторону");
    expect(en("3 × 10–12 ҳар тараф")).toBe("3 × 10–12 each side");
    expect(ru("2 × 30 с ҳар тараф")).toBe("2 × 30 с на каждую сторону"); // сония, на соат
    expect(en("2 × 30 с ҳар тараф")).toBe("2 × 30 s each side");
    expect(en("30–45 с")).toBe("30–45 s");
    expect(ru("2 × 1 косаи хурд (300 г)")).toBe("2 × 1 маленькая пиала (300 г)");
    expect(en("½ × ½ дона (225 г)")).toBe("½ × ½ pcs (225 g)");
    expect(ru("≈ 9 дона (438 г)")).toBe("≈ 9 шт. (438 г)");
    expect(en("1¾ косаи хурд (263 г)")).toBe("1¾ small bowls (263 g)");
    // шакли шумора: 1 пиала, 2 пиалы, 5 пиал, 1½ пиалы
    expect(ru("1 коса (250 г)")).toBe("1 пиала (250 г)");
    expect(ru("2 коса (500 г)")).toBe("2 пиалы (500 г)");
    expect(ru("5 коса (900 г)")).toBe("5 пиал (900 г)");
    expect(ru("1½ косаи хурд (300 г)")).toBe("1½ маленькой пиалы (300 г)");
    expect(ru("≈ 3–4 нимта (15 г)")).toBe("≈ 3–4 дольки (15 г)");
    expect(ru("¼ нон (60 г)")).toBe("¼ лепёшки (60 г)");
    expect(en("1 тухм (50 г)")).toBe("1 egg (50 g)");
    expect(en("¾ коса (300 г)")).toBe("¾ bowl (300 g)");
    expect(ru("100 г · ≈ ½ дона")).toBe("100 г · ≈ ½ шт.");
    expect(en("130 г · ≈ ¾ косаи хурд")).toBe("130 g · ≈ ¾ small bowl");
    expect(ru("Ҷм 25")).toBe("Пт 25");
    expect(en("душанбе, чоршанбе, ҷумъа")).toBe("Monday, Wednesday, Friday");
    expect(en("Душанбе: қувва, гузаронида шуд")).toBe("Monday: strength, missed");
    expect(ru("Комрон, соати 18:00: дар нақша")).toBe("Комрон, в 18:00: в плане");
    expect(ru("Хуш омадед, Зебо!")).toBe("Добро пожаловать, Зебо!"); // салом бо номи тоҷикӣ
    expect(ru("Тренировка баъд аз 30 дақиқа ⏰")).toBe("Тренировка через 30 минут ⏰");
    // мушакҳои машқ (аз база)
    expect(ru("Рон ва сурин; ёрирасон: пушти рон, шикам")).toBe("Бёдра и ягодицы; дополнительно: задняя поверхность бедра, пресс");
    expect(en("Мувозинат; рон ва соқ")).toBe("Balance; thighs and calves");
    expect(ru("Шикам ва рон; дил ва нафас")).toBe("Пресс и бёдра; сердце и дыхание");
    expect(ru("28 декабр, хӯроки нисфирӯзӣ: Шӯрбои модар. Камтар равған.")).toBe("28 декабря, обед: Шӯрбои модар. Камтар равған.");
    // номи тоҷикӣ дар аввали хабари тренер
    expect(ru("Ҷамшед Ғаффоров: аз 92 то 79,8 кг. Акнун вазифааш нигоҳ доштани вазн аст."))
      .toBe("Ҷамшед Ғаффоров: с 92 до 79,8 кг. Теперь его задача — удержать вес.");
    expect(ru("Ҷамшед тренировкаро қатъ кард. Ба ӯ занг занед: 103")).toBe("Ҷамшед: тренировка прекращена. Позвоните клиенту: 103");
    expect(ru("23 декабр 2026: аз 92 то 79,8 кг")).toBe("23 декабря 2026: с 92 до 79,8 кг");
    expect(en("4 аз 5: Хуб")).toBe("4 out of 5: Good");
    expect(ru("Савол дошта бошед, ба")).toBe("Если есть вопрос, напишите");
    expect(ru(" нависед.")).toBe(".");
    expect(ru("Иван Петров")).toBeNull();
    expect(ru("Прогресс")).toBeNull();
  });
});
