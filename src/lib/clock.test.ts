import { describe, expect, it } from "vitest";
import {
  coachAdvance, coachIdle, coachPause, coachResume, coachSeconds, countdownIdle, countdownLeftMs, countdownPause,
  countdownResume, countdownStart, intervalSegments, isCoachState, isCountdown, isRunState, mmss, runIdle, runMs, runPause, runResume, runSkip,
  segmentAt, segmentBeeps, workRest, type CoachState,
} from "./clock";

const T0 = 1_800_000_000_000;
const sec = (ms: number) => Math.ceil(ms / 1000);

describe("таймери баръакс аз рӯи соат", () => {
  const total = 60_000;
  it("вақте экран хомӯш буд, вақт рафт", () => {
    const c = countdownStart(total, T0);
    expect(sec(countdownLeftMs(c, total, T0))).toBe(60);
    // телефон 40 сония хомӯш буд — ягон «тик» набуд, вале вақт дуруст аст
    expect(sec(countdownLeftMs(c, total, T0 + 40_000))).toBe(20);
    expect(countdownLeftMs(c, total, T0 + 5 * 60_000)).toBe(0);
  });
  it("ист ва давом: вақти истода ҳисоб намешавад", () => {
    let c = countdownStart(total, T0);
    c = countdownPause(c, total, T0 + 10_000);
    expect(c).toEqual({ endsAt: null, leftMs: 50_000 });
    expect(countdownLeftMs(c, total, T0 + 999_000)).toBe(50_000);
    c = countdownResume(c, T0 + 100_000);
    expect(sec(countdownLeftMs(c, total, T0 + 130_000))).toBe(20);
  });
  it("соати телефон ба қафо равад ҳам аз ҳудуд намебарояд", () => {
    const c = countdownStart(total, T0);
    expect(countdownLeftMs(c, total, T0 - 50_000)).toBe(total);
  });
  it("маълумоти вайрон аз хотира қабул намешавад", () => {
    expect(isCountdown(countdownIdle(total), total)).toBe(true);
    expect(isCountdown(countdownStart(total, T0), total)).toBe(true);
    expect(isCountdown({ endsAt: null, leftMs: total + 1 }, total)).toBe(false);
    expect(isCountdown({ endsAt: "x", leftMs: 5 }, total)).toBe(false);
    expect(isCountdown(null, total)).toBe(false);
  });
});

describe("ёрдамчии машқ аз рӯи соат", () => {
  const work = (set: number, at: number, total = 3): CoachState => ({ phase: "work", total, set, base: 0, at });
  it("давр: сонияҳо ҳангоми экрани хомӯш ҳам мераванд", () => {
    const s = work(1, T0);
    expect(coachSeconds(s, T0 + 75_500)).toBe(75);
  });
  it("истироҳат дар пасзамина тамом шуд → давраи навбатӣ аз ҳамон лаҳза", () => {
    const rest: CoachState = { phase: "rest", total: 3, set: 1, base: 60_000, at: T0 };
    expect(coachSeconds(rest, T0 + 15_000)).toBe(45);
    const back = coachAdvance(rest, T0 + 90_000);           // мизоҷ пас аз 90 с баргашт
    expect(back).toMatchObject({ phase: "work", set: 2, at: T0 + 60_000 });
    expect(coachSeconds(back, T0 + 90_000)).toBe(30);       // давраи 2 аллакай 30 с меравад
  });
  it("ист / давом дар давр ва истироҳат", () => {
    let s = coachPause(work(1, T0), T0 + 20_000);
    expect(s).toMatchObject({ at: null, base: 20_000 });
    expect(coachSeconds(s, T0 + 500_000)).toBe(20);
    s = coachResume(s, T0 + 600_000);
    expect(coachSeconds(s, T0 + 605_000)).toBe(25);

    let r: CoachState = { phase: "rest", total: 3, set: 1, base: 60_000, at: T0 };
    r = coachPause(r, T0 + 10_000);
    expect(r).toMatchObject({ phase: "rest", at: null, base: 50_000 });
    expect(coachAdvance(r, T0 + 999_000).phase).toBe("rest");    // истодааст — тамом намешавад
  });
  it("ҳолати холӣ ва санҷиши хотира", () => {
    expect(coachIdle(3)).toEqual({ phase: "idle", total: 3, set: 1, base: 0, at: null });
    expect(coachSeconds(coachIdle(3), T0)).toBe(0);
    expect(isCoachState(work(2, T0))).toBe(true);
    expect(isCoachState({ ...work(2, T0), set: 5 })).toBe(false);
    expect(isCoachState({ ...work(2, T0), phase: "x" })).toBe(false);
  });
});

describe("давра ва HIIT: як соат барои ҳамаи порчаҳо", () => {
  // 3 машқ × 2 давр, 40 с кор / 20 с истироҳат, байни даврҳо 90 с
  const segs = intervalSegments(3, 2, 40, 20, 90);
  const total = segs.reduce((s, x) => s + x.ms, 0);
  it("тартиби порчаҳо", () => {
    expect(segs.map((s) => `${s.round}.${s.item}${s.phase[0]}${s.ms / 1000}`)).toEqual([
      "1.0w40", "1.0r20", "1.1w40", "1.1r20", "1.2w40", "1.2r90", "2.0w40", "2.0r20", "2.1w40", "2.1r20", "2.2w40",
    ]);
  });
  it("экран 3 дақиқа хомӯш буд: машқи дуруст ва вақти дуруст", () => {
    const run = runResume(runIdle, T0);
    expect(segmentAt(segs, runMs(run, T0 + 65_000))).toEqual({ index: 2, leftMs: 35_000 });
    expect(segmentAt(segs, runMs(run, T0 + 245_000))).toEqual({ index: 5, leftMs: 5_000 }); // 160…250 с: истироҳати байни даврҳо
    expect(segmentAt(segs, runMs(run, T0 + total))).toBeNull();
  });
  it("ист, давом ва гузаштан", () => {
    let run = runPause(runResume(runIdle, T0), T0 + 10_000);
    expect(runMs(run, T0 + 999_000)).toBe(10_000);
    run = runResume(run, T0 + 1_000_000);
    run = runSkip(segs, run, T0 + 1_005_000);          // 15 с аз 40 гузашт → порчаи навбатӣ
    expect(segmentAt(segs, runMs(run, T0 + 1_005_000))).toEqual({ index: 1, leftMs: 20_000 });
  });
  it("«40 с кор / 20 с истироҳат» аз матни нақша", () => {
    expect(workRest("40 с кор / 20 с истироҳат")).toEqual({ work: 40, rest: 20 });
    expect(workRest("10–12")).toBeNull();
    expect([mmss(75), mmss(5), mmss(600)]).toEqual(["1:15", "0:05", "10:00"]);
  });
  it("маълумоти вайрон қабул намешавад", () => {
    expect(isRunState({ base: 0, at: null }, total)).toBe(true);
    expect(isRunState({ base: total + 1, at: null }, total)).toBe(false);
    expect(isRunState({ base: -1, at: null }, total)).toBe(false);
    expect(isRunState("x", total)).toBe(false);
  });
});

describe("садоҳои таймер", () => {
  it("дар охири ҳар порча як садо, баъди истироҳат ва дар анҷом «оғоз»", () => {
    // 2 машқ × 2 давр, 40 с кор, 20 с истироҳат
    const beeps = segmentBeeps(intervalSegments(2, 2, 40, 20));
    expect(beeps.map((b) => b.ms / 1000)).toEqual([40, 60, 100, 120, 160, 180, 220]);
    expect(beeps.map((b) => b.go)).toEqual([false, true, false, true, false, true, true]);
    expect(segmentBeeps([])).toEqual([]);
  });
});
