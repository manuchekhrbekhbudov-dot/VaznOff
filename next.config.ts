import type { NextConfig } from "next";
import { PHASE_PRODUCTION_SERVER } from "next/constants";
import { writeLangFiles } from "./src/i18n/dom/files";
import { siteFrom } from "./src/lib/site";

/** Суроғаи Supabase (барои CSP): маҳаллӣ http://127.0.0.1:54321, дар сайти зинда https://<ref>.supabase.co */
function supabaseOrigin(): string {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").origin; } catch { return ""; }
}
function supabaseOrigins(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return "";
  try {
    const u = new URL(raw);
    const ws = `${u.protocol === "https:" ? "wss" : "ws"}://${u.host}`;
    return `${u.origin} ${ws}`;
  } catch {
    return "";
  }
}

/**
 * Сарлавҳаҳои ҳимоявӣ барои ҳамаи саҳифаҳо:
 * - сайти дигар VaznOff-ро дар дохили худ (iframe) кушода наметавонад (clickjacking);
 * - браузер навъи файлро «тахмин» намекунад; суроғаи пурра ба сайтҳои дигар намеравад;
 * - CSP: скрипт ва пайвастҳо танҳо аз худи сайт ва Supabase.
 * 'unsafe-inline' барои скриптҳо лозим аст: Next.js ва скрипти мавзӯи торик дар <head> дохилӣ мебошанд.
 */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  // Аксҳои пешрафт ва хӯрок аз Supabase Storage (маҳаллӣ http://127.0.0.1:54321) меоянд
  `img-src 'self' data: blob: https: ${supabaseOrigin()}`.trim(),
  `media-src 'self' blob: https: ${supabaseOrigin()}`.trim(),
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseOrigins()}`.trim(),
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const config = (phase: string): NextConfig => ({
  poweredByHeader: false,
  // Суроғаи сайт (src/lib/site.ts). Render то пайваст шудани домен суроғаи худашро медиҳад (….onrender.com)
  env: {
    NEXT_PUBLIC_SITE_URL: siteFrom(process.env.NEXT_PUBLIC_SITE_URL || process.env.RENDER_EXTERNAL_URL),
    // луғати русӣ ва англисӣ пеш аз сохтани сайт ба public/lang навишта мешавад
    LANG_VERSION: phase === PHASE_PRODUCTION_SERVER ? "" : writeLangFiles(),
  },
  // Ҳамаи саҳифаҳо шахсӣ ва динамикӣ мебошанд — Cache Components ҳоло лозим нест (ниг. docs/DECISIONS.md)
  cacheComponents: false,
  experimental: {
    // Интернет канда шавад, гузариш ва амалҳо интизор мешаванд ва худашон давом мекунанд (NetStatus инро мегӯяд)
    useOffline: true,
    // Саҳифаи навакак дида 30 сония дар телефон мемонад: бозгашт бо меню фаврӣ. Ҳар амали худи одам онро нав мекунад.
    staleTimes: { dynamic: 30 },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // расмҳои хӯрок бо нусха дар суроға (?v=…): телефон онҳоро як бор бор мекунад
      { source: "/dishes/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // луғати русӣ ва англисӣ ҳам бо нусха
      { source: "/lang/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
});

export default config;
