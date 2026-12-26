import type { Locale } from "../config";
import { MORE_PAGES } from "./boot";
import { baseOf, hash, translator, type DomLocale, type Translate, type XlBase, type XlPart } from "./engine";

declare global {
  interface Window {
    /** Тарҷумон кор мекунад (танҳо дар русӣ ва англисӣ) */
    vzXl?: Translate;
    /** Қисми боқимондаи луғат */
    vzMore?: XlPart;
    /** Тарҷумонро бор мекунад (boot.ts) */
    vzLang?: (l: Locale) => void;
    /** Номи машқ ва хӯрок аз база: src/app/api/names */
    vzNames?: Promise<Parameters<Translate["names"]>[0]>;
  }
}

/**
 * Тарҷумаи русӣ ва англисии саҳифа. Матнҳо дар код тоҷикӣ мебошанд, луғат (dict.ts) онҳоро дар телефон иваз мекунад.
 *
 * Скрипти алоҳида аст ва React-ро интизор намешавад: пештар саҳифа то 4 сония холӣ меистод.
 * React ҳангоми сар шудан матни саҳифаро бо матни худ (тоҷикӣ) муқоиса мекунад ва фарқ ёбад, саҳифаро аз нав месозад.
 * Барои ҳамин ба саволи React («nodeValue», «textContent») матни аслии тоҷикиро медиҳем, дар экран тарҷума меистад.
 *
 * Функсия худкифо аст: чун матн ба телефон меравад (files.ts), пас аз берун чизе истифода намекунад.
 */
function runtime(base: XlBase, main: XlPart, make: typeof translator, key: typeof hash, morePages: string, moreUrl: string) {
  if (window.vzXl) return;
  const root = document.documentElement;
  const tr = window.vzXl = make(base, key);
  tr.add(main);
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  const SKIP = "script,style,[translate='no']";
  const done = new WeakMap<Text, string>();
  const masked = new Set<Text>();
  let late = new Set<Text>();

  const alive = (n: Node) => Object.keys(n).some((k) => k.startsWith("__reactFiber$"));
  const unmask = (n: Node, prop: "nodeValue" | "textContent") => { delete (n as unknown as Record<string, unknown>)[prop]; };
  const mask = (n: Node, prop: "nodeValue" | "textContent", source: string) => Object.defineProperty(n, prop, {
    configurable: true, get: () => source, set(v: string) { unmask(n, prop); n[prop] = v; },
  });
  // Ин қисми саҳифа зинда шуд: ниқоб дигар лозим нест
  const sweep = () => {
    masked.forEach((t) => {
      const p = t.parentElement;
      if (p && !alive(p)) return;
      masked.delete(t);
      unmask(t, "nodeValue");
      if (p) unmask(p, "textContent");
    });
    if (masked.size) setTimeout(sweep, 400);
  };
  // Охирин матни саҳифа ҳанӯз пурра наомада бошад («Машқ» аз «Машқҳо»), интизор мешавем
  const cut = (n: Node | null) => {
    if (document.readyState !== "loading") return false;
    for (; n && n !== document.body; n = n.parentNode) if (n.nextSibling) return false;
    return true;
  };
  const text = (t: Text) => {
    const v = t.data, p = t.parentElement;
    if (!p || p.tagName === "TEXTAREA" || done.get(t) === v) return;
    const r = tr(v, p.closest("[data-xl='city']") ? "city" : undefined);
    if (r === null) return;
    if (cut(t)) { late.add(t); return; }
    if (!alive(p)) {
      if (!masked.size) setTimeout(sweep, 400);
      masked.add(t);
      mask(t, "nodeValue", v);
      if (p.childNodes.length === 1) mask(p, "textContent", v);
    }
    done.set(t, r);
    t.data = r;
  };
  const attrs = (el: Element) => {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      const r = v && tr(v);
      if (r) el.setAttribute(a, r.trim());
    }
  };
  const walk = (node: Node) => {
    if ((node.nodeType === 1 ? node as Element : node.parentElement)?.closest(SKIP)) return;
    if (node.nodeType === 3) return text(node as Text);
    if (node.nodeType !== 1) return;
    attrs(node as Element);
    const w = document.createTreeWalker(node, 5, (n) => (n.nodeType === 1 && (n as Element).matches(SKIP) ? 2 : 1));
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) text(n as Text);
      else attrs(n as Element);
    }
  };
  const again = () => { const list = late; late = new Set(); list.forEach((t) => { if (t.isConnected) text(t); }); };

  const ask = window.confirm, say = window.alert;
  window.confirm = (m?: string) => ask.call(window, (m && tr(m)) || m);
  window.alert = (m?: string) => say.call(window, (m && tr(String(m))) || m);

  let on = false;
  const start = () => {
    if (on) return walk(root);
    on = true;
    new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === "childList") m.addedNodes.forEach(walk);
        else if (m.type === "attributes") { if (!(m.target as Element).closest(SKIP)) attrs(m.target as Element); }
        else walk(m.target);
      }
      if (late.size) again();
    }).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    walk(root);
    document.addEventListener("DOMContentLoaded", again);
    delete root.dataset.xl;
  };

  const needMore = new RegExp(`^/(${morePages})(/|$)`).test(location.pathname);
  // Номҳо ҳамзамон бо луғат меоянд; дер монанд, саҳифа онҳоро интизор намешавад
  const names = (window.vzNames ?? Promise.resolve([])).then(tr.names);
  const more = new Promise<void>((ok) => {
    const add = () => { if (window.vzMore) tr.add(window.vzMore); ok(); };
    if (window.vzMore) return add();
    const get = () => {
      const s = document.createElement("script");
      s.src = moreUrl;
      s.onload = add;
      s.onerror = () => { s.remove(); setTimeout(get, 3000); };
      document.head.appendChild(s);
    };
    if (needMore || document.readyState === "complete") get();
    else addEventListener("load", get);
  });
  if (needMore) void Promise.all([names, more]).then(start);
  else { void names.then(start); void more.then(() => { if (on) start(); }); }
  setTimeout(() => { if (!on) start(); }, needMore ? 2500 : 700);
}

/** Матни функсия барои телефон, бе шарҳ ва фосила */
const code = (f: (...a: never[]) => unknown) => f.toString().replace(/^\s*\/\/.*\n/gm, "").replace(/^\s+/gm, "");

export const mainScript = (l: DomLocale, part: XlPart, moreUrl: string) =>
  `(${code(runtime)})(${[JSON.stringify(baseOf(l)), JSON.stringify(part), code(translator), code(hash), JSON.stringify(MORE_PAGES), JSON.stringify(moreUrl)].join()})`;
export const moreScript = (part: XlPart) => `window.vzMore=${JSON.stringify(part)}`;
