import { Waiting } from "@/components/NetStatus";
import { Skeleton } from "@/components/ui";
import { getT } from "@/i18n/server";

/** Ҳангоми гузаштан ба саҳифаи дигар: то маълумот аз база биёяд, шакли саҳифа намоён аст */
export default async function Loading() {
  const t = await getT();
  return (
    <div role="status" aria-live="polite" data-wait className="space-y-4">
      <Waiting />
      <span className="sr-only">{t("common.loading")}</span>
      <Skeleton className="h-8 w-1/2 rounded-lg" />
      <Skeleton className="h-28 w-full rounded-[20px]" />
      <div className="grid grid-cols-3 gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-square w-full rounded-2xl" />)}</div>
      <Skeleton className="h-16 w-full rounded-[20px]" />
      <Skeleton className="h-16 w-full rounded-[20px]" />
    </div>
  );
}
