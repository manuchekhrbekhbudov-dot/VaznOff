import { dishSvg, steams, type ArtPart } from "@/lib/dish-art";
import { DISH_ART_FILES, DISH_ART_VERSION } from "@/lib/dish-art-files";
import { DishPhoto } from "./DishPhoto";
import { IconFood } from "./icons";

const STEAM = ["M36 58c-7-8 7-14 0-23s6-13 1-21", "M51 54c-7-8 7-14 0-23s6-13 1-21", "M66 58c-7-8 7-14 0-23s6-13 1-21"];

/** Табақ чарх зада ба ҷояш меистад, акси воқеӣ аз миёна кушода мешавад, болои хӯроки гарм буғ мебарояд. Ҳангоми «Иваз кардан» табақи нав ҳам чарх мезанад. */
export function LiveDish({ className = "", dim = false, ...art }: Parameters<typeof DishArt>[0] & { dim?: boolean }) {
  return (
    <span key={art.image ?? art.slug ?? art.name} className={`dish-live ${dim ? "opacity-55" : ""} ${className}`}>
      {art.image
        ? <DishPhoto src={art.image} alt={art.name} eager={!!art.eager} fallback={<DishArt {...art} image={null} className="h-full w-full" />} />
        : <DishArt {...art} className="h-full w-full" />}
      {/* ҳар тори буғ SVG-и худ: онро корти графикӣ мебарад, саҳифа аз нав кашида намешавад */}
      {!dim && steams(art) && STEAM.map((d) => <svg key={d} viewBox="0 0 100 100" aria-hidden="true" className="steam"><path d={d} /><path d={d} /></svg>)}
    </span>
  );
}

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
