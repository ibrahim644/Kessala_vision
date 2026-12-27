import Link from "next/link";
import { redirect } from "next/navigation";
import {
  FileText,
  Languages,
  Video,
  CheckCircle2,
  Clock3,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { auth } from "@/server/auth/auth";
import AdminShell from "@/components/admin/admin-shell";
import { prisma } from "@/lib/prisma";

const rolePermissions: Record<string, string[]> = {
  Administrator: ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Utilisateurs", "Médias", "Paramètres"],
  "Director of Publication": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Médias"],
  "Editor-in-Chief": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Médias"],
  "Journalist / Correspondent": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Proofreader / Reviewer": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Audiovisual Manager": ["Vue d'ensemble", "Articles", "Médias"],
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
    <AdminShell
      locale={locale}
      role={role}
      name={name}
      notifications={notifications.map((notification) => ({
        id: notification.id,
        title: notification.title,
        message: notification.message,
        href: notification.href,
      }))}
      title="Tableau de bord"
    >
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
    </AdminShell>
  );
}
