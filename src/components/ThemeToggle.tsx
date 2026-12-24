"use client";

import { BAR_COLOR } from "@/lib/season";
import { useT } from "@/i18n/client";
import { THEME_STORAGE } from "@/i18n/config";

type Theme = "light" | "dark";

/** Тугмаи офтоб/моҳ. Гузариш: доира аз ҷои тугма (View Transitions) ё fade-и 250ms. */
export function ThemeToggle() {
  const t = useT();

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const root = document.documentElement;
    const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      root.dataset.theme = next;
      root.style.colorScheme = next;
      try { localStorage.setItem(THEME_STORAGE, next); } catch { /* private mode */ }
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOR[document.documentElement.dataset.season ? "winter" : "usual"][next === "dark" ? 1 : 0]);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!reduce && doc.startViewTransition) {
      const r = e.currentTarget.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = doc.startViewTransition(apply);
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" },
        );
      }).catch(() => {});
    } else {
      root.classList.add("theme-fade");
      apply();
      window.setTimeout(() => root.classList.remove("theme-fade"), 260);
    }
  }

  return (
    <button type="button" onClick={toggle} aria-label={t("theme.toggle")} title={t("theme.toggle")}
      className="grid size-11 place-items-center rounded-full text-fg-muted transition duration-150 ease-premium hover:bg-muted hover:text-fg active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
      <svg className="theme-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <mask id="vz-moon">
          <rect width="24" height="24" fill="white" />
          <circle className="moon-mask" cx="17" cy="7" r="6" fill="black" />
        </mask>
        <circle className="sun-core" cx="12" cy="12" r="5" fill="currentColor" mask="url(#vz-moon)" />
        <g className="sun-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 1.5v2.2M12 20.3v2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M1.5 12h2.2M20.3 12h2.2M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5" />
        </g>
      </svg>
    </button>
  );
}
