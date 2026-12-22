import { dec } from "@/lib/format";
import type { PublicReview } from "@/lib/data/reviews";
import { IconStar } from "./icons";

/** Ситораҳо. Миёнаи 4,5 чору ним ситораро ранг мекунад: ба боло яклухт намешавад. */
export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span role="img" aria-label={`${dec(value)} аз 5`} className="inline-flex shrink-0 gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const part = Math.min(1, Math.max(0, value - n + 1));
        return (
          <span key={n} className="relative">
            {part < 1 && <IconStar size={size} className="text-line-strong" />}
            {part > 0 && <IconStar size={size} fill="currentColor" className={`text-brand ${part < 1 ? "absolute inset-0" : ""}`} style={part < 1 ? { clipPath: `inset(0 ${Math.round(100 - part * 100)}% 0 0)` } : undefined} />}
          </span>
        );
      })}
    </span>
  );
}

/** «4,8 аз 5, 12 отзыв»: миёнаи ҳамаи отзывҳои сайт, на танҳо онҳое, ки намоёнанд */
export function Average({ average, count }: { average: number; count: number }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span aria-hidden="true" className="inline-flex"><Stars value={average} size={22} /></span>
      <span className="font-semibold">{`${dec(average)} аз 5`}</span>
      <span className="text-fg-muted">{`${count} отзыв`}</span>
    </p>
  );
}

/** Як отзыв дар сайт. Матнро худи мизоҷ навиштааст, бинобар ин он тарҷума намешавад. */
export function ReviewCard({ r, clamp = false }: { r: PublicReview; clamp?: boolean }) {
  return (
    <figure className="card flex h-full flex-col gap-3 p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <Stars value={r.rating} />
        <span className="text-xs text-fg-subtle">{r.day}</span>
      </div>
      <blockquote translate="no" className={`flex-1 whitespace-pre-line [overflow-wrap:anywhere] ${clamp ? "line-clamp-6" : ""}`}>{r.body}</blockquote>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        {r.name ? <b className="min-w-0 font-semibold [overflow-wrap:anywhere]" translate="no">{r.name}</b> : <b className="font-semibold">Мизоҷи VaznOff</b>}
        {r.lostKg != null && <span className="font-semibold text-brand-ink">{`−${dec(r.lostKg)} кг дар ${r.weeks} ҳафта`}</span>}
      </figcaption>
    </figure>
  );
}
