"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n/client";
import { once } from "@/lib/net";

const loadEngine = once(() => import("@/i18n/dom/engine"));
const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
const SKIP = "script,style,[translate='no']";
// React гидратсияро тамом кард? (то он вақт матнро иваз кардан хатои #418 медиҳад)
const hydrated = (n: Node) => Object.keys(n).some((k) => k.startsWith("__reactFiber$"));

/**
 * Тарҷумаи русӣ/англисии саҳифаҳо. Матнҳои асосӣ дар код бо тоҷикӣ навишта шудаанд;
 * ин ҷузъ пас аз гидратсия онҳоро аз рӯи луғат (src/i18n/dom/dict.ts) иваз мекунад
 * ва тағйироти навро (паём, саҳифаи нав) бо MutationObserver пайгирӣ мекунад.
 * Барои тоҷикӣ ҳеҷ кор намекунад — луғат ҳатто бор намешавад.
 */
export function DomTranslator({ names = [] }: { names?: readonly (readonly [string, string | null])[] }) {
  const { locale } = useI18n();
  // Рӯйхат ҳар refresh объекти нав аст — танҳо андозааш эффектро аз нав оғоз мекунад
  const namesRef = useRef(names);
  const namesCount = names.length;
  useEffect(() => { namesRef.current = names; }, [names]);

  useEffect(() => {
    const root = document.documentElement;
    if (locale === "tg") {
      delete root.dataset.xl;
      return;
    }
    let stopped = false;
    let observer: MutationObserver | null = null;
    const origConfirm = window.confirm;
    const origAlert = window.alert;

    const start = async () => {
      const engine = await loadEngine().catch(() => null);
      if (stopped) return;
      if (!engine) { setTimeout(() => { if (!stopped) void start(); }, 3000); return; } // интернет канда шуд
      const { makeTranslator } = engine;
      const tr = makeTranslator(locale, namesRef.current);
      const doneText = new WeakMap<Text, string>();
      const waiting = new Set<Node>();
      let retry: ReturnType<typeof setTimeout> | null = null;
      const deadline = Date.now() + 4000;
      const later = (n: Node) => {
        waiting.add(n);
        retry ??= setTimeout(() => {
          retry = null;
          const list = [...waiting];
          waiting.clear();
          list.forEach((x) => (x.nodeType === Node.TEXT_NODE ? text(x as Text) : attrs(x as Element)));
          if (!waiting.size) delete root.dataset.xl;
        }, 120);
      };
      const ready = (n: Node) => {
        // Матни ягона фибери худро надорад — элементи волидро месанҷем
        const host = n.nodeType === Node.TEXT_NODE ? n.parentElement : n;
        if ((host && hydrated(host)) || Date.now() > deadline) return true;
        later(n);
        return false;
      };

      const ctxOf = (el: Element) => (el.closest("[data-xl='city']") ? "city" as const : undefined);
      const text = (t: Text) => {
        const v = t.nodeValue ?? "";
        if (doneText.get(t) === v) return;
        const p = t.parentElement;
        if (!p || p.closest(SKIP) || p.tagName === "TEXTAREA") return;
        const r = tr(v, ctxOf(p));
        if (r !== null && !ready(t)) return;
        if (r !== null) { doneText.set(t, r); t.nodeValue = r; }
      };
      const attrs = (el: Element) => {
        for (const a of ATTRS) {
          const v = el.getAttribute(a);
          if (!v) continue;
          const r = tr(v);
          if (r === null) continue;
          if (!ready(el)) return;
          el.setAttribute(a, r.trim());
        }
      };
      const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) return text(node as Text);
        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const el = node as Element;
        if (el.matches(SKIP)) return;
        attrs(el);
        const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => (n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
        });
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          if (n.nodeType === Node.TEXT_NODE) text(n as Text);
          else attrs(n as Element);
        }
      };
      const title = () => {
        const [head, ...rest] = document.title.split(" · ");
        const r = tr(head);
        if (r !== null) document.title = [r.trim(), ...rest].join(" · ");
      };

      window.confirm = (m?: string) => origConfirm.call(window, (m && tr(m)) || m);
      window.alert = (m?: string) => origAlert.call(window, (m && tr(String(m))) || m);

      walk(document.body);
      title();
      if (!waiting.size) delete root.dataset.xl;

      observer = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === "characterData") text(m.target as Text);
          else if (m.type === "attributes") attrs(m.target as Element);
          else m.addedNodes.forEach(walk);
        }
        title();
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    };

    // Пас аз пурра бор шудан ва гидратсия — то React матни худро бетағйир ёбад
    const kick = () => {
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(() => void start(), { timeout: 400 });
      else setTimeout(() => void start(), 50);
    };
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });

    return () => {
      stopped = true;
      delete root.dataset.xl;
      observer?.disconnect();
      window.removeEventListener("load", kick);
      window.confirm = origConfirm;
      window.alert = origAlert;
    };
  }, [locale, namesCount]);

  return null;
}
