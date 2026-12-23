import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  Bell,
  ChevronDown,
  FileText,
  LayoutDashboard,
  Languages,
  Menu,
  Newspaper,
  Search,
  Settings,
  Users,
  Video,
  CheckCircle2,
  Clock3,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { auth } from "@/server/auth/auth";
import AdminSignOut from "@/components/admin/admin-sign-out";
import { prisma } from "@/lib/prisma";

const rolePermissions: Record<string, string[]> = {
  Administrator: ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Utilisateurs", "Médias", "Paramètres"],
  "Director of Publication": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Médias"],
  "Editor-in-Chief": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Médias"],
  "Journalist / Correspondent": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Proofreader / Reviewer": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Audiovisual Manager": ["Vue d'ensemble", "Articles", "Médias"],
};

const sectionIcons: Record<string, typeof LayoutDashboard> = {
  "Vue d'ensemble": LayoutDashboard,
  Articles: Newspaper,
  Traductions: Languages,
  Utilisateurs: Users,
  Médias: Video,
  Paramètres: Settings,
};

export default async function AdminDashboard({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  if (!session?.user) redirect(`/${locale}/admin/login`);

  const role =
    (session.user as typeof session.user & { role?: string }).role ??
    "Journalist / Correspondent";
  const notificationUser = session.user.email
    ? await prisma.user.findUnique({
          where: { email: session.user.email! },
          include: {
            notifications: {
              where: { isRead: false },
              orderBy: { createdAt: "desc" },
              take: 5,
            },
          },
        })
    : null;
  const notifications = notificationUser?.notifications ?? [];
  const resolvedRole =
    role
      .split(",")
      .map((item) => item.trim())
      .find((item) => rolePermissions[item]) ?? role;
  const menu = rolePermissions[resolvedRole] ?? ["Vue d'ensemble", "Articles"];
  const name = session.user.name ?? "Utilisateur";
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const recentArticles = await prisma.article.findMany({
    orderBy: { updatedAt: "desc" },
    take: 5,
    include: { author: { select: { name: true } } },
  }).catch(() => []);
  const statusLabels: Record<string, { label: string; accent: "amber" | "blue" | "emerald" }> = {
    DRAFT: { label: "Brouillon", accent: "blue" },
    SUBMITTED: { label: "Soumis", accent: "blue" },
    UNDER_REVIEW: { label: "À réviser", accent: "amber" },
    CHANGES_REQUESTED: { label: "Corrections", accent: "amber" },
    APPROVED: { label: "Approuvé", accent: "emerald" },
    SCHEDULED: { label: "Programmé", accent: "emerald" },
    PUBLISHED: { label: "Publié", accent: "emerald" },
    REJECTED: { label: "Rejeté", accent: "amber" },
    ARCHIVED: { label: "Archivé", accent: "blue" },
  };
  const articles = recentArticles.map((article) => ({
    id: article.id,
    title: article.title,
    status: statusLabels[article.status]?.label ?? article.status,
    author: article.author.name,
    time: article.updatedAt.toLocaleDateString("fr-FR"),
    accent: statusLabels[article.status]?.accent ?? "blue",
  }));
  const [publishedCount, pendingCount, draftCount] = await Promise.all([
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.article.count({
      where: { status: { in: ["SUBMITTED", "UNDER_REVIEW", "CHANGES_REQUESTED", "APPROVED"] } },
    }),
    prisma.article.count({ where: { status: "DRAFT" } }),
  ]).catch(() => [0, 0, 0]);

  return (
    <main className="min-h-screen bg-slate-100 lg:flex">
      <aside className="hidden w-[248px] shrink-0 flex-col bg-slate-950 text-white lg:flex">
        <div className="flex h-[72px] items-center border-b border-white/10 px-6">
          <Link href={`/${locale}`} aria-label="Accueil KESSALA VISION" className="flex items-center gap-2">
            <Image src="/kessala-logo.png" alt="KESSALA VISION" width={44} height={44} className="h-11 w-11 rounded-full bg-white object-contain" />
            <span className="text-sm font-black leading-tight tracking-wide">KESSALA <span className="text-secondary">VISION</span></span>
          </Link>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-5">
          {menu.map((item, index) => {
            const Icon = sectionIcons[item] ?? FileText;
            const href =
              item === "Vue d'ensemble"
                ? `/${locale}/admin`
                : `/${locale}/admin/${item.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")}`;
            return (
              <Link
                key={item}
                href={href}
                className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm font-bold transition ${
                  index === 0 ? "bg-secondary text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={18} />
                {item}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-md bg-white/5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-xs font-black">{initials}</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">{name}</p>
              <p className="mt-1 truncate text-[10px] text-slate-400">{resolvedRole}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button type="button" className="rounded-md border border-slate-200 p-2 text-slate-600 lg:hidden" aria-label="Ouvrir le menu">
              <Menu size={19} />
            </button>
            <div>
              <p className="text-xs font-bold text-slate-400">Espace rédaction</p>
              <h1 className="text-lg font-black text-slate-900">Tableau de bord</h1>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href={`/${locale}/admin/recherche`} aria-label="Rechercher" className="hidden h-10 w-10 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 sm:flex">
              <Search size={18} />
            </Link>
            <Link href={`/${locale}/admin/notifications`} aria-label="Notifications" className="relative h-10 w-10 rounded-md text-slate-500 hover:bg-slate-100">
              <Bell size={18} className="mx-auto" />
              {notifications.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-secondary px-1 text-[8px] font-black text-white">
                  {notifications.length}
                </span>
              )}
            </Link>
            <div className="mx-1 h-8 w-px bg-slate-200" />
            <Link href={`/${locale}/admin/profil`} className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-black text-white">{initials}</div>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </Link>
            <AdminSignOut />
          </div>
        </header>

        <div className="p-4 lg:p-8">
          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-bold text-secondary">Bonjour, {name.split(" ")[0]}</p>
              <h2 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">Voici l’activité de la rédaction</h2>
            </div>
            {menu.includes("Articles") && (
              <Link href={`/${locale}/admin/articles/nouveau`} className="flex w-fit items-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-900">
                <PenLine size={17} className="text-white" />
                <span className="text-white">Nouvel article</span>
              </Link>
            )}
          </div>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Articles publiés", value: String(publishedCount), detail: "Disponibles sur le site", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
              { label: "En attente", value: String(pendingCount), detail: "Soumissions et validations", icon: Clock3, color: "text-amber-600 bg-amber-50" },
              { label: "Brouillons", value: String(draftCount), detail: "Articles non soumis", icon: FileText, color: "text-blue-600 bg-blue-50" },
              { label: "Traductions", value: "5", detail: "4 langues actives", icon: Languages, color: "text-violet-600 bg-violet-50" },
            ].map((stat) => (
              <article key={stat.label} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-500">{stat.label}</p>
                    <p className="mt-2 text-3xl font-black text-slate-900">{stat.value}</p>
                  </div>
                  <div className={`rounded-md p-2.5 ${stat.color}`}><stat.icon size={20} /></div>
                </div>
                <p className="mt-4 text-xs font-semibold text-slate-400">{stat.detail}</p>
              </article>
            ))}
          </section>

          <section className="mt-6 grid gap-6 xl:grid-cols-[1.55fr_.45fr]">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <h3 className="font-black text-slate-900">Articles récents</h3>
                {menu.includes("Articles") && <Link href={`/${locale}/admin/articles`} className="text-xs font-bold text-primary">Voir tous</Link>}
              </div>
              <div className="divide-y divide-slate-100">
                {articles.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-slate-500">Aucun article créé.</p>
                ) : articles.map((article) => (
                  <div key={article.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <Link href={`/${locale}/admin/bureau-editorial`} className="block truncate text-sm font-bold text-slate-800 hover:text-primary">
                        {article.title}
                      </Link>
                      <p className="mt-1 text-xs text-slate-400">{article.author} · {article.time}</p>
                    </div>
                    <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-black ${
                      article.accent === "emerald" ? "bg-emerald-50 text-emerald-700" :
                      article.accent === "amber" ? "bg-amber-50 text-amber-700" :
                      "bg-blue-50 text-blue-700"
                    }`}>{article.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <aside className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-secondary" />
                <h3 className="font-black text-slate-900">Votre accès</h3>
              </div>
              <p className="mt-4 text-sm font-bold text-primary">{resolvedRole}</p>
              <div className="mt-4 space-y-2">
                {menu.map((item) => (
                  <div key={item} className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    {item}
                  </div>
                ))}
              </div>
            </aside>
          </section>

          <section className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ...(menu.includes("Bureau éditorial") ? [{ title: "Revoir les soumissions", text: "Examiner, approuver, programmer ou publier les articles.", icon: FileText, href: "bureau-editorial" }] : []),
              { title: "Soumettre un article", text: "Créer puis envoyer à la revue éditoriale.", icon: PenLine, href: "articles/nouveau" },
              { title: "Gérer les traductions", text: "Préparer les versions linguistiques.", icon: Languages, href: "traductions" },
              { title: "Consulter les médias", text: "Bibliothèque vidéo et photothèque.", icon: Video, href: "medias" },
            ].map((action) => (
              <Link key={action.title} href={`/${locale}/admin/${action.href}`} className="group rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-secondary">
                <action.icon size={20} className="text-secondary" />
                <h3 className="mt-4 font-black text-slate-900 group-hover:text-primary">{action.title}</h3>
                <p className="mt-2 text-xs leading-5 text-slate-500">{action.text}</p>
              </Link>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
