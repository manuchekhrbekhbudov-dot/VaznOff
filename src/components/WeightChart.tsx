"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { dec } from "@/lib/format";
import { weightAxis } from "@/lib/chart";
import type { WeightPoint } from "@/lib/progress";

const H = 208;
const PAD = { l: 34, r: 14, t: 30, b: 26 };
const DAY = 86400000;
const at = (date: string) => Date.parse(`${date}T00:00:00Z`);
const short = (date: string) => `${Number(date.slice(8))}.${date.slice(5, 7)}`;

/**
 * Графики вазн: як хати сабз, нуқтаи охир бо рақам. Мақсад хати канда аст ва танҳо вақте намоён мешавад, ки наздик бошад
 * (роҳи пурра дар «Хати тарозу» ҳаст). Бо ламс санаи наздиктарин ва вазн нишон дода мешавад.
 * Паҳнӣ чен карда мешавад, то матн дар телефон ва компютер як хел хонда шавад.
 */
export function WeightChart({ points, goal }: { points: WeightPoint[]; goal: number | null }) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(320);
  const [seen, setSeen] = useState(false);
  const [armed, setArmed] = useState(false);
  const fill = useId();
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // хат вақте кашида мешавад, ки график ба экран мебарояд; то он вақт пинҳон аст, вагарна ду бор намоён мешуд
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } else setArmed(true); }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const g = useMemo(() => {
    const axis = weightAxis(points.map((p) => p.kg), goal);
    const t0 = at(points[0].date), t1 = Math.max(at(points[points.length - 1].date), t0 + DAY * 6);
    const x = (date: string) => PAD.l + ((at(date) - t0) / (t1 - t0)) * (W - PAD.l - PAD.r);
    const y = (kg: number) => PAD.t + ((axis.hi - kg) / (axis.hi - axis.lo)) * (H - PAD.t - PAD.b);
    return { axis, y, xs: points.map((p) => x(p.date)), ys: points.map((p) => y(p.kg)) };
  }, [points, goal, W]);

  const last = points.length - 1;
  const line = g.xs.map((x, i) => `${i ? "L" : "M"}${x.toFixed(1)},${g.ys[i].toFixed(1)}`).join(" ");
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const sx = ((clientX - r.left) / r.width) * W;
    setHover(g.xs.reduce((best, x, i) => (Math.abs(x - sx) < Math.abs(g.xs[best] - sx) ? i : best), 0));
  };
  const dots = points.length <= 16;
  const cls = (moving: string) => (seen ? moving : armed ? "chart-hold" : "");
  const width = Math.max(1, g.xs[last] - g.xs[0]);
  // рақами охир дар тарафе, ки аз он ҷо хат намеояд: вазн кам шуд — зери нуқта, зиёд шуд — болои он
  const under = last > 0 && points[last].kg < points[last - 1].kg && g.ys[last] + 24 < H - PAD.b;

  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} height={H} className="block w-full touch-pan-y select-none" role="img"
        aria-label={`Графики вазн: аз ${dec(points[0].kg)} то ${dec(points[last].kg)} кг${goal == null ? "" : `, мақсад ${dec(goal)} кг`}`}
        onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setHover(null)}>
        {g.axis.ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={g.y(v)} y2={g.y(v)} stroke="var(--line)" strokeWidth="1" />
            <text x={PAD.l - 8} y={g.y(v) + 4} textAnchor="end" fontSize="12" fill="var(--fg-subtle)">{v}</text>
          </g>
        ))}
        {g.axis.goal != null && (
          <>
            <line x1={PAD.l} x2={W - PAD.r} y1={g.y(g.axis.goal)} y2={g.y(g.axis.goal)} stroke="var(--fg-subtle)" strokeWidth="1.5" strokeDasharray="5 4" />
            <text x={PAD.l + 4} y={g.y(g.axis.goal) - 6} fontSize="12" fontWeight="600" fill="var(--fg-muted)">мақсад {dec(g.axis.goal)}</text>
          </>
        )}
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--brand)" stopOpacity="0.28" /><stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {last > 0 && <path d={`${line} L${g.xs[last].toFixed(1)},${H - PAD.b} L${g.xs[0].toFixed(1)},${H - PAD.b} Z`} fill={`url(#${fill})`} className={cls("chart-area")} />}
        <path d={line} fill="none" pathLength={1} className={cls("chart-line")}
          stroke="var(--brand)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {hover != null && <line x1={g.xs[hover]} x2={g.xs[hover]} y1={PAD.t} y2={H - PAD.b} stroke="var(--fg-subtle)" strokeWidth="1" />}
        {seen && last > 0 && <circle className="chart-ping" cx={g.xs[last]} cy={g.ys[last]} r="5.5" fill="var(--brand)" />}
        {g.xs.map((x, i) => (dots || i === last || i === hover) && (
          <circle key={i} className={dots || i === last ? cls("chart-dot") : ""} style={{ "--at": `${Math.round(((x - g.xs[0]) / width) * 1200)}ms` } as CSSProperties} cx={x} cy={g.ys[i]} r={i === last || i === hover ? 5.5 : 4} stroke="var(--surface)" strokeWidth="2" fill="var(--brand)" />
        ))}
        <text className={cls("chart-now")} visibility={hover == null ? undefined : "hidden"} x={Math.min(W - PAD.r, g.xs[last] + 4)} y={g.ys[last] + (under ? 21 : -12)} textAnchor="end" fontSize="14" fontWeight="700" fill="var(--fg)">{dec(points[last].kg)} кг</text>
        <text x={PAD.l} y={H - 7} fontSize="12" fill="var(--fg-subtle)">{short(points[0].date)}</text>
        {last > 0 && <text x={g.xs[last]} y={H - 7} fontSize="12" fill="var(--fg-subtle)" textAnchor="end">{short(points[last].date)}</text>}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1 text-sm font-semibold text-canvas"
          style={g.xs[hover] > W / 2 ? { right: W - g.xs[hover] - 6 } : { left: g.xs[hover] - 6 }}>
          {short(points[hover].date)}: {dec(points[hover].kg)} кг
        </div>
      )}
    </div>
  );
}
