import Link from "next/link";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import ShareButtons from "@/components/public/share-buttons";
import AnalyticsTracker from "@/components/public/analytics-tracker";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const article = await prisma.article.findFirst({
    where: { slug, locale, status: "PUBLISHED" },
    select: {
      title: true,
      excerpt: true,
      coverImageUrl: true,
      metaTitle: true,
      metaDescription: true,
    },
  });
  if (!article) return {};
  const title = article.metaTitle || article.title;
  const description = article.metaDescription || article.excerpt || undefined;
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.kessalavision.com").replace(/\/$/, "");
  const canonical = `${baseUrl}/${locale}/articles/${slug}`;
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        fr: `${baseUrl}/fr/articles/${slug}`,
        ha: `${baseUrl}/ha/articles/${slug}`,
        en: `${baseUrl}/en/articles/${slug}`,
        "x-default": canonical,
      },
    },
    openGraph: {
      title,
      description,
      type: "article",
      locale,
      images: article.coverImageUrl ? [{ url: article.coverImageUrl }] : undefined,
    },
    twitter: {
      card: article.coverImageUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: article.coverImageUrl ? [article.coverImageUrl] : undefined,
    },
  };
}

function renderContent(content: unknown): React.ReactNode {
  if (!content || typeof content !== "object") return null;
  const root = content as { content?: unknown[] };
  return (root.content ?? []).map((node, index) => renderNode(node, index));
}

function renderNode(node: unknown, key: number): React.ReactNode {
  if (!node || typeof node !== "object") return null;
  const record = node as {
    type?: string;
    text?: string;
    marks?: Array<{ type: string; attrs?: Record<string, string> }>;
    attrs?: Record<string, string>;
    content?: unknown[];
  };
  const children = (record.content ?? []).map((child, index) => renderNode(child, index));
  if (record.type === "text") {
    let element: React.ReactNode = record.text ?? "";
    for (const mark of record.marks ?? []) {
      if (mark.type === "bold") element = <strong>{element}</strong>;
      if (mark.type === "italic") element = <em>{element}</em>;
      if (mark.type === "underline") element = <u>{element}</u>;
      if (mark.type === "link") element = <a href={mark.attrs?.href} target="_blank" rel="noopener noreferrer" className="text-primary underline">{element}</a>;
    }
    return <span key={key}>{element}</span>;
  }
  if (record.type === "paragraph") return <p key={key} className="mb-5 leading-8 text-slate-700">{children}</p>;
  if (record.type === "heading") return <h2 key={key} className="mb-5 mt-8 text-2xl font-black text-primary">{children}</h2>;
  if (record.type === "blockquote") return <blockquote key={key} className="my-6 border-l-4 border-secondary pl-5 italic text-slate-600">{children}</blockquote>;
  if (record.type === "bulletList") return <ul key={key} className="mb-5 list-disc pl-6 text-slate-700">{children}</ul>;
  if (record.type === "orderedList") return <ol key={key} className="mb-5 list-decimal pl-6 text-slate-700">{children}</ol>;
  if (record.type === "listItem") return <li key={key}>{children}</li>;
  if (record.type === "image") return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={key} src={record.attrs?.src} alt={record.attrs?.alt ?? ""} className="my-6 max-h-[520px] w-full rounded-lg object-cover" />
  );
  if (record.type === "youtube") return (
    <iframe
      key={key}
      className="my-6 aspect-video w-full rounded-lg"
      src={`https://www.youtube.com/embed/${record.attrs?.src?.split("v=")[1]?.split("&")[0] ?? record.attrs?.src}`}
      title="Vidéo intégrée"
      allowFullScreen
    />
  );
  return <div key={key}>{children}</div>;
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const article = await prisma.article.findFirst({
    where: { slug, locale, status: "PUBLISHED" },
    include: {
      author: { select: { name: true } },
      category: { select: { id: true, name: true, slug: true } },
      tags: { include: { tag: true } },
    },
  });
  if (!article) notFound();

  const tagIds = article.tags.map((entry) => entry.tagId);
  const related = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      locale,
      id: { not: article.id },
      OR: [
        { categoryId: article.categoryId },
        { tags: { some: { tagId: { in: tagIds } } } },
      ],
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    include: { category: { select: { name: true } } },
  }).catch(() => []);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: article.title,
            description: article.excerpt ?? undefined,
            image: article.coverImageUrl ? [article.coverImageUrl] : undefined,
            datePublished: article.publishedAt?.toISOString(),
            dateModified: article.updatedAt.toISOString(),
            author: {
              "@type": "Person",
              name: article.author.name,
            },
            publisher: {
              "@type": "Organization",
              name: "KESSALA VISION",
            },
          }),
        }}
      />
      <AnalyticsTracker kind="ARTICLE_VIEW" locale={locale} articleId={article.id} />
      <SiteHeader locale={locale} />
      <main className="min-h-[520px] bg-paper">
        <article className="mx-auto max-w-4xl px-5 py-10">
          <p className="text-xs font-black uppercase tracking-widest text-secondary">{article.category?.name ?? "Actualité"}</p>
          <h1 className="mt-3 text-4xl font-black leading-tight text-ink sm:text-5xl">{article.title}</h1>
          {article.excerpt && <p className="mt-5 text-lg leading-8 text-muted">{article.excerpt}</p>}
          <p className="mt-6 text-xs font-bold text-slate-400">
            Par {article.author.name}{article.publishedAt ? ` · ${article.publishedAt.toLocaleString(locale)}` : ""}
          </p>
          {article.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={article.coverImageUrl} alt={article.coverImageAlt ?? article.title} className="mt-8 max-h-[520px] w-full rounded-lg object-cover" />
          )}
          <div className="mt-8 rounded-lg bg-white px-5 py-8 sm:px-10">{renderContent(article.content)}</div>
          {article.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {article.tags.map((entry) => (
                <Link key={entry.tag.id} href={`/${locale}/tags/${entry.tag.slug}`} className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-primary">#{entry.tag.name}</Link>
              ))}
            </div>
          )}
          <ShareButtons title={article.title} />
        </article>

        {related.length > 0 && (
          <section className="mx-auto max-w-7xl px-5 pb-12">
            <h2 className="mb-5 border-b border-slate-200 pb-3 text-2xl font-black text-primary">Articles similaires</h2>
            <div className="grid gap-5 md:grid-cols-3">
              {related.map((item) => (
                <article key={item.id} className="rounded-lg border border-slate-200 bg-white p-5">
                  <p className="text-[10px] font-black uppercase text-secondary">{item.category?.name ?? "Actualité"}</p>
                  <Link href={`/${locale}/articles/${item.slug}`} className="mt-2 block font-black text-ink hover:text-primary">{item.title}</Link>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
