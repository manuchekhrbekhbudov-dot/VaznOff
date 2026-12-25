import { describe, expect, it } from "vitest";
import { SEASON_JS, countParts, newYearAt, seasonAt } from "./season";

const at = (s: string) => Date.parse(`${s}+05:00`);

describe("мавсим", () => {
  it("барф аз 1 декабр то охири феврал, Соли нав аз 10 декабр то 13 январ", () => {
    const cases: [string, string | null][] = [
      ["2026-11-30T23:59:59", null], ["2026-12-01T00:00:00", "winter"], ["2026-12-09T23:59:59", "winter"], ["2026-12-10T00:00:00", "newyear"],
      ["2026-12-31T23:59:59", "newyear"], ["2027-01-01T00:00:00", "newyear"], ["2027-01-13T23:59:59", "newyear"], ["2027-01-14T00:00:00", "winter"],
      ["2028-02-29T23:59:59", "winter"], ["2027-03-01T00:00:00", null], ["2027-07-15T12:00:00", null],
    ];
    for (const [t, want] of cases) expect(seasonAt(at(t)), t).toBe(want);
  });

  it("ҳисоби браузер (пеш аз намоиш) бо ҳисоби сервер як аст", () => {
    const js = new Function(`return ${SEASON_JS}`)() as (t: number) => string;
    for (let t = at("2026-11-01T00:00:00"); t < at("2028-04-01T00:00:00"); t += 6 * 3600_000 + 1000) expect(js(t) || null, new Date(t).toISOString()).toBe(seasonAt(t));
  });

  it("ҳисоб то Соли нав бо вақти Душанбе", () => {
    expect(newYearAt(at("2026-12-31T23:59:59"))).toEqual({ year: 2027, left: 1000 });
    expect(newYearAt(at("2027-01-01T00:00:00"))).toEqual({ year: 2027, left: 0 });
    expect(countParts(newYearAt(at("2026-12-25T10:20:30")).left)).toEqual([6, 13, 39, 30]);
    expect(countParts(0)).toEqual([0, 0, 0, 0]);
  });
});
