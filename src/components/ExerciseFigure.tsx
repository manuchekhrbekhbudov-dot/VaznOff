import type { CSSProperties } from "react";
import { renderFigure, renderStatic } from "@/lib/exercise-figure/model";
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

export function hasExerciseFigure(slug: string) {
  return slug in FIGURES;
}

const colors = {
  "--fig-body": "var(--color-fg)",
  "--fig-far": "var(--color-fg-subtle)",
  "--fig-eq": "var(--color-line-strong)",
  "--fig-acc": "var(--color-brand)",
  "--fig-floor": "var(--color-line)",
  "--fig-bg": "var(--color-surface)",
} as CSSProperties;

/**
 * Расми ҳаракаткунандаи машқ (худи барнома мекашад). Агар корбар «ҳаракати кам»-ро
 * дар телефонаш фаъол карда бошад, расми беҳаракат нишон дода мешавад: ҳолати аввал хира, охир равшан.
 */
export function ExerciseFigure({ slug, label, className = "" }: { slug: string; label: string; className?: string }) {
  const svg = svgFor(slug);
  if (!svg) return null;
  const fill = "h-full w-full [&>svg]:h-full [&>svg]:w-full";
  return (
    <div role="img" aria-label={label} className={className} style={colors}>
      {/* SVG-ро худи код месозад (аз маълумоти корбар нест) */}
      <div className={`${fill} motion-reduce:hidden`} dangerouslySetInnerHTML={{ __html: svg.moving }} />
      <div className={`${fill} hidden motion-reduce:block`} dangerouslySetInnerHTML={{ __html: svg.still }} />
    </div>
  );
}
