import { describe, expect, it } from "vitest";
import { uiStrings } from "../../scripts/i18n-strings.mjs";
import foods from "../../tests/fixtures/foods.json";
import library from "./training/__fixtures__/library.json";
import { bannedClaims } from "./claims";

describe("ваъдаҳои манъ", () => {
  it("ваъда ва маслиҳати хатарнокро меёбад", () => {
    expect(bannedClaims("10 кг дар 10 рӯз кам кунед!")).toEqual(["fast"]);
    expect(bannedClaims("Бо ин барнома 5 кг дар як ҳафта")).toEqual(["fast"]);
    expect(bannedClaims("Минус 20 кг за месяц")).toEqual(["fast"]);
    expect(bannedClaims("Ин машқ чарбуи шикамро об мекунад")).toEqual(["belly"]);
    expect(bannedClaims("Чарби шикамро месӯзонад.")).toEqual(["belly"]);
    expect(bannedClaims("Ҳар саҳар чойи чарбсӯз нӯшед")).toEqual(["burner"]);
    expect(bannedClaims("Се рӯз гурусна монед.")).toEqual(["starve"]);
    expect(bannedClaims("Баъди ош ҳеҷ чиз нахӯред")).toEqual(["starve"]);
    expect(bannedClaims("Танҳо 800 ккал дар рӯз хӯред")).toEqual(["low_kcal"]);
  });
  it("ҷумлаи дуруст ё радкунанда манъ нест", () => {
    for (const s of [
      "0,45 кг дар як ҳафта", "5 кг дар 12 ҳафта", "Гурусна намонед.", "Чойи сабз чарб намесӯзонад.",
      "Чой ва доруи «чарбсӯз»-ро тавсия намедиҳем.", "«10 кг дар 10 рӯз» дурӯғ аст.", "Чарби шикамро алоҳида сӯзондан намешавад.",
      "Норми шумо 2240 ккал дар рӯз.", "Камбуд 500 ккал дар рӯз",
    ]) expect(bannedClaims(s), s).toEqual([]);
  });
  it("дар ҳеҷ матни сайт, хӯрок ё машқ нест", () => {
    const site = (uiStrings() as { file: string; text: string }[]).filter((s) => !s.file.endsWith("claims.ts")).map((s) => `${s.file}: ${s.text}`);
    expect(site.length).toBeGreaterThan(500);
    const db = [
      ...library.exercises.flatMap((e) => [e.name_tj, e.muscles, e.mistake, e.easy_variant, e.home_variant].map((x) => `${e.slug}: ${x}`)),
      ...(foods as { slug: string; name_tj: string; steps: string[] | null }[]).flatMap((f) => [f.name_tj, ...(f.steps ?? [])].map((x) => `${f.slug}: ${x}`)),
    ];
    // номи қоида дар /sources (қиматаш «тавсия намедиҳем»), саволҳо (ҷавобашон «Не») ва рӯйхати «Чӣ манъ аст» дар шартҳо
    const names = [
      "Чой ва доруи «чарбсӯз»", "3 рӯз гурусна монам?", "Агар гурусна монам, тезтар лоғар мешавам?",
      "Фурӯш ва тарғиби дору, чой ва иловаҳои «чарбсӯз».",
    ];
    const text = (s: string) => s.replace(/^[^:]+: /, "");
    expect([...site, ...db].filter((s) => !names.includes(text(s)) && bannedClaims(text(s)).length)).toEqual([]);
  });
});

describe("ҳадди поёни калория барои зан", () => {
  it("1300 ккал барои мард манъ аст, барои зан не; 1100 барои ҳарду манъ", () => {
    expect(bannedClaims("1300 ккал дар рӯз хӯред")).toEqual(["low_kcal"]);
    expect(bannedClaims("1300 ккал дар рӯз хӯред", 1200)).toEqual([]);
    expect(bannedClaims("1100 ккал дар рӯз хӯред", 1200)).toEqual(["low_kcal"]);
  });
});
