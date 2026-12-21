import { describe, expect, it } from "vitest";
import { uiStrings } from "../../../scripts/i18n-strings.mjs";
import { DICT } from "./dict";
import { makeTranslator } from "./engine";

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
    expect(ru("2 × 1 косаи хурд (300 г)")).toBe("2 × 1 маленькая пиала (300 г)");
    expect(en("½ × ½ дона (225 г)")).toBe("½ × ½ pcs (225 g)");
    expect(ru("Иван Петров")).toBeNull();
    expect(ru("Прогресс")).toBeNull();
  });
});
