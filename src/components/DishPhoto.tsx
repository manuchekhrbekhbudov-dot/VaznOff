"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { calm } from "./fx";
import { IconClose, IconExpand } from "./icons";

/**
 * Акси воқеии админ: аз миёна кушода мешавад ва оҳиста ором мегирад (`.dish-live > .dish-photo` дар motion.css).
 * То акс бор нашавад, ҷояш медурахшад; агар бор нашуд, расми кашидашуда меистад.
 */
export function DishPhoto({ src, alt, eager, fallback }: { src: string; alt: string; eager: boolean; fallback: ReactNode }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (broken === src) return fallback;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- акси админ аз Supabase Storage, аллакай фишурда */}
      <img key={src} src={src} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" width={200} height={200} className="dish-photo h-full w-full"
        ref={(el) => { if (el && !el.complete) el.dataset.wait = ""; else if (el && !el.naturalWidth) setBroken(src); }}
        onLoad={(e) => { delete e.currentTarget.dataset.wait; }} onError={() => setBroken(src)} />
      <span aria-hidden="true" className="dish-glint" />
    </>
  );
}

type Dish = {
  name: string;
  /** Рақам ва воҳид: 543 ккал */
  facts: (readonly [value: string | number, unit: string])[];
  parts: { name: string; grams: string }[];
  /** Ҳамон расм, барои равзанаи калон */
  big: ReactNode;
};

/** Расми хӯрок → ангушт занед → худи расм аз ҷояш парида калон мешавад, дар зераш рақамҳо ва таркиб */
export function DishZoom({ children, className = "", ...dish }: Dish & { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const tile = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={tile} className={`relative ${className}`}>
        {children}
        <button type="button" onClick={() => setOpen(true)} aria-label={`Калон кардан: ${dish.name}`} className="fig-zoom-btn rounded-2xl">
          <span className="fig-zoom-hint is-small"><IconExpand size={15} /></span>
        </button>
      </div>
      {open && <Lightbox {...dish} tile={tile} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Парвоз байни ҷои хурд ва калон. Бо «ҳаракати кам» фавран */
function fly(tile: Element | null, pic: Element | null, back: boolean) {
  if (!tile || !pic || calm()) return null;
  const a = tile.getBoundingClientRect(), b = pic.getBoundingClientRect();
  const small = { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, big = { transform: "none" };
  return pic.animate(back ? [big, small] : [small, big], { duration: back ? 260 : 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: back ? "forwards" : "none" });
}

function Lightbox({ name, facts, parts, big, tile, onClose }: Dish & { tile: RefObject<HTMLDivElement | null>; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const pic = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current, small = tile.current;
    if (el && !el.open) el.showModal();
    fly(small, pic.current, false);
    small?.setAttribute("data-away", "");
    return () => small?.removeAttribute("data-away");
  }, [tile]);

  const close = async () => {
    const el = box.current;
    if (!el || "closing" in el.dataset) return;
    el.dataset.closing = "";
    await fly(tile.current, pic.current, true)?.finished.catch(() => null);
    // пеш аз пӯшидан: браузер фокусро ба тугмаи ҳамин расм бармегардонад
    tile.current?.removeAttribute("data-away");
    el.close();
  };

  return createPortal(
    <dialog ref={box} aria-label={name} className="dish-zoom" onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (!(e.target as Element).closest("[data-keep]")) close(); }}>
      <div ref={pic} className="dish-zoom-pic" data-keep="">{big}</div>
      <div className="dish-zoom-info" data-keep="">
        <div className="flex items-start gap-3">
          <h2 className="min-w-0 flex-1 pt-1.5 font-display text-xl font-bold leading-tight">{name}</h2>
          <button type="button" onClick={close} aria-label="Пӯшидан" className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted"><IconClose size={22} /></button>
        </div>
        <ul className="cascade flex flex-wrap gap-x-5 gap-y-1">
          {facts.map(([v, unit]) => <li key={unit}><b className="num text-2xl font-extrabold">{v}</b> <span className="text-sm text-fg-muted">{unit}</span></li>)}
        </ul>
        {parts.length > 0 && (
          <ul className="cascade flex flex-wrap gap-1.5" aria-label="Таркиб">
            {parts.map((p) => <li key={p.name} className="chip"><span>{p.name}</span>&nbsp;<b>{p.grams} г</b></li>)}
          </ul>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
