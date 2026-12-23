import Link from "next/link";
import { setRequestLocale } from "next-intl/server";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

export default async function ArchivesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);
  const year = typeof query.year === "string" ? Number(query.year) : new Date().getUTCFullYear();
  const month = typeof query.month === "string" ? Number(query.month) : undefined;
  const start = new Date(Date.UTC(year, month ? month - 1 : 0, 1));
  const end = month
    ? new Date(Date.UTC(year, month, 1))
    : new Date(Date.UTC(year + 1, 0, 1));

  const articles = await prisma.article.findMany({
    where: {
      status: "PUBLISHED",
      locale,
      publishedAt: { gte: start, lt: end },
    },
    orderBy: { publishedAt: "desc" },
    include: { author: { select: { name: true } }, category: { select: { name: true } } },
  }).catch(() => []);

  const monthName = month
    ? new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(start)
    : String(year);

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="min-h-[520px] bg-paper">
        <section className="bg-primary py-10 text-white">
          <div className="mx-auto max-w-7xl px-5">
            <p className="text-xs font-black uppercase tracking-widest text-orange-300">Archives</p>
            <h1 className="mt-3 text-4xl font-black">{monthName}</h1>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-10">
          <form className="mb-8 flex flex-wrap gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <input name="year" type="number" min="2000" max="2100" defaultValue={year} className="rounded-md border border-slate-300 px-3 py-2 text-sm" />
            <select name="month" defaultValue={month ?? ""} className="rounded-md border border-slate-300 px-3 py-2 text-sm">
              <option value="">Toute l’année</option>
              {Array.from({ length: 12 }, (_, index) => (
                <option key={index + 1} value={index + 1}>{new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(2020, index, 1))}</option>
              ))}
            </select>
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-white">Afficher</button>
          </form>
          {articles.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-muted">Aucun article publié pendant cette période.</div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <article key={article.id} className="rounded-lg border border-slate-200 bg-white p-5">
                  {article.coverImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={article.coverImageUrl} alt={article.coverImageAlt ?? article.title} className="mb-4 h-44 w-full rounded-md object-cover" />
                  )}
                  <p className="text-[10px] font-black uppercase text-secondary">{article.category?.name ?? "Actualité"}</p>
                  <Link href={`/${locale}/articles/${article.slug}`} className="mt-2 block font-black leading-snug text-ink hover:text-primary">{article.title}</Link>
                  <p className="mt-3 text-xs text-slate-400">{article.author.name}{article.publishedAt ? ` · ${article.publishedAt.toLocaleDateString(locale)}` : ""}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
