import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { DICT } from "@/i18n/dom/dict";
import en from "@/i18n/messages/en.json";
import ru from "@/i18n/messages/ru.json";
import tg from "@/i18n/messages/tg.json";

type Font = { characterSet: number[]; variationAxes: Record<string, { min: number; max: number }> };
const read = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit").default as (file: Buffer) => Font;
const font = (name: string) => read(readFileSync(new URL(`./${name}.woff2`, import.meta.url)));

/** Нишонаҳое, ки дар ин шрифтҳо ҳеҷ гоҳ набуданд: онҳоро худи телефон мекашад */
const SYSTEM = /[\p{Extended_Pictographic}\uFE0F\u200D⋮＋ℹ]/u;

describe("шрифтҳои сайт (scripts/fonts.py)", () => {
  const texts = [...DICT.flat(), JSON.stringify([tg, ru, en])].join("");
  const used = [...new Set(texts)].filter((c) => c.charCodeAt(0) >= 32 && !SYSTEM.test(c));

  it("ҳар ҳарф ва аломати матнҳои сайт дар шрифти матн ҳаст", () => {
    const has = new Set(font("onest").characterSet);
    expect(used.filter((c) => !has.has(c.codePointAt(0)!))).toEqual([]);
  });

  it("ҳарфҳои тоҷикӣ, русӣ, лотинӣ ва рақамҳо дар шрифти сарлавҳа ҳастанд", () => {
    const has = new Set(font("geologica").characterSet);
    expect(used.filter((c) => /[\p{L}\d]/u.test(c) && !has.has(c.codePointAt(0)!))).toEqual([]);
  });

  it("ғафсии 400–800 дар ҳарду", () => {
    for (const f of ["onest", "geologica"]) expect(font(f).variationAxes.wght).toMatchObject({ min: 400, max: 800 });
  });
});
