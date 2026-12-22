import { photoUrl, type PhotoBucket } from "@/lib/photo";

/** Акси шахсӣ (табақ ё «пеш ва баъд»): танҳо вақте бор мешавад, ки ба экран наздик шавад. */
export function Photo({ bucket, path, alt, className }: { bucket: PhotoBucket; path: string | null; alt: string; className: string }) {
  const src = photoUrl(bucket, path);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt={alt} loading="lazy" className={className} /> : null;
}
