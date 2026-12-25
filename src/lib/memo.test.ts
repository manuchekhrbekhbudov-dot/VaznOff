import { afterEach, describe, expect, it, vi } from "vitest";
import { forgetMemory, inMemory } from "./memo";

afterEach(() => { vi.useRealTimers(); });

describe("хотираи сервер барои рӯйхатҳои умумӣ", () => {
  it("то муҳлат як бор мехонад, баъд аз нав", async () => {
    vi.useFakeTimers();
    let n = 0;
    const get = inMemory(async () => ++n, 1000);
    expect(await Promise.all([get(), get(), get()])).toEqual([1, 1, 1]);
    vi.advanceTimersByTime(999);
    expect(await get()).toBe(1);
    vi.advanceTimersByTime(2);
    expect(await get()).toBe(2);
  });
  it("хато дар хотира намемонад", async () => {
    let n = 0;
    const get = inMemory(async () => { if (++n === 1) throw new Error("база ҷавоб надод"); return n; });
    await expect(get()).rejects.toThrow("база ҷавоб надод");
    expect(await get()).toBe(2);
  });
  it("баъди ивази админ аз нав мехонад", async () => {
    let name = "Борш";
    const get = inMemory(async () => ({ name }));
    expect((await get()).name).toBe("Борш");
    name = "Мастоба";
    expect((await get()).name).toBe("Борш");
    forgetMemory();
    expect((await get()).name).toBe("Мастоба");
  });
  it("рӯйхати умумиро ягон дархост иваз карда наметавонад", async () => {
    const get = inMemory(async () => [{ slug: "b", parts: [{ g: 2 }] }, { slug: "a", parts: [] }]);
    const list = await get();
    expect(() => list.sort((x, y) => x.slug.localeCompare(y.slug))).toThrow(TypeError);
    expect(() => { list[0].parts[0].g = 5; }).toThrow(TypeError);
    expect(list.map((x) => x.slug).sort()).toEqual(["a", "b"]);
  });
});
