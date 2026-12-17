import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: SITE_URL, ar: `${SITE_URL}/ar` };
  return [
    { url: SITE_URL, alternates: { languages } },
    { url: `${SITE_URL}/ar`, alternates: { languages } },
  ];
}
