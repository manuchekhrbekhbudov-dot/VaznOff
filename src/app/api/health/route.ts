export const dynamic = "force-static";

/**
 * «Сайт зинда аст?» Инро сервер (Render) пайваста мепурсад ва агар ҷавоб набошад, сайтро аз нав сар мекунад.
 * Базаро намесанҷем: база хомӯш бошад, сайт бояд хатои фаҳмо нишон диҳад, на ин ки паси ҳам аз нав сар шавад.
 */
export function GET() {
  const version = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.RENDER_GIT_COMMIT ?? "";
  return Response.json({ site: "vaznoff", version: version.slice(0, 7) });
}
