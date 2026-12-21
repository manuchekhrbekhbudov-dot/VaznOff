"use client";

import { useMemo, useRef, useState } from "react";

/**
 * Графики вазн: як хат (сабз), хати мақсад (хокистарии штрихдор), нуқтаи охир бо нишона.
 * Ҳангоми ламс/hover санаи наздиктарин ва вазн нишон дода мешавад.
 */
export function WeightChart({ points, goal }: { points: { date: string; kg: number }[]; goal: number }) {
  const W = 340, H = 180, padL = 34, padR = 14, padT = 14, padB = 24;
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const g = useMemo(() => {
    const t = points.map((p) => Date.parse(`${p.date}T00:00:00Z`));
    const t0 = Math.min(...t), t1 = Math.max(...t, t0 + 86400000 * 6);
    const ys = [...points.map((p) => p.kg), goal];
    let y0 = Math.floor(Math.min(...ys) - 1), y1 = Math.ceil(Math.max(...ys) + 1);
    if (y1 - y0 < 4) { y0 -= 2; y1 += 2; }
    const x = (ms: number) => padL + ((ms - t0) / (t1 - t0)) * (W - padL - padR);
    const y = (kg: number) => padT + ((y1 - kg) / (y1 - y0)) * (H - padT - padB);
    const step = Math.max(1, Math.round((y1 - y0) / 4));
    const ticks: number[] = [];
    for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) ticks.push(v);
    return { xs: t.map(x), ys: points.map((p) => y(p.kg)), y, ticks, gy: y(goal) };
  }, [points, goal]);

  if (points.length === 0) return null;
  const path = g.xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)},${g.ys[i].toFixed(1)}`).join(" ");
  const area = `${path} L${g.xs[g.xs.length - 1].toFixed(1)},${H - padB} L${g.xs[0].toFixed(1)},${H - padB} Z`;
  const last = points.length - 1;
  const fmtDate = (d: string) => { const [, m, day] = d.split("-"); return `${Number(day)}.${m}`; };

  const onMove = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const sx = ((clientX - box.left) / box.width) * W;
    let best = 0;
    g.xs.forEach((x, i) => { if (Math.abs(x - sx) < Math.abs(g.xs[best] - sx)) best = i; });
    setHover(best);
  };
  const h = hover ?? null;

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y select-none" role="img"
        aria-label={`Графики вазн: аз ${points[0].kg} то ${points[last].kg} кг, мақсад ${goal} кг`}
        onPointerMove={(e) => onMove(e.clientX)} onPointerDown={(e) => onMove(e.clientX)} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id="wc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--brand)" stopOpacity="0.22" />
            <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {g.ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={g.y(v)} y2={g.y(v)} stroke="var(--line)" strokeWidth="1" />
            <text x={padL - 6} y={g.y(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--fg-subtle)">{v}</text>
          </g>
        ))}
        <line x1={padL} x2={W - padR} y1={g.gy} y2={g.gy} stroke="var(--fg-subtle)" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x={W - padR} y={g.gy - 5} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--fg-muted)">мақсад {goal}</text>
        {points.length > 1 && <path d={area} fill="url(#wc-area)" />}
        {points.length > 1 && <path d={path} fill="none" stroke="var(--brand)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {g.xs.map((x, i) => (
          <circle key={i} cx={x} cy={g.ys[i]} r={i === last || i === h ? 5 : 3} fill={i === last ? "var(--brand)" : "var(--surface)"}
            stroke="var(--brand)" strokeWidth="2" />
        ))}
        <text x={g.xs[0]} y={H - 6} fontSize="10" fill="var(--fg-subtle)" textAnchor="start">{fmtDate(points[0].date)}</text>
        {last > 0 && <text x={g.xs[last]} y={H - 6} fontSize="10" fill="var(--fg-subtle)" textAnchor="end">{fmtDate(points[last].date)}</text>}
        {h != null && <line x1={g.xs[h]} x2={g.xs[h]} y1={padT} y2={H - padB} stroke="var(--fg-subtle)" strokeWidth="1" />}
      </svg>
      {h != null && (
        <div className="pointer-events-none absolute top-0 rounded-xl bg-fg px-2.5 py-1.5 text-xs font-bold text-canvas shadow-2"
          style={{ left: `${(g.xs[h] / W) * 100}%`, transform: `translateX(${g.xs[h] > W / 2 ? "-105%" : "5%"})` }}>
          {fmtDate(points[h].date)} · {points[h].kg} кг
        </div>
      )}
    </div>
  );
}
