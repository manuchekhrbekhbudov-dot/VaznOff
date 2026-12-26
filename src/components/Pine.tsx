import type { CSSProperties } from "react";
import { RestAway } from "./RestAway";

const TIERS = ["M50 14 L74 50 Q62 47 50 51 Q38 47 26 50 Z", "M50 34 L84 80 Q67 76 50 81 Q33 76 16 80 Z", "M50 58 L94 114 Q72 109 50 115 Q28 109 6 114 Z"];
const SNOWY = ["M50 14 L62 32 Q56 30 52 35 Q47 30 38 32 Z", "M22 72 L16 80 Q33 76 50 81 Q67 76 84 80 L78 72 Q64 71 50 76 Q36 71 22 72 Z", "M13 105 L6 114 Q28 109 50 115 Q72 109 94 114 L87 105 Q70 103 50 109 Q30 103 13 105 Z"];
const LIGHTS = [[44, 44, 0], [59, 46, 1], [34, 66, 2], [52, 63, 0], [68, 68, 1], [24, 95, 1], [42, 91, 2], [60, 93, 0], [77, 96, 2], [50, 104, 1]] as const;
const COLORS = ["#ffc24d", "#ff6b5e", "#ffffff"];

/**
 * Арчаи барфпӯш. lights — чароғакҳо ва ситора (Соли нав), бе он — арчаи ҷангал.
 * Ҳар ранги чароғак SVG-и алоҳида аст: танҳо opacity-и он иваз мешавад ва худи арча аз нав кашида намешавад.
 * mist — поёни арча дар туман гум мешавад (саҳифаи аввал: рақами вазн аз болояш мегузарад).
 */
export function Pine({ lights = false, mist = false, className = "", style }: { lights?: boolean; mist?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden="true" className={`pine ${mist ? "is-mist" : ""} ${className}`} style={style}>
      <svg viewBox="0 0 100 130" focusable="false">
        <path d="M45 112h10v15H45z" fill="#6b4423" />
        {[2, 1, 0].map((i) => <g key={i}><path d={TIERS[i]} fill={["#22a559", "#189048", "#12763a"][i]} /><path d={SNOWY[i]} fill="#f3fff8" /></g>)}
        {lights && <path d="M50 0l3.6 7.6 8.4 1.1-6.2 5.8 1.6 8.3L50 18.7l-7.4 4.1 1.6-8.3L38 8.7l8.4-1.1z" fill="#ffc24d" />}
      </svg>
      {lights && COLORS.map((color, c) => (
        <svg key={color} viewBox="0 0 100 130" focusable="false" className={`tw tw-${c}`}>
          {LIGHTS.filter((l) => l[2] === c && !(mist && l[1] > 70)).map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.3" fill={color} />)}
        </svg>
      ))}
    </span>
  );
}

export function Hills() {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true" className="hills">
      <path d="M0 34 C60 8 120 20 180 32 S310 50 400 18 V60 H0 Z" fill="#8fd3ad" opacity=".5" />
      <path d="M0 46 C70 26 150 46 230 44 S350 28 400 38 V60 H0 Z" fill="#eefbf3" />
    </svg>
  );
}

/** Ҷангали барфпӯш дар поёни саҳифаҳои меҳмон: [чап %, поён px, баландӣ px] */
const FOREST = [[3, 34, 66], [15, 24, 88], [29, 30, 54], [66, 26, 60], [78, 22, 92], [92, 32, 70]] as const;
export function WinterFoot() {
  return (
    <div className="winter-foot" aria-hidden="true">
      {FOREST.map(([left, bottom, height], i) => <span key={left}><Pine lights={i === 4} style={{ left: `${left}%`, bottom, height, animationDelay: `${-i * 0.7}s` }} /></span>)}
      <Hills />
      <RestAway />
    </div>
  );
}
