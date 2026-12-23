import Link from "next/link";
import { Clock3, Play, ArrowRight, Mail } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import { prisma } from "@/lib/prisma";
import { subscribeNewsletter } from "@/server/actions/communication";
import AdBanner from "@/components/public/ad-banner";

export const revalidate = 60;
export const dynamic = "force-dynamic";

async function withDatabaseRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < 3) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 750));
      }
    }
  }
  throw lastError;
}

const categories = [
  ["Niger", "niger"],
  ["Diffa", "diffa"],
  ["Afrique", "afrique"],
  ["International", "international"],
  ["Politique", "politique"],
  ["Société", "societe"],
  ["Économie", "economie"],
  ["Éducation", "education"],
  ["Santé", "sante"],
  ["Environnement", "environnement"],
  ["Culture", "culture"],
  ["Reportages", "reportages"],
];

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [publishedArticles, spotlightArticles] = await Promise.all([
    withDatabaseRetry(() =>
      prisma.article.findMany({
        where: { status: "PUBLISHED", locale },
        orderBy: [{ isBreaking: "desc" }, { publishedAt: "desc" }],
        take: 12,
        include: { category: { include: { translations: true } }, author: { select: { name: true } } },
      })
    ),
    withDatabaseRetry(() =>
      prisma.article.findMany({
        where: { status: "PUBLISHED", locale },
        orderBy: [{ isBreaking: "desc" }, { publishedAt: "desc" }],
        take: 100,
        select: { title: true },
      })
    ),
  ]);
  const featuredArticle =
    publishedArticles.find((article) => article.isFeatured) ?? publishedArticles[0];
  const dbCategories = await prisma.category.findMany({
    where: { isPublished: true },
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { translations: true },
  }).catch(() => []);
  let categoryLinks = dbCategories.length > 0
    ? dbCategories.map((category) => {
        const translation = category.translations.find((item) => item.locale === locale);
        return [translation?.name ?? category.name, category.slug] as [string, string];
      })
    : categories;
  const homepageSetting = await prisma.siteSetting.findUnique({
    where: { key: "homepage-editorial" },
  }).catch(() => null);
  const homepageValue =
    homepageSetting?.value && typeof homepageSetting.value === "object"
      ? (homepageSetting.value as Record<string, unknown>)
      : {};
  const breakingNews =
    typeof homepageValue.breakingNews === "string" && homepageValue.breakingNews
      ? homepageValue.breakingNews
      : "KESSALA VISION — Informer, éduquer et transformer.";
  const spotlightHeadlines = [
    ...new Set([
      breakingNews,
      ...spotlightArticles.map((article) => article.title.trim()).filter(Boolean),
    ]),
  ];
  const now = new Date();
  const advertisements = await prisma.advertisement.findMany({
    where: {
      isActive: true,
      placement: "homepage",
      OR: [{ locale: null }, { locale }],
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ position: "asc" }, { createdAt: "desc" }],
    take: 3,
  }).catch(() => []);
  if (Array.isArray(homepageValue.sectionOrder)) {
    const order = homepageValue.sectionOrder as string[];
    categoryLinks = [
      ...order
        .map((slug) => categoryLinks.find((item) => item[1] === slug))
        .filter((item): item is [string, string] => Boolean(item)),
      ...categoryLinks.filter((item) => !order.includes(item[1])),
    ];
  }

  const heroCards = publishedArticles.slice(1, 3).map((article) => ({
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt ?? "",
    coverImageUrl: article.coverImageUrl,
    category: article.category?.name ?? "Actualité",
    time: article.publishedAt?.toLocaleDateString(locale) ?? "Publié",
  }));

  const latestCards = publishedArticles.map((article) => ({
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt ?? "",
    coverImageUrl: article.coverImageUrl,
    category: article.category?.name ?? "Actualité",
    time: article.publishedAt?.toLocaleDateString(locale) ?? "Publié",
  }));

  return (
    <>
      <SiteHeader locale={locale} breakingNews={spotlightHeadlines} />
      <main className="bg-paper">
        <section className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,.75fr)]">
            <Link
              href={featuredArticle && "slug" in featuredArticle ? `/${locale}/articles/${featuredArticle.slug}` : `/${locale}/actualites`}
              className="group relative block min-h-[440px] overflow-hidden rounded-lg bg-primary sm:min-h-[520px]"
            >
              {featuredArticle && "coverImageUrl" in featuredArticle && featuredArticle.coverImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={featuredArticle.coverImageUrl}
                  alt={featuredArticle.coverImageAlt ?? featuredArticle.title}
                  className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              )}
              {featuredArticle && "coverImageUrl" in featuredArticle && featuredArticle.coverImageUrl && (
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/35 to-slate-950/10" />
              )}
              <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full border-[44px] border-white/10" />
              <div className="absolute -bottom-24 right-14 h-64 w-64 rotate-12 rounded-[3rem] bg-secondary/90" />
              <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-blue-950/30 to-transparent" />
              <div className="relative flex min-h-[440px] max-w-3xl flex-col justify-end p-6 text-white sm:min-h-[520px] sm:p-9">
                <span className="mb-4 inline-block bg-secondary px-3 py-1.5 text-xs font-black uppercase tracking-wider">À la une</span>
                <h1 className="text-3xl font-black leading-[1.08] sm:text-5xl">
                  {featuredArticle?.title ?? "Une nouvelle dynamique pour les communautés du Sahel"}
                </h1>
                <p className="mt-4 hidden max-w-2xl text-sm leading-6 text-slate-200 sm:block">
                  {featuredArticle?.excerpt ?? "Reportage — À Maïné-Soroa, les acteurs locaux construisent des solutions durables pour accompagner le développement."}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-200">
                  <span>{featuredArticle?.author.name ?? "Par la rédaction"}</span>
                  <span className="h-1 w-1 rounded-full bg-secondary" />
                  <span className="flex items-center gap-1.5"><Clock3 size={14} /> Aujourd’hui, 08:30</span>
                </div>
              </div>
              {featuredArticle?.excerpt && (
                <div className="pointer-events-none absolute inset-x-5 bottom-5 z-30 translate-y-4 rounded-lg bg-slate-950/95 p-5 text-white opacity-0 shadow-2xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 sm:inset-x-auto sm:right-5 sm:w-[360px]">
                  <p className="line-clamp-4 text-sm leading-6">{featuredArticle.excerpt}</p>
                  <span className="mt-4 inline-block rounded-md bg-secondary px-4 py-2.5 text-xs font-black">Continue reading</span>
                </div>
              )}
            </Link>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {heroCards.map((article) => (
                <Link
                  key={article.title}
                  href={article.slug ? `/${locale}/articles/${article.slug}` : `/${locale}/actualites`}
                  className="group relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  <div className="relative flex h-44 items-end overflow-hidden bg-gradient-to-br from-primary to-blue-950 p-5 sm:h-48 lg:h-44">
                    {article.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={article.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    )}
                    {article.coverImageUrl && <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />}
                    <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full border-[18px] border-white/10" />
                    <span className="absolute bottom-5 right-5 text-6xl font-black text-white/10">KV</span>
                    <span className="absolute left-4 top-4 bg-primary px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                      {article.category}
                    </span>
                  </div>
                  <div className="p-5">
                    <h2 className="text-lg font-black leading-snug text-ink group-hover:text-primary">{article.title}</h2>
                    <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-muted">
                      <Clock3 size={13} /> {article.time}
                    </p>
                  </div>
                  {article.excerpt && (
                    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 translate-y-3 rounded-md bg-slate-950/95 p-4 text-white opacity-0 shadow-xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="line-clamp-3 text-xs leading-5">{article.excerpt}</p>
                      <span className="pointer-events-auto mt-3 inline-block rounded-md bg-secondary px-3 py-2 text-xs font-black">Continue reading</span>
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10">
            <div className="mb-6 flex items-end justify-between border-b border-slate-200">
              <h2 className="border-b-4 border-secondary pb-3 text-2xl font-black text-primary">Dernières actualités</h2>
              <Link href={`/${locale}/actualites`} className="mb-3 hidden text-sm font-bold text-primary sm:block">Voir tout <ArrowRight className="inline" size={15} /></Link>
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {latestCards.map((article) => (
                <Link
                  key={article.title}
                  href={article.slug ? `/${locale}/articles/${article.slug}` : `/${locale}/actualites`}
                  className="group relative grid grid-cols-[110px_1fr] gap-4 md:block"
                >
                  <div className="relative flex h-[105px] items-end overflow-hidden rounded-md bg-gradient-to-br from-primary to-slate-900 p-3 md:h-52">
                    {article.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={article.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    )}
                    <span className="absolute -right-5 -top-5 h-20 w-20 rounded-full border-[12px] border-white/10" />
                    <span className="text-2xl font-black text-white/20 md:text-4xl">KV</span>
                  </div>
                  <div className="md:pt-4">
                    <span className="text-[11px] font-black uppercase tracking-widest text-secondary">
                      {article.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-black leading-snug text-ink md:text-xl group-hover:text-primary">{article.title}</h3>
                    <p className="mt-2 hidden text-sm leading-6 text-muted md:block">{article.excerpt}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                      <Clock3 size={13} /> {article.time}
                    </p>
                  </div>
                  {article.excerpt && (
                    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 translate-y-3 rounded-md bg-slate-950/95 p-4 text-white opacity-0 shadow-xl transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="line-clamp-3 text-xs leading-5">{article.excerpt}</p>
                      <span className="pointer-events-auto mt-3 inline-block rounded-md bg-secondary px-3 py-2 text-xs font-black">Continue reading</span>
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10">
          <div className="mb-6 flex items-end justify-between border-b border-slate-200">
            <h2 className="border-b-4 border-secondary pb-3 text-2xl font-black text-primary">Au Niger et ailleurs</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categoryLinks.map(([name, slug]) => (
              <Link key={slug} href={`/${locale}/${slug}`} className="group flex items-center justify-between rounded-md border border-slate-200 bg-white px-5 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-secondary hover:shadow-md">
                <span className="font-bold text-ink group-hover:text-primary">{name}</span>
                <ArrowRight size={17} className="text-secondary transition group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </section>

        <section className="bg-slate-950 text-white">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <div className="mb-5 flex items-center justify-between border-b border-white/15">
                <h2 className="border-b-4 border-secondary pb-3 text-2xl font-black">Reportages & vidéos</h2>
                <Link href={`/${locale}/videos`} className="mb-3 hidden text-sm font-bold text-orange-300 sm:block">Toutes les vidéos</Link>
              </div>
              <article className="group grid gap-5 sm:grid-cols-[1.25fr_.75fr]">
                <div className="relative min-h-[280px] overflow-hidden rounded-lg bg-gradient-to-br from-primary to-slate-900">
                  <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full border-[28px] border-white/10" />
                  <div className="absolute bottom-0 left-0 h-28 w-full bg-gradient-to-t from-secondary/30 to-transparent" />
                  <button type="button" aria-label="Lire le reportage" className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-secondary shadow-xl transition group-hover:scale-105">
                    <Play fill="white" size={24} />
                  </button>
                </div>
                <div className="flex flex-col justify-center">
                  <span className="text-xs font-black uppercase tracking-widest text-orange-300">Le Grand Entretien</span>
                  <h3 className="mt-3 text-2xl font-black leading-tight">Les voix qui dessinent l’avenir des régions</h3>
                  <p className="mt-4 text-sm leading-7 text-slate-300">Rencontre, décryptage et échanges avec celles et ceux qui font bouger leur communauté.</p>
                </div>
              </article>
            </div>
            <aside className="rounded-lg border border-white/10 bg-white/5 p-6">
              <p className="text-xs font-black uppercase tracking-widest text-orange-300">Newsletter</p>
              <h2 className="mt-3 text-2xl font-black">Recevoir l’essentiel de l’actualité</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">Une sélection de nos informations directement dans votre boîte mail.</p>
              <form action={subscribeNewsletter} className="mt-6 flex gap-2">
                <input type="hidden" name="locale" value={locale} />
                <label htmlFor="newsletter-email" className="sr-only">Adresse email</label>
                <input id="newsletter-email" type="email" required placeholder="Votre adresse email" className="min-w-0 flex-1 rounded-md border border-white/15 bg-white px-4 py-3 text-sm text-ink outline-none focus:border-secondary" />
                <button type="submit" aria-label="S'inscrire" className="rounded-md bg-secondary px-4 text-white"><Mail size={18} /></button>
              </form>
            </aside>
          </div>
        </section>

        {advertisements.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-8">
            <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-muted">Partenaires</p>
            <div className="grid gap-4 md:grid-cols-3">
              {advertisements.map((ad) => (
                <AdBanner key={ad.id} id={ad.id} title={ad.title} imageUrl={ad.imageUrl} targetUrl={ad.targetUrl} />
              ))}
            </div>
          </section>
        )}

        <section className="bg-primary text-white">
          <div className="mx-auto max-w-7xl px-5 py-14 text-center">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300">Notre engagement</p>
            <h2 className="mt-4 text-3xl font-black sm:text-4xl">Informer. Éduquer. Transformer.</h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">Une information accessible, un journalisme responsable et une vision tournée vers le développement de nos communautés.</p>
          </div>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
