import { describe, expect, it } from "vitest";
import { dushanbeDate, dushanbeDayStartIso, formatDailyReport, parseLeft, periodDay, periodRange, reportDue } from "./admin-report";

describe("ҳисоботи шабонаи админ", () => {
  it("санаи Душанбе UTC+5 аст", () => {
    expect(dushanbeDate(new Date("2026-12-21T18:59:00Z"))).toBe("2026-12-21");
    expect(dushanbeDate(new Date("2026-12-21T19:00:00Z"))).toBe("2026-12-22");
    expect(dushanbeDayStartIso("2026-12-22")).toBe("2026-12-21T19:00:00.000Z");
  });
  it("рӯзи ҳисобот 23:00 → 23:00 аст, бе холигӣ", () => {
    expect(periodDay(new Date("2026-12-21T17:59:00Z"))).toBe("2026-12-21"); // 22:59
    expect(periodDay(new Date("2026-12-21T18:00:00Z"))).toBe("2026-12-22"); // 23:00
    expect(periodRange("2026-12-21")).toEqual(["2026-12-20T18:00:00.000Z", "2026-12-21T18:00:00.000Z"]);
    expect(periodRange("2026-12-22")[0]).toBe(periodRange("2026-12-21")[1]);
  });
  it("танҳо пас аз 23:00 ва як бор дар рӯз", () => {
    expect(reportDue(new Date("2026-12-21T17:59:00Z"), null)).toBe(false); // 22:59
    expect(reportDue(new Date("2026-12-21T18:00:00Z"), null)).toBe(true); // 23:00
    expect(reportDue(new Date("2026-12-21T18:05:00Z"), "2026-12-21")).toBe(false);
    expect(reportDue(new Date("2026-12-21T18:05:00Z"), "2026-12-20")).toBe(true);
    expect(reportDue(new Date("2026-12-21T19:30:00Z"), "2026-12-21")).toBe(false); // 00:30 рӯзи нав
  });
  it("ҳисобҳои рафтагон хато намедиҳанд", () => {
    expect(parseLeft(null)).toEqual({ client: 0, trainer: 0 });
    expect(parseLeft("bad")).toEqual({ client: 0, trainer: 0 });
    expect(parseLeft('{"client":2,"trainer":-1}')).toEqual({ client: 2, trainer: 0 });
  });
  it("матн ном, рақам ва ҳисобҳоро дорад; HTML тоза мешавад", () => {
    const t = formatDailyReport({
      day: "2026-12-21",
      newClients: [{ full_name: "Мизоҷ <b>", phone: "+992900000001" }],
      newTrainers: [],
      left: { client: 1, trainer: 0 },
      activeClients: 3, workoutsDone: 2, totalClients: 10, totalTrainers: 2,
    });
    expect(t).toContain("21.12.2026");
    expect(t).toContain("Мизоҷ &lt;b&gt; — +992900000001");
    expect(t).toContain("Омаданд (сабти ном):</b> 1");
    expect(t).toContain("Рафтанд (аккаунтро нест карданд):</b> 1");
    expect(t).toContain("10 мизоҷ · 2 тренер");
  });
});
