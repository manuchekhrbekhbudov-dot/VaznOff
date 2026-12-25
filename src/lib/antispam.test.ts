import { beforeEach, describe, expect, it, vi } from "vitest";

const net = vi.hoisted(() => ({ ip: "10.0.0.1" }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": `${net.ip}, 10.9.9.9` }) }));

const T = Date.UTC(2026, 11, 28, 14, 0);
const HUMAN = { hp: "", elapsedMs: 180_000 };

/** Ҳар бор хотираи нав: ҳисоби IP дар модул аст */
async function load() {
  vi.resetModules();
  return import("./antispam");
}

describe("сабти ном: одам мегузарад, бот не", () => {
  beforeEach(() => { net.ip = "10.0.0.1"; });

  it("реклама: 240 одам аз як шабакаи мобилӣ дар як соат, ҳама мегузаранд", async () => {
    const { checkSignup } = await load();
    const answers = [];
    for (let i = 0; i < 240; i++) answers.push(await checkSignup(HUMAN, T + i * 15_000));
    expect(answers.filter((a) => a !== null)).toEqual([]);
  });

  it("бот: 200 бор дар як дақиқа, танҳо 20 мегузарад ва баъди як дақиқа боз кушода мешавад", async () => {
    const { checkSignup, MAX_PER_MINUTE } = await load();
    const answers = [];
    for (let i = 0; i < 200; i++) answers.push(await checkSignup(HUMAN, T + i * 250));
    expect(answers.filter((a) => a === null)).toHaveLength(MAX_PER_MINUTE);
    expect(answers.at(-1)).toMatch(/Як дақиқа сабр кунед/);
    expect(await checkSignup(HUMAN, T + 61_000)).toBeNull();
  });

  it("боти оҳиста: дар як соат аз 300 зиёд намегузарад, шабакаи дигар озод аст", async () => {
    const { checkSignup, MAX_PER_HOUR } = await load();
    let ok = 0, last: string | null = null;
    for (let i = 0; i < 600; i++) {
      last = await checkSignup(HUMAN, T + i * 5_000);
      if (last === null) ok++;
    }
    expect(ok).toBe(MAX_PER_HOUR);
    expect(last).toMatch(/Як соат баъд/);
    net.ip = "10.0.0.2";
    expect(await checkSignup(HUMAN, T + 3_000_000)).toBeNull();
  });

  it("соати телефон роль надорад, танҳо вақти пур кардан", async () => {
    const { checkSignup } = await load();
    // сервер 2026, телефон соли 2030 ё 2020 бошад: ба сервер танҳо «чанд сония» меравад
    for (const now of [T, Date.UTC(2030, 0, 1), Date.UTC(2020, 0, 1)]) expect(await checkSignup({ hp: "", elapsedMs: 5_000 }, now)).toBeNull();
  });

  it("хеле зуд, холӣ, нодуруст ё «дом» пур шуда: манъ", async () => {
    const { checkSignup } = await load();
    for (const m of [undefined, {}, { elapsedMs: 300 }, { elapsedMs: -5 }, { elapsedMs: NaN }, { elapsedMs: "зуд" as unknown as number }]) {
      expect(await checkSignup(m, T)).toMatch(/хеле зуд/);
    }
    expect(await checkSignup({ ...HUMAN, hp: "http://spam" }, T)).toMatch(/Саҳифаро нав кунед/);
  });
});
