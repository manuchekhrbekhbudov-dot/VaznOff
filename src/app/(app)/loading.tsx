import { Skeleton } from "@/components/ui";
import { getT } from "@/i18n/server";

/**
 * Ҳангоми гузаштан ба саҳифаи дигар фавран нишон дода мешавад (то ҷавоби сервер).
 * Инчунин ба Next.js имкон медиҳад, ки саҳифаҳоро пешакӣ (prefetch) бор кунад.
 */
export default async function Loading() {
  const t = await getT();
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">{t("common.loading")}</span>
      <Skeleton className="h-8 w-1/2 rounded-lg" />
      <Skeleton className="h-28 w-full rounded-[20px]" />
      <div className="grid grid-cols-3 gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-square w-full rounded-2xl" />)}</div>
      <Skeleton className="h-16 w-full rounded-[20px]" />
      <Skeleton className="h-16 w-full rounded-[20px]" />
    </div>
  );
}
