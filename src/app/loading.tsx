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
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-2/3" />
      <div className="space-y-3 rounded-lg bg-surface p-5 shadow-1 ring-1 ring-line">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="mt-2 h-12 w-full rounded-md" />
      </div>
      <div className="space-y-3 rounded-lg bg-surface p-5 shadow-1 ring-1 ring-line">
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/6" />
      </div>
    </div>
  );
}
