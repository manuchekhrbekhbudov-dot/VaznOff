"use client";

import { useEffect, useState } from "react";
import { countParts, newYearAt, seasonAt } from "@/lib/season";
import { calm, fireworks, shedSnow } from "./fx";
import { Hills, Pine } from "./Pine";
import { RestAway } from "./RestAway";
import { Snow } from "./Winter";

const UNITS = ["рӯз", "соат", "дақ", "сон"] as const;

/** Арчаро пахш кунед: меҷунбад, барфаш мерезад ва чароғакҳояш медурахшанд */
function shake(tree: HTMLElement) {
  shedSnow(tree);
  if (calm()) return;
  tree.firstElementChild?.animate([0, -7, 6, -4.5, 3, -1.5, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 760, easing: "ease-out" });
  tree.querySelectorAll(".tw").forEach((l, i) => l.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 260, iterations: 5, delay: i * 90 }));
}

/** Картаи Соли нав: то 31 декабр ҳисоби вақт, аз 1 то 13 январ табрик бо мушак. Дигар вақт ҳеҷ чиз нишон намедиҳад. */
export function NewYear({ className = "" }: { className?: string }) {
  // вақт танҳо дар браузер маълум аст: саҳифаи аввал статикӣ аст
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0), t = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const ny = now === null ? null : newYearAt(now);
  const here = !!ny && ny.left <= 0;
  // мушак як бор дар ҳар кушодани сайт, на дар ҳар гузариш ба «Имрӯз»
  useEffect(() => {
    if (!here || seasonAt(Date.now()) !== "newyear") return;
    try {
      if (sessionStorage.getItem("vz-newyear")) return;
      sessionStorage.setItem("vz-newyear", "1");
    } catch { /* хотира баста аст: мушак бошад */ }
    fireworks(9);
  }, [here]);
  const parts = ny && countParts(ny.left);

  return (
    <section aria-label="Соли нав" className={`new-year ${className}`}>
      <span className="aurora" aria-hidden="true"><i /><i /><i /></span>
      <Hills />
      <Pine className="ny-pine-far" />
      <Snow count={24} big={12} />
      <button type="button" aria-label="Арчаро ҷунбонед" className="ny-tree" onClick={(e) => shake(e.currentTarget)}><Pine lights className="ny-pine" /></button>
      <div className="ny-text">
        {here ? (
          <>
            <h2 className="ny-title">Соли нав муборак!</h2>
            <p>Саломатӣ ва хушбахтӣ ба хонаи шумо</p>
          </>
        ) : (
          <>
            <h2 className="ny-title">То Соли нав монд</h2>
            <p className="ny-count" role="timer" aria-live="off">
              {UNITS.map((u, i) => (
                <span key={u}><b><span key={parts?.[i] ?? "-"}>{parts ? (i ? String(parts[i]).padStart(2, "0") : parts[i]) : "–"}</span></b><small>{u}</small></span>
              ))}
            </p>
          </>
        )}
      </div>
      <RestAway />
    </section>
  );
}
