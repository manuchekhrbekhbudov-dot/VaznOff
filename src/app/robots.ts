import type { MetadataRoute } from "next";
import { AREA_OWNER } from "@/lib/areas";
import { siteUrl } from "@/lib/site";

/** Ҷустуҷӯ танҳо саҳифаҳои умумиро мебинад; саҳифаҳои корбар бе вуруд ба ҳар ҳол кушода намешаванд */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/app", "/profile", "/onboarding", "/exercises", "/blocked", ...AREA_OWNER.map(([path]) => path)] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
