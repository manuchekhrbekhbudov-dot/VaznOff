import { ALL_FIGURES } from "@/lib/exercise-figure/all";
import { renderFigure, renderFrame, renderStatic, type Figure } from "@/lib/exercise-figure/model";

/** Ҳар одамча як бор кашида мешавад */
function drawn(draw: (fig: Figure) => string) {
  const cache = new Map<string, string>();
  return (slug: string): string | null => {
    const fig = ALL_FIGURES[slug];
    if (!fig) return null;
    let svg = cache.get(slug);
    if (svg === undefined) cache.set(slug, svg = draw(fig));
    return svg;
  };
}
export const movingSvg = drawn(renderFigure);
export const stillSvg = drawn(renderStatic);

/** Барои экрани калон: SVG бо суръати дигар ва кадрҳои алоҳида (одамчаҳои ҳозира тағйир намеёбанд) */
export function figureSvgs(slug: string, slow = 1) {
  const fig = ALL_FIGURES[slug];
  if (!fig) return null;
  const n = fig.frames.length;
  const last = n > 2 ? Math.floor(n / 2) : 1;
  return {
    moving: slow === 1 ? movingSvg(slug)! : renderFigure({ ...fig, dur: (fig.dur ?? 1.7 * n) * slow }),
    still: stillSvg(slug)!,
    start: renderFrame(fig, 0),
    end: n > 1 && !fig.hold ? renderFrame(fig, last) : null,
  };
}

export function hasExerciseFigure(slug: string) {
  return slug in ALL_FIGURES;
}

/**
 * Расми ҳаракаткунандаи машқ (худи барнома мекашад). Агар корбар «ҳаракати кам»-ро
 * дар телефонаш фаъол карда бошад, расми беҳаракат нишон дода мешавад: ҳолати аввал хира, охир равшан.
 */
export function ExerciseFigure({ slug, label, className = "", tone = "default", still = false }: {
  slug: string; label: string; className?: string; tone?: "default" | "onBrand";
  /** Танҳо расми беҳаракат (барои рӯйхатҳои дароз — саҳифа сабук мемонад) */
  still?: boolean;
}) {
  const stillFig = stillSvg(slug);
  if (!stillFig) return null;
  const fill = "h-full w-full [&>svg]:h-full [&>svg]:w-full";
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };
  // дар болои заминаи сабз: майкаи сафед (рангҳо дар globals.css)
  const cls = tone === "onBrand" ? `fig-on-brand ${className}` : className;
  if (still) return (
    <div {...a11y} className={cls}>
      <div className={fill} dangerouslySetInnerHTML={{ __html: stillFig }} />
    </div>
  );
  return (
    <div {...a11y} className={cls}>
      {/* SVG-ро худи код месозад (аз маълумоти корбар нест) */}
      <div className={`${fill} motion-reduce:hidden`} dangerouslySetInnerHTML={{ __html: movingSvg(slug)! }} />
      <div className={`${fill} hidden motion-reduce:block`} dangerouslySetInnerHTML={{ __html: stillFig }} />
    </div>
  );
}
