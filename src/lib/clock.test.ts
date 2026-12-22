import { describe, expect, it } from "vitest";
import {
  coachAdvance, coachIdle, coachPause, coachResume, coachSeconds, countdownIdle, countdownLeftMs, countdownPause,
  countdownResume, countdownStart, isCoachState, isCountdown, type CoachState,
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
