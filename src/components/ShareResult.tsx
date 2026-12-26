"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n/client";
import { dec } from "@/lib/format";
import type { ShareFacts } from "@/lib/share";
import { siteHost, siteUrl } from "@/lib/site";
import { IconClose, IconSend, IconShare } from "./icons";
import { Button, buttonClass } from "./ui";

const W = 1080, H = 1350, PAD = 90;
const GREEN = "#15803D", WHITE = "#FFFFFF";

/** Матнҳои расм. Canvas-ро DomTranslator намебинад, бинобар ин онҳоро худамон тарҷума мекунем. */
const lines = (f: ShareFacts) => ({
  big: f.kg ? `−${dec(f.kg.lost)} кг` : String(f.workouts),
  sub: f.kg ? `Дар ${f.weeks} ҳафта` : "тренировка иҷро шуд",
  more: f.kg && f.workouts > 0 ? `${f.workouts} тренировка иҷро шуд` : "",
  from: f.kg ? `${dec(f.kg.from)} кг` : "",
  to: f.kg ? `${dec(f.kg.to)} кг` : "",
  text: f.kg ? `Ман бо VaznOff ${dec(f.kg.lost)} кг кам кардам.` : `Ман бо VaznOff ${f.workouts} тренировка иҷро кардам.`,
});

function logo(g: CanvasRenderingContext2D, x: number, y: number, s: number, font: string) {
  g.save();
  g.translate(x, y);
  g.fillStyle = WHITE;
  g.beginPath(); g.roundRect(0, 0, s * 4.12, s * 1.36, s * 0.34); g.fill();
  g.translate(s * 0.18, s * 0.18);
  g.save();
  g.scale(s / 64, s / 64);
  g.fillStyle = "#16A34A"; g.beginPath(); g.roundRect(0, 0, 64, 64, 16); g.fill();
  g.fillStyle = WHITE;
  for (const [a, b, w, h, r] of [[9, 15, 6, 18, 2], [16, 18.5, 4.5, 11, 1.5], [20, 22.5, 24, 3, 1.5], [43.5, 18.5, 4.5, 11, 1.5], [49, 15, 6, 18, 2]]) { g.beginPath(); g.roundRect(a, b, w, h, r); g.fill(); }
  g.strokeStyle = WHITE; g.lineWidth = 5.5; g.lineCap = g.lineJoin = "round";
  g.beginPath(); g.moveTo(21, 39); g.lineTo(32, 50); g.lineTo(43, 39); g.stroke();
  g.restore();
  g.font = `800 ${s * 0.6}px ${font}`; g.textBaseline = "middle"; g.textAlign = "left";
  g.fillStyle = "#0F172A"; g.fillText("Vazn", s * 1.2, s * 0.53);
  const w = g.measureText("Vazn").width;
  g.fillStyle = "#16A34A"; g.fillText("Off", s * 1.2 + w, s * 0.53);
  g.restore();
}

/** Матнро то паҳноии лозимӣ хурд мекунад, то аз канор набарояд */
function fit(g: CanvasRenderingContext2D, text: string, weight: number, size: number, font: string, max: number) {
  g.font = `${weight} ${size}px ${font}`;
  const w = g.measureText(text).width;
  if (w > max) g.font = `${weight} ${Math.floor((size * max) / w)}px ${font}`;
}

async function draw(c: HTMLCanvasElement, f: ShareFacts, t: ReturnType<typeof lines>, weights: boolean): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const display = `${css.getPropertyValue("--font-geologica") || "sans-serif"}, sans-serif`, body = `${css.getPropertyValue("--font-onest") || "sans-serif"}, sans-serif`;
  await Promise.all([document.fonts.load(`800 100px ${display}`, `${t.big}0123456789−,`), document.fonts.load(`600 50px ${body}`, t.sub + t.more)]).catch(() => {});
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = GREEN; g.fillRect(0, 0, W, H);
  logo(g, PAD, PAD, 104, body);

  g.fillStyle = WHITE; g.textAlign = "left"; g.textBaseline = "alphabetic";
  fit(g, t.big, 800, 300, display, W - PAD * 2);
  g.fillText(t.big, PAD - 8, 640);
  fit(g, t.sub, 600, 68, body, W - PAD * 2);
  g.fillText(t.sub, PAD, 750);

  // «Хати тарозу»-и сайт: ақрабак аз аввал ба ҷои ҳозира омад. Рақамҳо танҳо бо иҷозати мизоҷ.
  const y = 870, right = W - PAD, n = 40;
  g.strokeStyle = WHITE; g.lineCap = "round";
  g.lineWidth = 10; g.beginPath(); g.moveTo(PAD, y); g.lineTo(right, y); g.stroke();
  for (let i = 0; i <= n; i++) {
    const x = PAD + ((right - PAD) * i) / n, major = i % 10 === 0;
    g.globalAlpha = major ? 1 : 0.55; g.lineWidth = major ? 8 : 5;
    g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x, y + (major ? 78 : 46)); g.stroke();
  }
  g.globalAlpha = 1; g.lineWidth = 16; g.lineJoin = "round";
  g.beginPath(); g.moveTo(right - 34, y - 52); g.lineTo(right, y - 20); g.lineTo(right + 34, y - 52); g.stroke();
  if (weights && f.kg) {
    g.font = `700 52px ${display}`;
    g.fillText(t.from, PAD, y + 146);
    g.textAlign = "right"; g.fillText(t.to, right, y + 146); g.textAlign = "left";
  }
  if (t.more) { fit(g, t.more, 600, 56, body, W - PAD * 2); g.fillText(t.more, PAD, 1120); }
  g.globalAlpha = 0.85; g.font = `600 44px ${body}`; g.fillText(siteHost(), PAD, H - PAD);
  g.globalAlpha = 1;
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("toBlob"))), "image/png"));
}

/** Расми натиҷа барои WhatsApp, Telegram ва Instagram. Дар худи телефон сохта мешавад, ба сервер чизе намеравад. */
export function ShareResult({ facts }: { facts: ShareFacts }) {
  const { locale } = useI18n();
  const box = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [weights, setWeights] = useState(false);
  const [card, setCard] = useState<{ file: File; url: string; text: string; share: boolean } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true, url = "";
    (async () => {
      let t = lines(facts);
      if (locale !== "tg") {
        const tr = (await import("@/i18n/dom/engine")).makeTranslator(locale);
        t = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, tr(v) ?? v])) as typeof t;
      }
      // Расм пешакӣ тайёр мешавад: iPhone «Фиристодан»-ро танҳо дарҳол баъди пахш мекушояд
      const file = new File([await draw(canvas.current!, facts, t, weights)], "vaznoff.png", { type: "image/png" });
      if (!live) return;
      url = URL.createObjectURL(file);
      setCard({ file, url, text: `${t.text} ${siteUrl()}`, share: !!navigator.canShare?.({ files: [file] }) });
    })().catch(() => { if (live) setError(true); });
    return () => { live = false; if (url) setTimeout(() => URL.revokeObjectURL(url), 1000); };
  }, [open, weights, facts, locale]);

  const show = () => { setError(false); setOpen(true); box.current?.showModal(); };
  const send = async () => {
    if (!card) return;
    try { await navigator.share({ files: [card.file], text: card.text }); }
    catch (e) { if ((e as Error).name !== "AbortError") setCard({ ...card, share: false }); }
  };
  const q = card ? encodeURIComponent(card.text) : "";

  return (
    <>
      <button type="button" onClick={show} className={buttonClass("secondary")}><IconShare size={20} /> Натиҷаро ба дӯстон нишон додан</button>
      <dialog ref={box} aria-labelledby="share-h" className="sheet" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="sheet-body">
          <div className="flex items-center justify-between gap-3">
            <h2 id="share-h" className="sec-title">Натиҷаи ман</h2>
            <button type="button" onClick={() => box.current?.close()} aria-label="Пӯшидан" className="grid h-11 w-11 place-items-center rounded-full bg-muted"><IconClose size={20} /></button>
          </div>
          <canvas ref={canvas} role="img" aria-label="Расми натиҷа" className="mx-auto aspect-[4/5] w-full max-w-64 rounded-2xl bg-muted" />
          {facts.kg && (
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-5 w-5 shrink-0" checked={weights} onChange={(e) => setWeights(e.target.checked)} />
              <span className="font-semibold">Вазни аввал ва ҳозираро ҳам нишон додан</span>
            </label>
          )}
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">Расм сохта нашуд. Саҳифаро аз нав кушоед.</p>}
          {card?.share ? (
            <Button onClick={send} className="min-h-14 text-lg"><IconSend size={22} /> Фиристодан</Button>
          ) : card && (
            <div className="grid grid-cols-2 gap-3">
              <a href={`https://wa.me/?text=${q}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>WhatsApp</a>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(siteUrl())}&text=${encodeURIComponent(card.text.replace(/ https?:\S+$/, ""))}`} target="_blank" rel="noopener noreferrer" className={buttonClass("secondary")}>Telegram</a>
            </div>
          )}
          {card && <a href={card.url} download="vaznoff.png" className={buttonClass(card.share ? "ghost" : "primary")}>Расмро нигоҳ доштан</a>}
          <p className="text-sm text-fg-muted">Дар расм ном, рақам ва акси шумо нест.</p>
        </div>
      </dialog>
    </>
  );
}
