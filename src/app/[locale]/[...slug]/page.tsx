import Link from "next/link";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import SiteHeader from "@/components/layout/site-header";
import SiteFooter from "@/components/layout/site-footer";
import { prisma } from "@/lib/prisma";
import { submitContact } from "@/server/actions/communication";

export const revalidate = 60;

const knownPages: Record<string, { title: string; intro: string }> = {
  actualites: { title: "Actualités", intro: "Toute l'actualité locale, nationale, régionale, africaine et internationale." },
  niger: { title: "Niger", intro: "Les informations qui concernent les territoires, les institutions et les communautés du Niger." },
  diffa: { title: "Diffa", intro: "Suivez l'actualité de la région de Diffa et les initiatives de ses communautés." },
  afrique: { title: "Afrique", intro: "Les grands sujets africains, les dynamiques régionales et les initiatives du continent." },
  international: { title: "International", intro: "Une sélection d'actualités internationales pour comprendre le monde." },
  politique: { title: "Politique", intro: "Institutions, gouvernance, élections et débats publics." },
  societe: { title: "Société", intro: "Les faits de société et les initiatives au service des communautés." },
  economie: { title: "Économie", intro: "Développement économique, entreprises, emploi et opportunités." },
  education: { title: "Éducation", intro: "Écoles, formation, recherche et perspectives pour la jeunesse." },
  sante: { title: "Santé", intro: "Santé publique, prévention, initiatives communautaires et témoignages." },
  environnement: { title: "Environnement", intro: "Climat, ressources naturelles, résilience et protection des territoires." },
  culture: { title: "Culture", intro: "Cultures locales, arts, patrimoines, langues et événements." },
  reportages: { title: "Reportages", intro: "Des récits sur le terrain et des regards approfondis sur nos réalités." },
  videos: { title: "Vidéos", intro: "Reportages, interviews et émissions audiovisuelles de KESSALA VISION." },
  "a-propos": { title: "À propos", intro: "KESSALA VISION est une plateforme numérique d'information engagée dans une mission d'information, d'éducation et de transformation." },
  contact: { title: "Contact", intro: "Pour une information, une proposition de partenariat ou une demande auprès de la rédaction." },
  partenariats: { title: "Partenariats", intro: "Construisons ensemble des projets utiles aux médias, aux communautés et au développement." },
  confidentialite: { title: "Politique de confidentialité", intro: "Informations sur l'utilisation responsable des données personnelles sur ce portail." },
  "mentions-legales": { title: "Mentions légales", intro: "Informations légales concernant l'éditeur et l'exploitation de KESSALA VISION." },
  "conditions-utilisation": { title: "Conditions d'utilisation", intro: "Règles d'utilisation du portail numérique KESSALA VISION." },
  recherche: { title: "Recherche", intro: "Recherchez une information, un reportage ou une rubrique." },
  newsletter: { title: "Newsletter", intro: "Retrouvez les éditions envoyées par la rédaction de KESSALA VISION." },
};

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string[] }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const key = slug.join("/");
  const detailMatch = key.match(/^(?:reportages|grand-entretien)\/(.+)$/);
  if (detailMatch) {
    const collection = await prisma.editorialCollection.findFirst({
      where: {
        slug: detailMatch[1],
        publishedAt: { not: null },
      },
      include: {
        items: {
          orderBy: { position: "asc" },
          include: {
            article: true,
            video: true,
          },
        },
        mediaUsages: {
          include: { media: true },
        },
      },
    });
    if (!collection) notFound();

    const articleItems = collection.items.filter((item) => item.article);
    const videoItems = collection.items.filter((item) => item.video);
    const galleryItems = collection.mediaUsages.map((usage) => usage.media);

    return (
      <>
        <SiteHeader locale={locale} />
        <main className="min-h-[520px] bg-paper">
          {collection.coverImageUrl && (
            <div className="relative h-[420px] overflow-hidden bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={collection.coverImageUrl} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
              <div className="absolute bottom-0 left-1/2 w-full max-w-7xl -translate-x-1/2 px-5 pb-8 text-white">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-300">KESSALA VISION · {collection.type.replace("_", " ")}</p>
                <h1 className="mt-3 max-w-4xl text-4xl font-black leading-tight sm:text-5xl">{collection.title}</h1>
              </div>
            </div>
          )}
          <section className="mx-auto max-w-7xl px-5 py-10">
            {!collection.coverImageUrl && (
              <header className="mb-8 border-b border-slate-200 pb-8">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-secondary">KESSALA VISION · {collection.type.replace("_", " ")}</p>
                <h1 className="mt-3 max-w-4xl text-4xl font-black leading-tight text-primary sm:text-5xl">{collection.title}</h1>
              </header>
            )}
            {collection.description && (
              <p className="mb-10 max-w-3xl text-lg leading-8 text-muted">{collection.description}</p>
            )}

            <div className="grid gap-8 lg:grid-cols-[1.25fr_.75fr]">
              <div>
                <h2 className="mb-5 border-b border-slate-200 pb-3 text-2xl font-black text-primary">Articles</h2>
                {articleItems.length === 0 ? (
                  <p className="rounded-lg bg-white p-5 text-sm text-muted">Aucun article lié pour le moment.</p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {articleItems.map((item) => item.article && (
                      <article key={item.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                        <p className="text-[10px] font-black uppercase tracking-widest text-secondary">{item.article.categoryId ? "Actualité" : "Article"}</p>
                        <h3 className="mt-2 font-black leading-snug text-ink">{item.article.title}</h3>
                        {item.article.excerpt && <p className="mt-3 text-sm leading-6 text-muted">{item.article.excerpt}</p>}
                      </article>
                    ))}
                  </div>
                )}
              </div>

              <aside>
                <h2 className="mb-5 border-b border-slate-200 pb-3 text-2xl font-black text-primary">Vidéos</h2>
                {videoItems.length === 0 ? (
                  <p className="rounded-lg bg-white p-5 text-sm text-muted">Aucune vidéo liée pour le moment.</p>
                ) : (
                  <div className="space-y-5">
                    {videoItems.map((item) => item.video && (
                      <article key={item.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <iframe className="aspect-video w-full" src={`https://www.youtube.com/embed/${item.video.youtubeId}`} title={item.video.title} allowFullScreen />
                        <h3 className="p-4 font-black text-ink">{item.video.title}</h3>
                      </article>
                    ))}
                  </div>
                )}
              </aside>
            </div>

            {galleryItems.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-5 border-b border-slate-200 pb-3 text-2xl font-black text-primary">Galerie photographique</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {galleryItems.map((media) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={media.id} src={media.publicUrl} alt={media.altText ?? media.caption ?? collection.title} className="h-64 w-full rounded-lg object-cover" />
                  ))}
                </div>
              </section>
            )}
          </section>
        </main>
        <SiteFooter locale={locale} />
      </>
    );
  }

  const tagMatch = key.match(/^tags\/(.+)$/);
  if (tagMatch) {
    const tag = await prisma.tag.findFirst({
      where: { slug: tagMatch[1] },
      include: { translations: true },
    });
    if (!tag) notFound();
    const articles = await prisma.article.findMany({
      where: {
        status: "PUBLISHED",
        locale,
        tags: { some: { tagId: tag.id } },
      },
      orderBy: { publishedAt: "desc" },
      include: { author: { select: { name: true } }, category: { select: { name: true } } },
    });
    const translatedName =
      tag.translations.find((item) => item.locale === locale)?.name ?? tag.name;
    return (
      <>
        <SiteHeader locale={locale} />
        <main className="min-h-[520px] bg-paper">
          <section className="bg-primary py-10 text-white">
            <div className="mx-auto max-w-7xl px-5">
              <p className="text-xs font-black uppercase tracking-widest text-orange-300">Tag</p>
              <h1 className="mt-3 text-4xl font-black">#{translatedName}</h1>
            </div>
          </section>
          <section className="mx-auto max-w-7xl px-5 py-10">
            {articles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-muted">Aucune publication associée à ce tag.</div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {articles.map((article) => (
                  <article key={article.id} className="rounded-lg border border-slate-200 bg-white p-5">
                    <p className="text-[10px] font-black uppercase text-secondary">{article.category?.name ?? "Actualité"}</p>
                    <Link href={`/${locale}/articles/${article.slug}`} className="mt-2 block font-black text-ink hover:text-primary">{article.title}</Link>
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

  const dynamicCategory = await prisma.category.findFirst({
    where: { slug: key, isPublished: true },
    include: { translations: true },
  }).catch(() => null);
  if (dynamicCategory) {
    const translation =
      dynamicCategory.translations.find((item) => item.locale === locale);
    const articles = await prisma.article.findMany({
      where: { status: "PUBLISHED", locale, categoryId: dynamicCategory.id },
      orderBy: { publishedAt: "desc" },
      include: { author: { select: { name: true } } },
    }).catch(() => []);
    return (
      <>
        <SiteHeader locale={locale} />
        <main className="min-h-[520px] bg-paper">
          <section className="bg-primary py-10 text-white">
            <div className="mx-auto max-w-7xl px-5">
              <p className="text-xs font-black uppercase tracking-widest text-orange-300">Rubrique</p>
              <h1 className="mt-3 text-4xl font-black">{translation?.name ?? dynamicCategory.name}</h1>
              {(translation?.description ?? dynamicCategory.description) && (
                <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100">{translation?.description ?? dynamicCategory.description}</p>
              )}
            </div>
          </section>
          <section className="mx-auto max-w-7xl px-5 py-10">
            {articles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-muted">Aucun article publié dans cette rubrique.</div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {articles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/${locale}/articles/${article.slug}`}
                    className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-secondary hover:shadow-lg"
                  >
                    {article.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={article.coverImageUrl}
                        alt={article.coverImageAlt ?? article.title}
                        className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                    <div className="p-5">
                      <h2 className="block font-black text-ink group-hover:text-primary">{article.title}</h2>
                      {article.excerpt && <p className="mt-3 text-sm leading-6 text-muted">{article.excerpt}</p>}
                      <p className="mt-4 text-xs text-slate-400">{article.author.name}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </main>
        <SiteFooter locale={locale} />
      </>
    );
  }

  const page = knownPages[key];
  if (!page) notFound();
  const videos =
    key === "videos"
      ? await prisma.video.findMany({
          orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
          take: 24,
        }).catch(() => [])
      : [];
  const collections =
    key === "reportages"
      ? await prisma.editorialCollection.findMany({
          where: { publishedAt: { not: null } },
          orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
          take: 24,
          include: { items: { include: { article: true, video: true }, orderBy: { position: "asc" } } },
        }).catch(() => [])
      : [];
  const newsArticles =
    key === "actualites"
      ? await prisma.article.findMany({
          where: { status: "PUBLISHED", locale },
          orderBy: { publishedAt: "desc" },
          take: 100,
          include: {
            author: { select: { name: true } },
            category: { select: { name: true } },
          },
        }).catch(() => [])
      : [];
  const newsletterCampaigns =
    key === "newsletter"
      ? await prisma.newsletterCampaign.findMany({
          where: { status: "SENT" },
          orderBy: { sentAt: "desc" },
          take: 50,
          select: {
            id: true,
            subject: true,
            content: true,
            sentAt: true,
          },
        }).catch(() => [])
      : [];

  return (
    <>
      <SiteHeader locale={locale} />
      <main className="min-h-[520px] bg-paper">
        <section className="bg-primary py-12 text-white">
          <div className="mx-auto max-w-7xl px-5">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-orange-300">KESSALA VISION</p>
            <h1 className="mt-3 text-4xl font-black sm:text-5xl">{page.title}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">{page.intro}</p>
          </div>
        </section>
        {key === "videos" ? (
          <section className="mx-auto max-w-7xl px-5 py-12">
            {videos.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <h2 className="text-xl font-black text-ink">Aucune vidéo publiée</h2>
                <p className="mt-3 text-sm text-muted">Les vidéos validées apparaîtront ici.</p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {videos.map((video) => (
                  <article key={video.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <iframe
                      className="aspect-video w-full"
                      src={`https://www.youtube.com/embed/${video.youtubeId}`}
                      title={video.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                    <div className="p-5">
                      {video.isFeatured && <span className="text-[10px] font-black uppercase tracking-widest text-secondary">À la une</span>}
                      <h2 className="mt-2 font-black text-ink">{video.title}</h2>
                      {video.description && <p className="mt-2 text-sm leading-6 text-muted">{video.description}</p>}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : key === "reportages" ? (
          <section className="mx-auto max-w-7xl px-5 py-12">
            {collections.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <h2 className="text-xl font-black text-ink">Aucune collection publiée</h2>
                <p className="mt-3 text-sm text-muted">Les reportages et grands entretiens apparaîtront ici.</p>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {collections.map((collection) => (
                  <article key={collection.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    {collection.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={collection.coverImageUrl} alt="" className="h-52 w-full object-cover" />
                    )}
                    <div className="p-5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-secondary">{collection.type.replace("_", " ")}</p>
                      <h2 className="mt-2 text-xl font-black text-ink">{collection.title}</h2>
                      {collection.description && <p className="mt-3 text-sm leading-6 text-muted">{collection.description}</p>}
                      <Link
                        href={`/${locale}/reportages/${collection.slug}`}
                        className="mt-4 inline-block text-sm font-black text-primary"
                      >
                        Voir la collection →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : key === "actualites" ? (
          <section className="mx-auto max-w-7xl px-5 py-12">
            {newsArticles.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <h2 className="text-xl font-black text-ink">Aucune actualité publiée</h2>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {newsArticles.map((article) => (
                  <Link
                    key={article.id}
                    href={`/${locale}/articles/${article.slug}`}
                    className="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-secondary hover:shadow-lg"
                  >
                    {article.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={article.coverImageUrl}
                        alt={article.coverImageAlt ?? article.title}
                        className="h-52 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      />
                    )}
                    <div className="p-5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-secondary">
                        {article.category?.name ?? "Actualité"}
                      </p>
                      <h2 className="mt-2 block text-lg font-black leading-snug text-ink group-hover:text-primary">
                        {article.title}
                      </h2>
                      {article.excerpt && (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted">
                          {article.excerpt}
                        </p>
                      )}
                      <p className="mt-4 text-xs text-slate-400">
                        {article.author.name}
                        {article.publishedAt ? ` · ${article.publishedAt.toLocaleDateString(locale)}` : ""}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ) : key === "newsletter" ? (
          <section className="mx-auto max-w-5xl px-5 py-12">
            {newsletterCampaigns.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <h2 className="text-xl font-black text-ink">Aucune newsletter publiée</h2>
                <p className="mt-3 text-sm text-muted">
                  Les newsletters envoyées apparaîtront ici.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {newsletterCampaigns.map((campaign) => (
                  <article
                    key={campaign.id}
                    className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <p className="text-[10px] font-black uppercase tracking-widest text-secondary">
                      Édition newsletter
                    </p>
                    <h2 className="mt-2 text-xl font-black text-ink">
                      {campaign.subject}
                    </h2>
                    {campaign.sentAt && (
                      <p className="mt-2 text-xs text-slate-400">
                        Envoyée le {campaign.sentAt.toLocaleString(locale)}
                      </p>
                    )}
                    <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                      {campaign.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : key === "contact" || key === "partenariats" ? (
          <section className="mx-auto max-w-3xl px-5 py-12">
            <form action={submitContact} className="grid gap-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="kind" value={key === "partenariats" ? "PARTNERSHIP" : "CONTACT"} />
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="text-sm font-bold text-ink">Nom<input name="name" required className="mt-2 w-full rounded-md border border-slate-300 px-4 py-3 font-normal outline-none focus:border-primary" /></label>
                <label className="text-sm font-bold text-ink">Email<input name="email" required type="email" className="mt-2 w-full rounded-md border border-slate-300 px-4 py-3 font-normal outline-none focus:border-primary" /></label>
              </div>
              <label className="text-sm font-bold text-ink">Sujet<input name="subject" required className="mt-2 w-full rounded-md border border-slate-300 px-4 py-3 font-normal outline-none focus:border-primary" /></label>
              <label className="text-sm font-bold text-ink">Message<textarea name="message" required rows={6} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-4 py-3 font-normal outline-none focus:border-primary" /></label>
              <button type="submit" className="w-fit rounded-md bg-primary px-6 py-3 text-sm font-bold text-white">Envoyer le message</button>
            </form>
          </section>
        ) : (
          <section className="mx-auto max-w-7xl px-5 py-12">
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
              <h2 className="text-xl font-black text-ink">Bientôt disponible</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted">Les publications validées par la rédaction apparaîtront ici dès leur mise en ligne.</p>
              <Link href={`/${locale}`} className="mt-6 inline-block rounded-md bg-primary px-5 py-3 text-sm font-bold text-white">Retour à l&apos;accueil</Link>
            </div>
          </section>
        )}
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
