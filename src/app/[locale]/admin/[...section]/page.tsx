import Link from "next/link";
import { redirect } from "next/navigation";
import { FileText, Languages, Plus, Settings, Users, Video } from "lucide-react";
import { auth } from "@/server/auth/auth";
import ArticleEditor from "@/components/admin/article-editor";
import EditorialDesk from "@/components/admin/editorial-desk";
import MediaManager from "@/components/admin/media-manager";
import DiscoveryManager from "@/components/admin/discovery-manager";
import CommunicationManager from "@/components/admin/communication-manager";
import AdminShell from "@/components/admin/admin-shell";
import ProfileManager from "@/components/admin/profile-manager";
import SettingsManager from "@/components/admin/settings-manager";
import { prisma } from "@/lib/prisma";

const titles: Record<string, { title: string; description: string }> = {
  articles: { title: "Articles", description: "Gérez les brouillons, soumissions et validations éditoriales." },
  categories: { title: "Rubriques", description: "Gérez les catégories, les traductions et leur ordre." },
  rubriques: { title: "Rubriques", description: "Gérez les catégories, les traductions et leur ordre." },
  tags: { title: "Tags", description: "Gérez les mots-clés et leurs traductions." },
  "accueil-editorial": { title: "Accueil éditorial", description: "Configurez l’actualité urgente et l’ordre des sections." },
  newsletter: { title: "Newsletter", description: "Gérez les abonnés, confirmations et campagnes." },
  contact: { title: "Demandes", description: "Traitez les demandes de contact et partenariats." },
  advertisements: { title: "Publicités", description: "Gérez les emplacements, campagnes et calendriers." },
  analytics: { title: "Statistiques", description: "Mesurez les visiteurs, articles, vidéos et engagements." },
  profil: { title: "Mon profil", description: "Gérez vos informations professionnelles et votre mot de passe." },
  recherche: { title: "Recherche", description: "Recherchez des articles dans l’administration." },
  notifications: { title: "Notifications", description: "Consultez les affectations et décisions éditoriales." },
  "bureau-editorial": { title: "Bureau éditorial", description: "Suivez les soumissions, assignations et décisions éditoriales." },
  traductions: { title: "Traductions", description: "Préparez et faites relire les versions en français, Hausa, anglais, Kanuri et Fulfulde." },
  utilisateurs: { title: "Utilisateurs", description: "Activez les comptes, attribuez les rôles et gérez les accès du personnel." },
  medias: { title: "Médias", description: "Photothèque, vidéos YouTube et reportages audiovisuels." },
  parametres: { title: "Paramètres", description: "Configuration technique réservée à l’administrateur." },
};

async function ArticleEditorLoader({
  locale,
  section,
  role,
}: {
  locale: string;
  section: string[];
  role: string;
}) {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  const configured =
    databaseUrl.length > 0 &&
    !databaseUrl.includes("USER:PASSWORD") &&
    !databaseUrl.includes("@HOST");

  const categories = configured
    ? await prisma.category.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }).catch(() => [])
    : [];

  let initialArticle:
    | {
        id?: string;
        title?: string;
        excerpt?: string;
        content?: unknown;
        locale?: string;
        categoryId?: string | null;
        coverImageUrl?: string | null;
        coverImageAlt?: string | null;
        metaTitle?: string | null;
        metaDescription?: string | null;
        tags?: string[];
        revisionHistory?: Array<{ id: string; note: string | null; createdAt: Date }>;
        reviewComments?: Array<{ id: string; body: string; kind: string; createdAt: Date }>;
      }
    | undefined;

  if (configured && section[2] === "modifier" && section[1]) {
    const article = await prisma.article.findUnique({
      where: { id: section[1] },
      include: {
        tags: { include: { tag: true } },
        revisions: { orderBy: { createdAt: "desc" }, take: 20 },
        reviewComments: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    }).catch(() => null);
    if (article) {
      if (role === "Journalist / Correspondent" && article.authorId) {
        const session = await auth();
        const author = session?.user?.email
          ? await prisma.user.findUnique({ where: { email: session.user.email } }).catch(() => null)
          : null;
        if (!author || article.authorId !== author.id) redirect(`/${locale}/admin/articles`);
      }
      initialArticle = {
        id: article.id,
        title: article.title,
        excerpt: article.excerpt ?? "",
        content: article.content,
        locale: article.locale,
        categoryId: article.categoryId,
        coverImageUrl: article.coverImageUrl,
        coverImageAlt: article.coverImageAlt,
        metaTitle: article.metaTitle,
        metaDescription: article.metaDescription,
        tags: article.tags.map((entry) => entry.tag.name),
        revisionHistory: article.revisions.map((revision) => ({
          id: revision.id,
          note: revision.note,
          createdAt: revision.createdAt,
        })),
        reviewComments: article.reviewComments.map((comment) => ({
          id: comment.id,
          body: comment.body,
          kind: comment.kind,
          createdAt: comment.createdAt,
        })),
      };
    }
  }

  return (
    <ArticleEditor
      locale={locale}
      categories={categories}
      initialArticle={initialArticle}
    />
  );
}

export default async function AdminSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; section: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, section } = await params;
  const queryParams = await searchParams;
  const session = await auth();
  if (!session?.user) redirect(`/${locale}/admin/login`);

  const key = section[0];
  const isArticleEditor =
    key === "articles" && (section[1] === "nouveau" || section[2] === "modifier");
  const info = titles[key] ?? { title: key, description: "Module de gestion KESSALA VISION." };
  const sessionRole =
    (session.user as typeof session.user & { role?: string }).role ??
    "Journalist / Correspondent";
  const role =
    sessionRole
      .split(",")
      .map((item) => item.trim())
      .find((item) =>
        ["Administrator", "Director of Publication", "Editor-in-Chief", "Journalist / Correspondent", "Proofreader / Reviewer", "Audiovisual Manager"].includes(item)
      ) ?? "Journalist / Correspondent";
  const currentUser = session.user.email
    ? await prisma.user.findUnique({
        where: { email: session.user.email },
        include: {
          notifications: {
            where: { isRead: false },
            orderBy: { createdAt: "desc" },
            take: 10,
          },
        },
      }).catch(() => null)
    : null;
  const shellNotifications =
    currentUser?.notifications.map((notification) => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      href: notification.href,
    })) ?? [];

  if (key === "utilisateurs" && role !== "Administrator") {
    redirect(`/${locale}/admin`);
  }
  if (key === "parametres" && role !== "Administrator") {
    redirect(`/${locale}/admin`);
  }

  const Icon =
    key === "traductions" ? Languages :
    key === "utilisateurs" ? Users :
    key === "medias" ? Video :
    key === "parametres" ? Settings :
    FileText;
  const articleRows =
    key === "articles" && !isArticleEditor
      ? await prisma.article.findMany({
          where:
            role === "Journalist / Correspondent"
              ? { author: { email: session.user.email ?? "" } }
              : undefined,
          orderBy: { updatedAt: "desc" },
          take: 50,
          include: { author: { select: { name: true } }, category: { select: { name: true } } },
        }).catch(() => [])
      : [];
  const editorialArticles =
    key === "bureau-editorial"
      ? await prisma.article.findMany({
          where: role === "Journalist / Correspondent"
            ? { author: { email: session.user.email ?? "" } }
            : { status: { in: ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED", "REJECTED"] } },
          orderBy: { updatedAt: "desc" },
          take: 100,
          include: {
            author: { select: { name: true } },
            assignedEditor: { select: { id: true, name: true } },
          },
        }).catch(() => [])
      : [];
  const editorialEditors =
    key === "bureau-editorial"
      ? await prisma.user.findMany({
          where: {
            roles: {
              some: {
                role: { name: { in: ["Editor-in-Chief", "Proofreader / Reviewer"] } },
              },
            },
          },
          select: {
            id: true,
            name: true,
            roles: { include: { role: { select: { name: true } } } },
          },
        }).catch(() => [])
      : [];
  const mediaRows =
    key === "medias"
      ? await prisma.mediaAsset.findMany({
          orderBy: { createdAt: "desc" },
          take: 200,
          include: {
            usages: { select: { id: true, articleId: true, collectionId: true } },
            category: { select: { id: true, name: true } },
          },
        }).catch(() => [])
      : [];
  const videoRows =
    key === "medias"
      ? await prisma.video.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
        }).catch(() => [])
      : [];
  const mediaCategories =
    key === "medias"
      ? await prisma.category.findMany({
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        }).catch(() => [])
      : [];
  const collectionRows =
    key === "medias"
      ? await prisma.editorialCollection.findMany({
          orderBy: { createdAt: "desc" },
          include: {
            items: {
              orderBy: { position: "asc" },
              include: {
                article: { select: { id: true, title: true } },
                video: { select: { id: true, title: true } },
              },
            },
          },
        }).catch(() => [])
      : [];
  const collectionArticleRows =
    key === "medias"
      ? await prisma.article.findMany({
          where: { status: { in: ["PUBLISHED", "SCHEDULED", "APPROVED", "SUBMITTED", "UNDER_REVIEW"] } },
          orderBy: { updatedAt: "desc" },
          take: 100,
          select: { id: true, title: true },
        }).catch(() => [])
      : [];
  const discoveryCategories =
    ["categories", "rubriques"].includes(key)
      ? await prisma.category.findMany({
          orderBy: [{ position: "asc" }, { name: "asc" }],
          include: { translations: true },
        }).catch(() => [])
      : [];
  const discoveryTags =
    key === "tags"
      ? await prisma.tag.findMany({
          orderBy: { name: "asc" },
          include: { translations: true },
        }).catch(() => [])
      : [];
  const homepageSetting =
    key === "accueil-editorial"
      ? await prisma.siteSetting.findUnique({ where: { key: "homepage-editorial" } }).catch(() => null)
      : null;
  const subscribers =
    key === "newsletter"
      ? await prisma.newsletterSubscriber.findMany({
          orderBy: { createdAt: "desc" },
          take: 200,
        }).catch(() => [])
      : [];
  const campaigns =
    key === "newsletter"
      ? await prisma.newsletterCampaign.findMany({
          orderBy: { createdAt: "desc" },
          take: 50,
        }).catch(() => [])
      : [];
  const contacts =
    key === "contact"
      ? await prisma.contactMessage.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
        }).catch(() => [])
      : [];
  const advertisements =
    key === "advertisements"
      ? await prisma.advertisement.findMany({
          orderBy: [{ position: "asc" }, { createdAt: "desc" }],
          take: 100,
        }).catch(() => [])
      : [];
  const newsUsers =
    key === "utilisateurs"
      ? await prisma.user.findMany({
          orderBy: { name: "asc" },
          include: { roles: { include: { role: true } } },
        }).catch(() => [])
      : [];
  const generalSetting =
    key === "parametres"
      ? await prisma.siteSetting.findUnique({ where: { key: "general" } }).catch(() => null)
      : null;
  const socialSetting =
    key === "parametres"
      ? await prisma.siteSetting.findUnique({ where: { key: "social" } }).catch(() => null)
      : null;
  const profileUser =
    key === "profil"
      ? await prisma.user.findUnique({
          where: { email: session.user.email ?? "" },
        }).catch(() => null)
      : null;
  const notificationRows =
    key === "notifications"
      ? await prisma.notification.findMany({
          where: { userId: currentUser?.id },
          orderBy: { createdAt: "desc" },
          take: 100,
        }).catch(() => [])
      : [];
  const adminSearch =
    typeof queryParams.q === "string" ? queryParams.q.trim() : "";
  const searchResults =
    key === "recherche" && adminSearch
      ? await prisma.article.findMany({
          where: {
            OR: [
              { title: { contains: adminSearch, mode: "insensitive" } },
              { excerpt: { contains: adminSearch, mode: "insensitive" } },
              { slug: { contains: adminSearch, mode: "insensitive" } },
            ],
          },
          orderBy: { updatedAt: "desc" },
          take: 30,
          include: { author: { select: { name: true } } },
        }).catch(() => [])
      : [];
  const analytics =
    key === "analytics"
      ? await (async () => {
          const since = new Date();
          since.setUTCDate(since.getUTCDate() - 30);
          const events = await prisma.analyticsEvent.findMany({
            where: { createdAt: { gte: since } },
            orderBy: { createdAt: "desc" },
            take: 5000,
          }).catch(() => []);
          const articleViews = events.filter((event) => event.kind === "ARTICLE_VIEW").length;
          const videoViews = events.filter((event) => event.kind === "VIDEO_VIEW").length;
          const searches = events.filter((event) => event.kind === "SEARCH").length;
          const visitors = new Set(events.map((event) => event.ipHash).filter(Boolean)).size;
          const topArticles = await prisma.analyticsEvent.groupBy({
            by: ["articleId"],
            where: { kind: "ARTICLE_VIEW", createdAt: { gte: since }, articleId: { not: null } },
            _count: { _all: true },
            orderBy: { _count: { articleId: "desc" } },
            take: 10,
          }).catch(() => []);
          const articleIds = topArticles.map((item) => item.articleId).filter((id): id is string => Boolean(id));
          const articleTitles = articleIds.length
            ? await prisma.article.findMany({
                where: { id: { in: articleIds } },
                select: { id: true, title: true },
              }).catch(() => [])
            : [];
          return {
            visitors,
            articleViews,
            videoViews,
            searches,
            topArticles: topArticles.map((item) => ({
              title: articleTitles.find((article) => article.id === item.articleId)?.title ?? "Article",
              count: item._count._all,
            })),
          };
        })()
      : null;

  return (
    <AdminShell
      locale={locale}
      role={role}
      name={session.user.name ?? "Utilisateur"}
      notifications={shellNotifications}
      title={isArticleEditor ? "Éditeur d’article" : info.title}
    >
      <div className="mx-auto max-w-6xl">
        {isArticleEditor ? (
          <ArticleEditorLoader locale={locale} section={section} role={role} />
        ) : (
          <>
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="rounded-md bg-secondary/10 p-2 text-secondary"><Icon size={21} /></div>
                  <h1 className="text-2xl font-black text-slate-900">{info.title}</h1>
                </div>
                <p className="mt-3 text-sm text-slate-500">{info.description}</p>
              </div>
              {key === "articles" && (
                <Link href={`/${locale}/admin/articles/nouveau`} className="hidden items-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-900 sm:flex">
                  <Plus size={17} className="text-white" />
                  <span className="text-white">Nouvel article</span>
                </Link>
              )}
            </div>
            {key === "analytics" && analytics ? (
              <div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    ["Visiteurs uniques", analytics.visitors],
                    ["Lectures d’articles", analytics.articleViews],
                    ["Lectures vidéo", analytics.videoViews],
                    ["Recherches", analytics.searches],
                  ].map(([label, value]) => (
                    <article key={String(label)} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-xs font-bold text-slate-500">{label}</p>
                      <p className="mt-2 text-3xl font-black text-slate-900">{value}</p>
                    </article>
                  ))}
                </div>
                <section className="mt-6 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-black text-slate-900">Articles les plus lus — 30 derniers jours</h2></div>
                  {analytics.topArticles.length === 0 ? (
                    <p className="px-5 py-10 text-center text-sm text-slate-500">Aucune lecture enregistrée.</p>
                  ) : analytics.topArticles.map((item) => (
                    <div key={item.title} className="flex items-center justify-between border-b border-slate-100 px-5 py-4 last:border-0">
                      <span className="truncate pr-4 text-sm font-bold text-slate-700">{item.title}</span>
                      <span className="text-sm font-black text-primary">{item.count}</span>
                    </div>
                  ))}
                </section>
              </div>
            ) : ["newsletter", "contact", "advertisements"].includes(key) ? (
              <CommunicationManager
                mode={key === "newsletter" ? "newsletter" : key === "contact" ? "contact" : "advertisements"}
                subscribers={subscribers}
                campaigns={campaigns}
                contacts={contacts}
                advertisements={advertisements}
              />
            ) : ["categories", "rubriques", "tags", "accueil-editorial"].includes(key) ? (
              <DiscoveryManager
                mode={key === "tags" ? "tags" : key === "accueil-editorial" ? "homepage" : "categories"}
                categories={discoveryCategories.map((category) => ({
                  id: category.id,
                  name: category.name,
                  slug: category.slug,
                  description: category.description,
                  imageUrl: category.imageUrl,
                  position: category.position,
                  isPublished: category.isPublished,
                  translations: category.translations,
                }))}
                tags={discoveryTags.map((tag) => ({
                  id: tag.id,
                  name: tag.name,
                  slug: tag.slug,
                  translations: tag.translations,
                }))}
                breakingNews={
                  homepageSetting?.value && typeof homepageSetting.value === "object"
                    ? String((homepageSetting.value as Record<string, unknown>).breakingNews ?? "")
                    : ""
                }
                sectionOrder={
                  homepageSetting?.value && typeof homepageSetting.value === "object"
                    ? (((homepageSetting.value as Record<string, unknown>).sectionOrder as string[]) ?? [])
                    : []
                }
              />
            ) : key === "medias" ? (
              <MediaManager
                media={mediaRows.map((item) => ({
                  id: item.id,
                  fileName: item.fileName,
                  publicUrl: item.publicUrl,
                  mimeType: item.mimeType,
                  sizeBytes: item.sizeBytes,
                  altText: item.altText,
                  caption: item.caption,
                  createdAt: item.createdAt,
                  categoryId: item.categoryId,
                  category: item.category,
                  usages: item.usages,
                }))}
                videos={videoRows.map((video) => ({
                  id: video.id,
                  youtubeId: video.youtubeId,
                  title: video.title,
                  description: video.description,
                  thumbnail: video.thumbnail,
                  isFeatured: video.isFeatured,
                }))}
                categories={mediaCategories}
                articles={collectionArticleRows}
                collections={collectionRows.map((collection) => ({
                  id: collection.id,
                  slug: collection.slug,
                  title: collection.title,
                  type: collection.type,
                  items: collection.items,
                }))}
              />
            ) : key === "bureau-editorial" ? (
              <EditorialDesk
                role={role}
                articles={editorialArticles.map((article) => ({
                  id: article.id,
                  title: article.title,
                  status: article.status,
                  author: article.author,
                  assignedEditor: article.assignedEditor,
                }))}
                editors={editorialEditors.map((editor) => ({
                  id: editor.id,
                  name: editor.name,
                  role: editor.roles[0]?.role.name ?? "Éditeur",
                }))}
              />
            ) : key === "utilisateurs" ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="grid grid-cols-[1fr_180px_140px] gap-4 border-b border-slate-200 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 max-sm:hidden">
                  <span>Utilisateur</span><span>Rôle</span><span>Statut</span>
                </div>
                {newsUsers.length === 0 ? (
                  <p className="px-5 py-12 text-center text-sm text-slate-500">Aucun utilisateur enregistré.</p>
                ) : newsUsers.map((user) => (
                  <div key={user.id} className="grid gap-2 border-b border-slate-100 px-5 py-4 last:border-0 sm:grid-cols-[1fr_180px_140px] sm:items-center">
                    <div><p className="text-sm font-black text-slate-800">{user.name}</p><p className="mt-1 text-xs text-slate-400">@{user.username ?? user.email}</p></div>
                    <span className="text-xs font-bold text-primary">{user.roles.map((entry) => entry.role.name).join(", ")}</span>
                    <span className={`w-fit rounded-full px-2 py-1 text-[10px] font-black ${user.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{user.status}</span>
                  </div>
                ))}
              </div>
            ) : key === "traductions" ? (
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-black text-slate-900">Gestion des traductions</h2>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
                  Les versions linguistiques sont gérées avec chaque article, rubrique et tag. Sélectionnez une traduction depuis l’éditeur d’article ou les modules Rubriques et Tags.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {["Français", "Hausa", "English", "Kanuri", "Fulfulde"].map((language) => (
                    <div key={language} className="rounded-md border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700">{language}</div>
                  ))}
                </div>
              </div>
            ) : key === "profil" && profileUser ? (
              <ProfileManager
                name={profileUser.name}
                username={profileUser.username}
                email={profileUser.email}
                phone={profileUser.phone}
                title={profileUser.title}
                bio={profileUser.bio}
                image={profileUser.image}
                role={role}
              />
            ) : key === "recherche" ? (
              <div>
                <form method="get" className="mb-6 flex gap-2 rounded-lg border border-slate-200 bg-white p-3">
                  <input name="q" defaultValue={adminSearch} placeholder="Rechercher un article..." className="min-w-0 flex-1 px-3 py-2 text-sm outline-none" />
                  <button type="submit" className="rounded-md bg-primary px-4 py-2 text-xs font-black text-white">Rechercher</button>
                </form>
                {adminSearch && searchResults.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">Aucun article trouvé.</div>
                ) : (
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    {searchResults.map((article) => (
                      <div key={article.id} className="flex items-center justify-between border-b border-slate-100 px-5 py-4 last:border-0">
                        <div><p className="text-sm font-black text-slate-800">{article.title}</p><p className="mt-1 text-xs text-slate-400">{article.author.name} · {article.status}</p></div>
                        <Link href={`/${locale}/admin/articles/${article.id}/modifier`} className="text-xs font-black text-primary">Ouvrir</Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : key === "notifications" ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                {notificationRows.length === 0 ? (
                  <p className="px-5 py-12 text-center text-sm text-slate-500">Aucune notification.</p>
                ) : notificationRows.map((notification) => (
                  <Link key={notification.id} href={notification.href ?? `/${locale}/admin`} className="block border-b border-slate-100 px-5 py-4 last:border-0 hover:bg-slate-50">
                    <div className="flex items-start justify-between gap-4">
                      <div><p className="text-sm font-black text-slate-800">{notification.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{notification.message}</p></div>
                      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? "bg-slate-200" : "bg-secondary"}`} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : key === "parametres" ? (
              <SettingsManager
                general={(generalSetting?.value as Record<string, unknown>) ?? {}}
                social={(socialSetting?.value as Record<string, unknown>) ?? {}}
              />
            ) : key === "articles" ? (
              articleRows.length > 0 ? (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="grid grid-cols-[1fr_150px_150px_100px] gap-4 border-b border-slate-200 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 max-sm:hidden">
                    <span>Article</span><span>Statut</span><span>Rubrique</span><span />
                  </div>
                  {articleRows.map((article) => (
                    <div key={article.id} className="grid gap-3 border-b border-slate-100 px-5 py-4 last:border-0 sm:grid-cols-[1fr_150px_150px_100px] sm:items-center">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-800">{article.title}</p>
                        <p className="mt-1 text-xs text-slate-400">{article.author.name} · {article.updatedAt.toLocaleDateString("fr-FR")}</p>
                      </div>
                      <span className="w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black text-slate-600">{article.status}</span>
                      <span className="text-xs text-slate-500">{article.category?.name ?? "Sans rubrique"}</span>
                      <Link href={`/${locale}/admin/articles/${article.id}/modifier`} className="text-right text-xs font-bold text-primary">Modifier</Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <Icon size={32} className="mx-auto text-slate-300" />
                  <h2 className="mt-4 text-lg font-black text-slate-800">Aucun article</h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Créez votre premier article pour démarrer le circuit éditorial.</p>
                </div>
              )
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <Icon size={32} className="mx-auto text-slate-300" />
                <h2 className="mt-4 text-lg font-black text-slate-800">Module disponible</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">Ce module est accessible selon vos autorisations. Aucun élément n’est actuellement configuré.</p>
              </div>
            )}
          </>
        )}
      </div>
    </AdminShell>
  );
}
