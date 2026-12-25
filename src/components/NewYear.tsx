"use client";

import { useEffect, useState } from "react";
import { countParts, newYearAt, seasonAt } from "@/lib/season";
import { fireworks } from "./fx";
import { Hills, Pine } from "./Pine";
import { Snow } from "./Winter";

const UNITS = ["рӯз", "соат", "дақ", "сон"] as const;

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
      <Pine lights className="ny-pine" />
      <Snow count={24} big={12} />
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
    </section>
  );
}
