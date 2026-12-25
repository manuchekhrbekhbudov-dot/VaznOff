"use client";

import { useEffect, useRef, type RefObject } from "react";
import { barPull, isStill, landOn, lensAt, overTab, reach, speed, stepLens, type Lens, type Trail } from "@/lib/lens";
import { calm } from "./fx";
import { haptic } from "./haptic";

/** Ангушт ин қадар истод — линза бардошта мешавад (пахши оддӣ аз ин кӯтоҳтар аст) */
const HOLD_MS = 160;
/** Ё ин қадар пиксел ба паҳлу рафт */
const SLOP = 6;
/** Ангушт ин қадар аз меню дур рафт: ҳеҷ чиз кушода намешавад */
const AWAY = 110;

/**
 * Менюро бо ангушт доштан ва кашидан мумкин аст: линза бардошта мешавад, аз паси ангушт меравад, ва дар кадом тугма
 * раҳо кунед, ҳамон саҳифа кушода мешавад. Пахши оддӣ, клавиатура ва хонандаи экран кори худи пайвандҳост.
 *
 * at — тугмаи саҳифаи кушода (−1, агар нест). onOver — кадом тугма ҳоло зери линза аст (null — ангушт нест).
 * Ҷои линза дар ҳар кадр рост ба CSS навишта мешавад, бе React, ва танҳо ба унсурҳое, ки иваз мешаванд: линза, нусхаи
 * сафед ва нишонаҳои наздик. Агар онро ба худи меню нависем, браузер ҳамаи нишонаҳоро аз нав ҳисоб мекунад.
 */
export function useLensDrag(count: number, at: number, onOver: (i: number | null) => void): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef({ at, onOver });
  useEffect(() => { live.current = { at, onOver }; });

  useEffect(() => {
    const el = box.current, row = el?.querySelector("ul");
    if (!el || !row) return;
    const buzz = haptic(el), { pad } = buzz, stop = new AbortController(), on = { signal: stop.signal, passive: true };
    const links = () => el.querySelectorAll<HTMLAnchorElement>("ul a");

    let finger: number | null = null, held = false, strayed = false, over: number | null = null;
    let left = 0, unit = 1, x0 = 0, y0 = 0, y = 0, aim = 0;
    let lens: Lens = lensAt(0.5), trail: Trail = [], raf = 0, last = 0, mute = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;

    const drop = el.querySelector<HTMLElement>(".tabbar-drop")!, glass = [drop, el.querySelector<HTMLElement>(".tabbar-copy")!];
    const icons = [...el.querySelectorAll<HTMLElement>(".tab-icon")];
    const put = (e: HTMLElement, name: string, v: string) => { if (e.style.getPropertyValue(name) !== v) e.style.setProperty(name, v); };
    const paint = () => {
      const c = (lens.a + lens.b) / 2, pull = barPull(aim, count);
      for (const g of glass) { put(g, "--x1", lens.a.toFixed(3)); put(g, "--x2", lens.b.toFixed(3)); }
      icons.forEach((e, i) => put(e, "--near", Math.max(0, 1 - Math.abs(c - (i % count) - 0.5)).toFixed(2)));
      put(el, "translate", pull ? `${pull.toFixed(1)}px` : "none");
    };
    const frame = (t: number) => {
      const c = reach(aim, count);
      lens = stepLens(lens, c, (t - last) / 1000);
      last = t;
      paint();
      raf = isStill(lens, c) ? 0 : requestAnimationFrame(frame);
    };
    const follow = () => {
      // «ҳаракати кам» ё телефони заиф: бе фанар, рост зери ангушт
      if (calm() || document.documentElement.dataset.slow) { lens = lensAt(reach(aim, count)); paint(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    const press = (i: number | null) => links().forEach((a, k) => a.toggleAttribute("data-down", k === i));
    const enter = (i: number) => {
      if (i === over) return;
      strayed ||= over !== null;
      over = i;
      live.current.onOver(i);
      buzz.tick();
    };
    const open = (i: number) => links()[i]?.click();

    const measure = () => { const r = row.getBoundingClientRect(); left = r.left; unit = r.width / count || 1; };
    const track = (x: number, yy: number) => { aim = (x - left) / unit; y = yy; trail = [...trail.slice(-7), [performance.now(), aim]]; };

    /** Линза аз ҷои ҳозирааш бардошта мешавад (шояд ҳанӯз баъди пахши пештара дар роҳ аст) */
    const lift = () => {
      clearTimeout(hold);
      held = true;
      const css = getComputedStyle(drop), home = live.current.at;
      const a = home < 0 ? reach(aim, count) - 0.5 : parseFloat(css.getPropertyValue("--x1")), b = parseFloat(css.getPropertyValue("--x2"));
      lens = { a, b: home < 0 || Number.isNaN(b) ? a + 1 : b, va: 0, vb: 0 };
      paint();
      el.dataset.held = "";
      press(null);
      if (finger !== null) el.setPointerCapture?.(finger);
      over = null;
      enter(overTab((x0 - left) / unit, count, null));
      follow();
    };

    const down = (x: number, yy: number) => {
      measure();
      x0 = x; y0 = yy; strayed = false; trail = [];
      track(x, yy);
      press(overTab(aim, count, null));
      hold = setTimeout(lift, HOLD_MS);
    };
    const move = (x: number, yy: number) => {
      track(x, yy);
      if (!held) {
        const dx = Math.abs(x - x0), dy = Math.abs(yy - y0);
        if (dy > SLOP * 2 && dy > dx) clearTimeout(hold); // саҳифаро поён мебаранд, на менюро
        if (dx < SLOP || dx < dy) return;
        lift();
      }
      enter(overTab(aim, count, over));
      follow();
    };
    /** true — ламс кашидан буд ва кораш анҷом ёфт */
    const release = (commit: boolean) => {
      clearTimeout(hold);
      press(null);
      buzz.end();
      if (!held) return false;
      cancelAnimationFrame(raf);
      raf = 0;
      held = false;
      mute = performance.now() + 500;
      // аз ин ҷо линзаро CSS ба ҷояш мебарад
      delete el.dataset.held;
      el.style.removeProperty("translate");
      for (const g of glass) { g.style.removeProperty("--x1"); g.style.removeProperty("--x2"); }
      const to = landOn(aim, speed(trail, performance.now()), count);
      // ба ҳамон тугмае, ки аз он сар кард, баргашт: фикрашро дигар кард
      if (commit && Math.abs(y - y0) < AWAY && (to !== live.current.at || !strayed)) open(to);
      over = null;
      live.current.onOver(null);
      return true;
    };

    // Клике, ки браузер худаш баъди кашидан мефиристад, саҳифаи дигарро накушояд
    addEventListener("click", (e) => {
      // detail 0 — клавиатура ё хонандаи экран: онро танҳо дар iPhone, ки ламсро худамон анҷом додем, мегузаронем
      if (!e.isTrusted || performance.now() > mute || !el.contains(e.target as Node) || (!pad && !e.detail)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, { capture: true, signal: stop.signal });
    // Android: доштани пайванд менюи браузерро мекушояд
    el.addEventListener("contextmenu", (e) => { if (held || (e as PointerEvent).pointerType === "touch") e.preventDefault(); }, { signal: stop.signal });

    const mine = (e: PointerEvent) => e.pointerId === finger;
    el.addEventListener("pointerdown", (e) => {
      if (finger !== null || !e.isPrimary || e.button !== 0 || (e.target === pad && e.pointerType === "touch")) return;
      finger = e.pointerId;
      down(e.clientX, e.clientY);
    }, on);
    el.addEventListener("pointermove", (e) => { if (mine(e)) move(e.clientX, e.clientY); }, on);
    el.addEventListener("pointerup", (e) => { if (mine(e)) { finger = null; release(true); } }, on);
    el.addEventListener("pointercancel", (e) => { if (mine(e)) { finger = null; release(false); } }, on);

    if (pad) {
      // iPhone: ламсро калиди ноаён мегирад, пас пахши оддиро ҳам худамон мекушоем
      pad.addEventListener("touchstart", (e) => {
        if (e.touches.length !== 1) { release(false); return; }
        buzz.begin();
        down(e.touches[0].clientX, e.touches[0].clientY);
      }, on);
      pad.addEventListener("touchmove", (e) => { if (e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY); }, on);
      pad.addEventListener("touchend", (e) => {
        const t = e.changedTouches[0];
        track(t.clientX, t.clientY);
        const tap = Math.abs(t.clientX - x0) < unit / 2 && Math.abs(t.clientY - y0) < AWAY / 2;
        if (!release(true) && tap && !e.touches.length) open(overTab(aim, count, null));
        mute = performance.now() + 500;
      }, on);
      pad.addEventListener("touchcancel", () => release(false), on);
      // клик бе ламс (муш ё ёрдамчии система)
      pad.addEventListener("click", (e) => { measure(); if (e.clientX) open(overTab((e.clientX - left) / unit, count, null)); }, on);
    }
    return () => { stop.abort(); clearTimeout(hold); cancelAnimationFrame(raf); buzz.remove(); };
  }, [count]);

  return box;
}
