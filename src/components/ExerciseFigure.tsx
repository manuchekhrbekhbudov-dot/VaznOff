import type { CSSProperties } from "react";
import { renderFigure, renderFrame, renderStatic } from "@/lib/exercise-figure/model";
import { FIGURES } from "@/lib/exercise-figure/poses";

const cache = new Map<string, { moving: string; still: string }>();

function svgFor(slug: string) {
  const hit = cache.get(slug);
  if (hit) return hit;
  const fig = FIGURES[slug];
  if (!fig) return null;
  const out = { moving: renderFigure(fig), still: renderStatic(fig) };
  cache.set(slug, out);
  return out;
}

/** Барои экрани калон: SVG бо суръати дигар ва кадрҳои алоҳида (одамчаҳои ҳозира тағйир намеёбанд) */
export function figureSvgs(slug: string, slow = 1) {
  const fig = FIGURES[slug];
  if (!fig) return null;
  const n = fig.frames.length;
  const last = n > 2 ? Math.floor(n / 2) : 1;
  return {
    moving: slow === 1 ? svgFor(slug)!.moving : renderFigure({ ...fig, dur: (fig.dur ?? 1.7 * n) * slow }),
    still: svgFor(slug)!.still,
    start: renderFrame(fig, 0),
    end: n > 1 && !fig.hold ? renderFrame(fig, last) : null,
  };
}

export function hasExerciseFigure(slug: string) {
  return slug in FIGURES;
}

export const figureColors = {
  "--fig-body": "var(--color-fg)",
  "--fig-far": "var(--color-fg-subtle)",
  "--fig-eq": "var(--color-line-strong)",
  "--fig-acc": "var(--color-brand)",
  "--fig-floor": "var(--color-line)",
  "--fig-bg": "var(--color-surface)",
} as CSSProperties;

/** Дар болои заминаи сабзи бренд: футболкаи сафед, то аз замина ҷудо намояд */
const onBrand = {
  "--fig-body": "#ffffff",
  "--fig-far": "rgb(255 255 255 / 0.55)",
  "--fig-eq": "rgb(255 255 255 / 0.4)",
  "--fig-acc": "#ffffff",
  "--fig-floor": "rgb(255 255 255 / 0.3)",
  "--fig-bg": "#15803d",
  "--fig-shirt": "#ffffff",
  "--fig-shirt-2": "#dcfce7",
  "--fig-pants": "#14532d",
  "--fig-pants-2": "#0f3d22",
  "--fig-shoe": "#ffffff",
  "--fig-shoe-2": "#dcfce7",
  "--fig-iron": "#0f3d22",
  "--fig-shadow": "rgb(0 0 0 / 0.18)",
} as CSSProperties;

/**
 * Расми ҳаракаткунандаи машқ (худи барнома мекашад). Агар корбар «ҳаракати кам»-ро
 * дар телефонаш фаъол карда бошад, расми беҳаракат нишон дода мешавад: ҳолати аввал хира, охир равшан.
 */
export function ExerciseFigure({ slug, label, className = "", tone = "default", still = false }: {
  slug: string; label: string; className?: string; tone?: "default" | "onBrand";
  /** Танҳо расми беҳаракат (барои рӯйхатҳои дароз — саҳифа сабук мемонад) */
  still?: boolean;
}) {
  const svg = svgFor(slug);
  if (!svg) return null;
  const fill = "h-full w-full [&>svg]:h-full [&>svg]:w-full";
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  if (still) return (
    <div {...a11y} className={className} style={tone === "onBrand" ? onBrand : figureColors}>
      <div className={fill} dangerouslySetInnerHTML={{ __html: svg.still }} />
    </div>
  );
  return (
    <div {...a11y} className={className} style={tone === "onBrand" ? onBrand : figureColors}>
      {/* SVG-ро худи код месозад (аз маълумоти корбар нест) */}
      <div className={`${fill} motion-reduce:hidden`} dangerouslySetInnerHTML={{ __html: svg.moving }} />
      <div className={`${fill} hidden motion-reduce:block`} dangerouslySetInnerHTML={{ __html: svg.still }} />
    </div>
  );
}
