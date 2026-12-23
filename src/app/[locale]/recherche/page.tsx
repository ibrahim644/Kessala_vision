import Link from "next/link";
import { setRequestLocale } from "next-intl/server";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const queryParams = await searchParams;
  setRequestLocale(locale);

  const q = typeof queryParams.q === "string" ? queryParams.q.trim() : "";
  const category = typeof queryParams.category === "string" ? queryParams.category : "";
  const author = typeof queryParams.author === "string" ? queryParams.author : "";
  const date = typeof queryParams.date === "string" ? queryParams.date : "";
  const categories = await prisma.category.findMany({
    where: { isPublished: true },
    orderBy: [{ position: "asc" }, { name: "asc" }],
  }).catch(() => []);

  const where = {
    status: "PUBLISHED" as const,
    locale,
    ...(category ? { categoryId: category } : {}),
    ...(author ? { author: { name: { contains: author, mode: "insensitive" as const } } } : {}),
    ...(date
      ? {
          publishedAt: {
            gte: new Date(`${date}-01-01T00:00:00.000Z`),
            lt: new Date(`${Number(date) + 1}-01-01T00:00:00.000Z`),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { excerpt: { contains: q, mode: "insensitive" as const } },
            { author: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const articles = await prisma.article.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    take: 50,
    include: { author: { select: { name: true } }, category: { select: { id: true, name: true, slug: true } } },
  }).catch(() => []);
  if (q) {
    await prisma.analyticsEvent.create({
      data: { kind: "SEARCH", locale, value: q, path: `/${locale}/recherche` },
    }).catch(() => undefined);
  }

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="min-h-[520px] bg-paper">
        <section className="bg-primary py-10 text-white">
          <div className="mx-auto max-w-7xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-orange-300">Recherche</p>
            <h1 className="mt-3 text-4xl font-black">Explorez l’actualité</h1>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-10">
          <form className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_180px_180px_120px]">
            <input name="q" defaultValue={q} placeholder="Titre, mot-clé ou auteur..." className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" />
            <select name="category" defaultValue={category} className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none">
              <option value="">Toutes les rubriques</option>
              {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <input name="author" defaultValue={author} placeholder="Auteur" className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" />
            <input name="date" defaultValue={date} type="number" min="2000" max="2100" placeholder="Année" className="rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" />
            <button type="submit" className="rounded-md bg-primary px-4 py-2.5 text-sm font-black text-white md:col-start-4">Rechercher</button>
          </form>

          <div className="mt-8">
            <p className="mb-5 text-sm font-bold text-slate-500">{articles.length} résultat(s)</p>
            {articles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-muted">Aucune publication ne correspond à votre recherche.</div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {articles.map((article) => (
                  <article key={article.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    {article.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={article.coverImageUrl} alt={article.coverImageAlt ?? article.title} className="mb-4 h-44 w-full rounded-md object-cover" />
                    )}
                    <p className="text-[10px] font-black uppercase tracking-widest text-secondary">{article.category?.name ?? "Actualité"}</p>
                    <Link href={`/${locale}/articles/${article.slug}`} className="mt-2 block text-lg font-black leading-snug text-ink hover:text-primary">{article.title}</Link>
                    {article.excerpt && <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">{article.excerpt}</p>}
                    <p className="mt-4 text-xs text-slate-400">{article.author.name}{article.publishedAt ? ` · ${article.publishedAt.toLocaleDateString(locale)}` : ""}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
