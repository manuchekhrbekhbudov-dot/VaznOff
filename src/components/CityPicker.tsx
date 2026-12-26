"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IconCheck, IconChevron } from "./icons";

type City = { id: number; name: string };

/**
 * Интихоби шаҳр бо «шишаи моеъ»: майдон ва рӯйхати шишагӣ зери он (дар ҷараёни саҳифа, то ҳеҷ ҷо набурад).
 * Клавиатура: тирчаҳо, Home/End, Enter, Escape.
 */
export function CityPicker({ id, value, onChange, cities, invalid }: {
  id: string; value: number | null; onChange: (v: number | null) => void; cities: City[]; invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = cities.find((c) => c.id === value);

  useEffect(() => {
    if (!open) return;
    const list = ref.current?.querySelector<HTMLElement>('[role="listbox"]');
    const on = list?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? list?.querySelector<HTMLButtonElement>('[role="option"]');
    on?.focus({ preventScroll: true });
    if (list && on) list.scrollTop = on.offsetTop - list.clientHeight / 2 + on.offsetHeight / 2;
    const out = (e: Event) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", out);
    document.addEventListener("focusin", out);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("focusin", out); };
  }, [open]);

  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]')];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    all[Math.max(0, Math.min(all.length - 1, next))]?.focus();
  }

  return (
    <div ref={ref}>
      <button ref={button} type="button" id={id} role="combobox" aria-haspopup="listbox" aria-expanded={open}
        aria-controls={listId} aria-invalid={invalid || undefined} onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); } }}
        className={`city-field ${invalid ? "border-danger" : ""}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0 text-brand">
          <path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" />
        </svg>
        {current
          ? <span key={current.id} data-xl="city" className="min-w-0 flex-1 truncate text-left font-semibold">{current.name}</span>
          : <span key="none" className="min-w-0 flex-1 truncate text-left">— Интихоб кунед —</span>}
        <IconChevron size={18} className={`shrink-0 transition-transform duration-200 ease-premium ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open && (
        <div id={listId} role="listbox" aria-labelledby={id} onKeyDown={onKey} className="city-list">
          {cities.map((c) => (
            <button key={c.id} type="button" role="option" aria-selected={c.id === value} tabIndex={-1}
              onClick={() => { onChange(c.id); close(); }} className="city-option">
              <span data-xl="city">{c.name}</span>
              {c.id === value && <IconCheck size={18} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
