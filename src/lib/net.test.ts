import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { ask, isSlow, onSlow, once, waiting } from "./net";

const store = new Map<string, string>();
const reload = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  store.clear();
  reload.mockClear();
  vi.stubGlobal("sessionStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
  vi.stubGlobal("location", { reload });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("ask: амали сервер", () => {
  it("ҷавоби сервер бетағйир мегузарад", async () => {
    await expect(ask(async () => ({ ok: true as const, message: "Илова шуд" }))).resolves.toEqual({ ok: true, message: "Илова шуд" });
  });
  it("хато паём мешавад, на партофтан: форма ва навиштаҳо ҷояшон мемонанд", async () => {
    const r = await ask(async () => { throw new Error("An unexpected response was received from the server."); });
    expect(r).toEqual({ ok: false, error: "Сервер ҷавоб надод. Боз кӯшиш кунед." });
    expect(reload).not.toHaveBeenCalled();
  });
  it("сайт нав нашр шуд: гуфта мешавад ва саҳифа як бор аз нав кушода мешавад", async () => {
    const old = () => ask(async () => { throw new UnrecognizedActionError("Server Action not found"); });
    expect(await old()).toMatchObject({ ok: false, error: expect.stringContaining("Сайт нав шуд") });
    await vi.advanceTimersByTimeAsync(2000);
    expect(reload).toHaveBeenCalledTimes(1);
    await old();
    await vi.advanceTimersByTimeAsync(2000);
    expect(reload).toHaveBeenCalledTimes(1); // даври беохир нест
  });
  it("redirect() дар амал кор мекунад", async () => {
    await expect(ask(async () => redirect("/"))).rejects.toMatchObject({ digest: expect.stringContaining("NEXT_REDIRECT") });
  });
});

describe("интизории дароз", () => {
  it("баъди 8 сония «суст», баъди ҷавоб не", () => {
    const seen: boolean[] = [];
    const off = onSlow(() => seen.push(isSlow()));
    const quick = waiting(), long = waiting();
    vi.advanceTimersByTime(7999);
    quick();
    expect(isSlow()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(isSlow()).toBe(true);
    long();
    long(); // ду бор тамом шудан ҳисобро вайрон намекунад
    expect(isSlow()).toBe(false);
    expect(seen).toEqual([true, false]);
    off();
  });
});

describe("once: қисми вазнин як бор бор мешавад", () => {
  it("баъди хато боз кӯшиш мекунад", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 200 })));
    const load = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error("Failed to load chunk /_next/static/chunks/a1.js")).mockResolvedValue("файл");
    const get = once(load);
    await expect(get()).rejects.toThrow("Failed to load chunk");
    await expect(get()).resolves.toBe("файл");
    await get();
    expect(load).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(10);
    expect(reload).not.toHaveBeenCalled(); // файл дар сервер ҳаст: интернет буд
  });
  it("файл дар сервер дигар нест: сайт аз нав кушода мешавад", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    await expect(once(async () => { throw new Error("Failed to load chunk /_next/static/chunks/old.js from module 1"); })()).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10);
    expect(fetch).toHaveBeenCalledWith("/_next/static/chunks/old.js", expect.objectContaining({ method: "HEAD" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
