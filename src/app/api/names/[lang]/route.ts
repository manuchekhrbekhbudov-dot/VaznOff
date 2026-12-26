import { libraryName } from "@/i18n/library-name";
import { getLibraryNames } from "@/lib/data/sources";

/** Номи машқ ва хӯрок ба русӣ ё англисӣ (маълумоти оммавӣ, мисли /sources) */
export async function GET(_: Request, { params }: RouteContext<"/api/names/[lang]">) {
  const { lang } = await params;
  if (lang !== "ru" && lang !== "en") return new Response(null, { status: 404 });
  const list = await getLibraryNames();
  if (!list.length) return Response.json([], { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json(list.map(([tg, alt]) => [tg, libraryName(tg, alt, lang)]).filter(([tg, name]) => tg !== name),
    { headers: { "Cache-Control": "public, max-age=600, s-maxage=3600, stale-while-revalidate=86400" } });
}
