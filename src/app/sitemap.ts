import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.kessalavision.com").replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    entries.push({
      url: `${baseUrl}/${locale}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    });
  }

  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, locale: true, updatedAt: true },
  }).catch(() => []);

  for (const article of articles) {
    entries.push({
      url: `${baseUrl}/${article.locale}/articles/${article.slug}`,
      lastModified: article.updatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  const collections = await prisma.editorialCollection.findMany({
    where: { publishedAt: { not: null } },
    select: { slug: true, updatedAt: true },
  }).catch(() => []);

  for (const locale of routing.locales) {
    for (const collection of collections) {
      entries.push({
        url: `${baseUrl}/${locale}/reportages/${collection.slug}`,
        lastModified: collection.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }
  return entries;
}
