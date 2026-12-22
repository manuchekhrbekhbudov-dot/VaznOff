import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/telegram";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/signup", "/signup/client", "/signup/trainer", "/login", "/faq", "/reviews", "/sources", "/terms", "/privacy"].map((path) => ({
    url: `${siteUrl()}${path}`, changeFrequency: "monthly", priority: path === "" ? 1 : 0.5,
  }));
}
