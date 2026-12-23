import { describe, expect, it } from "vitest";
import { cleanMessage, cleanRoute, decide, formatAlert, HOUR_MS, isNoise, MAX_BROWSER_PER_HOUR, MAX_PER_HOUR, parseLog, REPEAT_MS, type AlertLog, type SiteError } from "./error-alert";

const E = (message: string, place: SiteError["place"] = "page"): SiteError => ({ place, route: "/(app)/food/page", message });
const T = Date.UTC(2026, 11, 23, 7, 5);

describe("хабари хато: маълумоти шахсӣ намеравад", () => {
  it("рақам, id, почта, суроға ва калид пӯшонида мешаванд", () => {
    const s = cleanMessage("user +992 900 00 00 01 9000000019 a@b.tj 3f2b8c1e-1111-4222-8333-444455556666 https://x.co/bot1:abc sb_secret_abcdefghijklmnopqrstuvwxyz");
    expect(s).not.toMatch(/\d{5}|@|https?:|sb_secret|3f2b8c1e/);
    expect(s).toContain("<рақам>");
  });
  it("матни дароз кӯтоҳ, матни холӣ «номаълум»", () => {
    expect(cleanMessage("хато ".repeat(200)).length).toBe(200);
    expect(cleanMessage("  ")).toBe("номаълум");
  });
  it("роҳи саҳифа бе параметр ва бе id", () => {
    expect(cleanRoute("/(app)/food/page")).toBe("/food");
    expect(cleanRoute("/trainer/3f2b8c1e-1111-4222-8333-444455556666?phone=900")).toBe("/trainer/[id]");
    expect(cleanRoute("/(app)/trainer/[id]/page")).toBe("/trainer/[id]");
    expect(cleanRoute("/(public)/page")).toBe("/");
  });
  it("HTML-и бегона дар паём кор намекунад", () => {
    expect(formatAlert(E("<b>x</b> & <a>"), new Date(T), 0)).toContain("&lt;b&gt;x&lt;/b&gt; &amp;");
  });
});

describe("хабари хато: на зиёда аз ҳад", () => {
  it("ҳамон хато баъди 30 дақиқа бо шумораи такрор", () => {
    let r = decide({}, E("a"), T);
    expect(r.send).toBe(true);
    r = decide(r.log, E("a"), T + 1000); expect(r.send).toBe(false);
    r = decide(r.log, E("a"), T + 2000); expect(r.send).toBe(false);
    r = decide(r.log, E("a"), T + REPEAT_MS); expect(r).toMatchObject({ send: true, missed: 2 });
  });
  it("дар як соат на зиёда аз ҳад, баъд боз кушода", () => {
    let log: AlertLog = {}; let sent = 0;
    for (let i = 0; i < 40; i++) { const r = decide(log, E(`хато ${String.fromCharCode(1072 + i)}`), T + i); log = r.log; if (r.send) sent++; }
    expect(sent).toBe(MAX_PER_HOUR);
    expect(decide(log, E("дигар"), T + HOUR_MS + 100).send).toBe(true);
  });
  it("хабарҳои браузер (аз меҳмон ҳам меоянд) хабари серверро намебанданд", () => {
    let log: AlertLog = {}; let sent = 0;
    for (let i = 0; i < 40; i++) { const r = decide(log, E(`b ${String.fromCharCode(1072 + i)}`, "browser"), T + i); log = r.log; if (r.send) sent++; }
    expect(sent).toBe(MAX_BROWSER_PER_HOUR);
    expect(decide(log, E("сервер"), T + 100).send).toBe(true);
  });
  it("рӯйхати вайрон ё кӯҳна халал намерасонад", () => {
    for (const x of [null, "", "[]", "{", '{"a":1}', '{"a":{"at":"x"}}', '{"a":null}']) expect(parseLog(x)).toEqual({});
    expect(Object.keys(decide({ old: { at: T - 25 * HOUR_MS, missed: 3 } }, E("a"), T).log)).toHaveLength(1);
  });
  it("хатоҳои интернети корбар ва саҳифаи кӯҳна хабар нестанд", () => {
    for (const x of ["ResponseAborted", "Loading chunk 5 failed", "TypeError: Failed to fetch", 'Failed to find Server Action "x"']) expect(isNoise(x)).toBe(true);
    expect(isNoise("DB no answer: AbortError: aborted")).toBe(false);
    expect(isNoise("TimeoutError: The operation was aborted due to timeout")).toBe(false);
  });
});

it("паём бо забони оддӣ ва вақти Душанбе", () => {
  const s = formatAlert({ ...E("DB no answer"), digest: "123" }, new Date(T), 4);
  expect(s).toContain("Ҷой: /food (саҳифа кушода нашуд)");
  expect(s).toContain("База ҷавоб надод");
  expect(s).toContain("23.12, 12:05");
  expect(s).toContain("боз 4 бор");
});
