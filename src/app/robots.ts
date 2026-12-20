import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.kessalavision.com").replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/fr/admin/", "/ha/admin/", "/en/admin/", "/kan/admin/", "/ff/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
