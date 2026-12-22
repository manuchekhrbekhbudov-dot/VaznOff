import { ExerciseFigure, hasExerciseFigure } from "./ExerciseFigure";
import { IconDumbbell } from "./icons";

/** Расми хурди машқ барои рӯйхатҳо: акси админ ё одамча (беҳаракат, то саҳифа сабук монад) */
export function ExerciseThumb({ slug, image, className = "", label = "" }: { slug: string; image?: string | null; className?: string; label?: string }) {
  const cls = `h-[60px] w-[76px] shrink-0 overflow-hidden rounded-xl ${className}`;
  // аксҳо аз захираи худи мо, ҳангоми бор кардан фишурда мешаванд
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt={label} loading="lazy" className={`${cls} object-cover`} />;
  if (hasExerciseFigure(slug)) return <ExerciseFigure slug={slug} label={label} still className={`fig-comic ${cls}`} />;
  return <span className={`${cls} grid place-items-center bg-muted text-fg-subtle`}><IconDumbbell size={24} /></span>;
}
