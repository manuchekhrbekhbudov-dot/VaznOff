import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SILENT, dbFetch, readClaims } from "@/lib/supabase/wait";

const PROTECTED = ["/app", "/home", "/profile", "/trainer", "/admin", "/onboarding", "/workout", "/exercises", "/group", "/progress", "/food", "/chat"];
/**
 * Саҳифаҳои статикии меҳмон: корбари воридшуда ба /app фиристода мешавад.
 * /login дар ин рӯйхат нест: дар он ҷо корбари воридшуда мебинад, ки бо кадом профил
 * ворид аст, ва метавонад барояд ё бо профили дигар ворид шавад (масалан, админ → мизоҷ).
 */
const GUEST_ONLY = ["/", "/signup", "/signup/client", "/signup/trainer"];

/** Сессияи Supabase-ро нав мекунад ва корбари воруднашударо ба /login мефиристад. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { fetch: dbFetch },
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { claims, unsure } = await readClaims(supabase.auth);
  // Сервери вуруд ҷавоб надод: одамро ба /login намепартоем, худи саҳифа (auth.ts) хатои фаҳмо ва «Аз нав кӯшиш кардан» нишон медиҳад
  if (unsure) {
    const headers = new Headers(request.headers);
    headers.set(SILENT, "1");
    return NextResponse.next({ request: { headers } });
  }
  const path = request.nextUrl.pathname;
  if (!claims && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // ?relogin — сессия ҳаст, вале профил ёфт нашуд: бигзор аз нав ворид шавад (бе давр)
  if (claims && GUEST_ONLY.includes(path) && !request.nextUrl.searchParams.has("relogin")) {
    const url = request.nextUrl.clone();
    url.pathname = "/app";
    url.search = "";
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icons/|dishes/|lang/|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|icon.png|apple-icon.png|opengraph-image|api/).*)"],
};
