import { isPhotoPath, type PhotoBucket } from "@/lib/photo";
import { createClient } from "@/lib/supabase/server";

const BUCKETS: PhotoBucket[] = ["progress-photos", "food-photos"];
/**
 * Баъди нест кардан кэши Supabase аксро бо пайванди кӯҳна боз чанд дақиқа медиҳад, вале на дертар аз
 * муҳлати пайванд. Барои ҳамин пайванд танҳо як дақиқа зинда аст ва ҳар бор аз нав дода мешавад.
 */
const LINK_SECONDS = 60;

/**
 * Акси шахсӣ: /api/photo/<анбор>/<id-и корбар>/<файл>.
 * Ҳуқуқро ҳар бор RLS-и Storage месанҷад: акси «пеш ва баъд»-ро танҳо соҳибаш мебинад,
 * акси хӯрокро соҳибаш ва тренери фаъолаш. Дигарон ва меҳмон 404 мегиранд.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/photo/[bucket]/[folder]/[file]">) {
  const { bucket, folder, file } = await ctx.params;
  const path = `${folder}/${file}`;
  if (BUCKETS.includes(bucket as PhotoBucket) && isPhotoPath(path)) {
    const supabase = await createClient();
    const { data } = await supabase.storage.from(bucket).createSignedUrl(path, LINK_SECONDS);
    if (data) return new Response(null, { status: 307, headers: { Location: data.signedUrl, "Cache-Control": "private, max-age=30" } });
  }
  return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}
