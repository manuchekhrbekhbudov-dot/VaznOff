import { dishSvg, type ArtPart } from "@/lib/dish-art";
import { DISH_ART_FILES, DISH_ART_VERSION } from "@/lib/dish-art-files";
import { IconFood } from "./icons";

/**
 * Акси воқеии хӯрок (агар админ бор карда бошад), вагарна расм дар услуби одамча.
 * Расмҳо файлҳои тайёр дар public/dishes мебошанд; барои хӯроки нав, ки файл надорад, расм аз таркибаш кашида мешавад.
 */
export function DishArt({ slug, name, image, parts, label, className = "", eager = false }: {
  slug: string | null; name: string; image?: string | null; parts?: readonly ArtPart[]; label?: string | null; className?: string; eager?: boolean;
}) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- акси админ аз Supabase Storage, аллакай фишурда
    return <img src={image} alt={name} loading={eager ? "eager" : "lazy"} decoding="async" width={200} height={200} className={`dish-photo ${className}`} />;
  }
  if (slug && DISH_ART_FILES.has(slug)) {
    // eslint-disable-next-line @next/next/no-img-element -- SVG, next/image онро беҳтар намекунад
    return <img src={`/dishes/${slug}.svg?v=${DISH_ART_VERSION}`} alt={`Расми хӯрок: ${name}`} loading={eager ? "eager" : "lazy"} decoding="async" width={200} height={200} className={`dish-art ${className}`} />;
  }
  // хӯроки худи тренер: таркибаш маълум нест, табақи холӣ намекашем
  if (!parts?.length) {
    return <span role="img" aria-label={`Расми хӯрок: ${name}`} className={`dish-art !grid place-items-center text-energy-ink [&>svg]:!h-1/2 [&>svg]:!w-1/2 ${className}`}><IconFood /></span>;
  }
  return (
    <div role="img" aria-label={`Расми хӯрок: ${name}`} className={`dish-art [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: dishSvg({ slug: slug ?? "custom", label: label ?? "1 табақ", parts: parts ?? [] }, `${slug ?? "custom"}-`) }} />
  );
}
