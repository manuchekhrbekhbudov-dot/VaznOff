import { stageSvg } from "@/lib/exercise-figure/stage";
import { PauseOffscreen } from "./PauseOffscreen";

/** Одамча рӯи канори карта истода машқ мекунад (сервер месозад, ба браузер танҳо SVG меравад). Бо «ҳаракати кам» ором аст. */
export function StandFigure({ slug, className = "" }: { slug: string; className?: string }) {
  return (
    <PauseOffscreen aria-hidden="true" className={`stand-figure ${className}`}>
      <div className="motion-reduce:hidden" dangerouslySetInnerHTML={{ __html: stageSvg(slug) }} />
      <div className="hidden motion-reduce:block" dangerouslySetInnerHTML={{ __html: stageSvg(slug, true) }} />
    </PauseOffscreen>
  );
}
