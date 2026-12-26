import { afterEach, describe, expect, it, vi } from "vitest";
import { dbFetch, readClaims } from "./wait";

type Auth = Parameters<typeof readClaims>[0];
const auth = (answer: () => Promise<unknown>) => ({ getClaims: answer }) as unknown as Auth;

describe("Supabase ҷавоб намедиҳад", () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("«ворид нашудааст» ва «ҷавоб надод» ду чизи гуногунанд", async () => {
    expect(await readClaims(auth(async () => ({ data: { claims: { sub: "a" } }, error: null })))).toEqual({ claims: { sub: "a" }, unsure: false });
    expect(await readClaims(auth(async () => ({ data: null, error: null })))).toEqual({ claims: null, unsure: false });
    expect(await readClaims(auth(async () => ({ data: null, error: { name: "AuthApiError" } })))).toEqual({ claims: null, unsure: false });
    expect(await readClaims(auth(async () => ({ data: null, error: { name: "AuthRetryableFetchError" } })))).toEqual({ claims: null, unsure: true });
  });
  it("хомӯшӣ: баъди 8 сония интизориро бас мекунем", async () => {
    vi.useFakeTimers();
    const r = readClaims(auth(() => new Promise(() => {})));
    await vi.advanceTimersByTimeAsync(8000);
    expect(await r).toEqual({ claims: null, unsure: true });
  });
  it("дархост ҳадди вақт дорад, қатъи худи дархост ҳам кор мекунад", async () => {
    const seen: AbortSignal[] = [];
    vi.stubGlobal("fetch", async (_: unknown, init: RequestInit) => { seen.push(init.signal!); return new Response("ok"); });
    const own = new AbortController();
    await dbFetch("https://x.supabase.co/rest/v1/foods");
    await dbFetch("https://x.supabase.co/rest/v1/foods", { signal: own.signal });
    expect(seen.map((s) => s.aborted)).toEqual([false, false]);
    own.abort();
    expect(seen.map((s) => s.aborted)).toEqual([false, true]);
  });
});
