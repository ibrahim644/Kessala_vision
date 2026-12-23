"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Session } from "next-auth";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";
import type { ArticleStatus } from "@prisma/client";
import { syncArticleMediaUsages } from "@/server/actions/media";

const rolePermissions: Record<string, Set<string>> = {
  Administrator: new Set(["articles.view", "articles.create", "articles.submit", "articles.review", "articles.publish"]),
  "Director of Publication": new Set(["articles.view", "articles.create", "articles.submit", "articles.review", "articles.publish"]),
  "Editor-in-Chief": new Set(["articles.view", "articles.create", "articles.submit", "articles.review"]),
  "Journalist / Correspondent": new Set(["articles.view", "articles.create", "articles.submit"]),
  "Proofreader / Reviewer": new Set(["articles.view", "articles.review"]),
  "Audiovisual Manager": new Set(["articles.view", "articles.create", "articles.submit", "media.manage"]),
};

function roleFor(session: Session | null) {
  if (!session?.user) return null;
  const role =
    (session.user as typeof session.user & { role?: string }).role ??
    null;
  if (!role) return null;
  return role
    .split(",")
    .map((item) => item.trim())
    .find((item) => rolePermissions[item]) ?? role.trim();
}

function can(role: string | null, permission: string) {
  return !!role && rolePermissions[role]?.has(permission);
}

async function databaseIsConfigured() {
  const url = process.env.DATABASE_URL ?? "";
  return url.length > 0 && !url.includes("USER:PASSWORD") && !url.includes("@HOST");
}

const createArticleSchema = z.object({
  title: z.string().trim().min(5).max(180),
  excerpt: z.string().trim().max(500),
  content: z.string().trim().min(20),
  categoryId: z.string().optional(),
  locale: z.enum(["fr", "ha", "en", "kan", "ff"]).default("fr"),
  coverImageUrl: z.string().url().or(z.literal("")).optional(),
  coverImageAlt: z.string().trim().max(255).optional(),
  metaTitle: z.string().trim().max(70).optional(),
  metaDescription: z.string().trim().max(160).optional(),
  tags: z.string().optional(),
  articleId: z.string().optional(),
});

export async function createAndSubmitArticle(formData: FormData) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!can(role, "articles.create") || !can(role, "articles.submit")) {
    throw new Error("Non autorisé.");
  }

  const parsed = createArticleSchema.safeParse({
    title: formData.get("title"),
    excerpt: formData.get("excerpt") ?? "",
    content: formData.get("content"),
    categoryId: formData.get("categoryId") || undefined,
    locale: formData.get("locale") || "fr",
  });
  if (!parsed.success) throw new Error("Données invalides.");
  if (!(await databaseIsConfigured())) {
    throw new Error("Base de données non configurée.");
  }

  const userId = session?.user?.id;
  if (!userId) throw new Error("Session invalide.");

  const slugBase = parsed.data.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  await prisma.article.create({
    data: {
      slug: `${slugBase}-${Date.now().toString(36)}`,
      title: parsed.data.title,
      excerpt: parsed.data.excerpt,
      content: { blocks: [{ type: "paragraph", text: parsed.data.content }] },
      locale: parsed.data.locale,
      status: "SUBMITTED",
      authorId: userId,
      categoryId: parsed.data.categoryId,
    },
  });
  revalidatePath("/fr/admin");
  return { ok: true };
}

export async function saveArticle(formData: FormData, mode: "draft" | "submit") {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!can(role, "articles.create") || (mode === "submit" && !can(role, "articles.submit"))) {
    throw new Error("Non autorisé.");
  }

  const parsed = createArticleSchema.safeParse({
    articleId: formData.get("articleId") || undefined,
    title: formData.get("title"),
    excerpt: formData.get("excerpt") ?? "",
    content: formData.get("content"),
    categoryId: formData.get("categoryId") || undefined,
    locale: formData.get("locale") || "fr",
    coverImageUrl: formData.get("coverImageUrl") || "",
    coverImageAlt: formData.get("coverImageAlt") || "",
    metaTitle: formData.get("metaTitle") || "",
    metaDescription: formData.get("metaDescription") || "",
    tags: formData.get("tags") || "",
  });
  if (!parsed.success) throw new Error("Veuillez vérifier les informations obligatoires.");
  if (!(await databaseIsConfigured())) throw new Error("Base de données non configurée.");

  const email = session?.user?.email;
  if (!email) throw new Error("Session invalide.");
  let author;
  try {
    author = await prisma.user.findUnique({ where: { email } });
    if (!author && session?.user?.name) {
      author = await prisma.user.findFirst({
        where: { name: session.user.name },
      });
    }
  } catch (error) {
    throw new Error(
      "La base de données est temporairement inaccessible. Réessayez dans quelques instants.",
      { cause: error }
    );
  }
  if (!author) throw new Error("Compte utilisateur introuvable dans la base.");

  let contentJson: unknown;
  try {
    contentJson = JSON.parse(parsed.data.content);
  } catch {
    throw new Error("Contenu invalide.");
  }

  const slugBase = parsed.data.title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const tags = parsed.data.tags
    ? [...new Set(parsed.data.tags.split(",").map((tag) => tag.trim()).filter(Boolean))]
    : [];

  const existing = parsed.data.articleId
    ? await prisma.article.findUnique({
        where: { id: parsed.data.articleId },
        include: { tags: true },
      })
    : null;

  if (existing && role === "Journalist / Correspondent" && existing.authorId !== author.id) {
    throw new Error("Vous ne pouvez modifier que vos propres articles.");
  }

  const status: ArticleStatus = mode === "submit" ? "SUBMITTED" : "DRAFT";
  const data = {
    title: parsed.data.title,
    excerpt: parsed.data.excerpt || null,
    content: contentJson as object,
    locale: parsed.data.locale,
    categoryId: parsed.data.categoryId || null,
    coverImageUrl: parsed.data.coverImageUrl || null,
    coverImageAlt: parsed.data.coverImageAlt || null,
    metaTitle: parsed.data.metaTitle || null,
    metaDescription: parsed.data.metaDescription || null,
    status,
  };

  if (existing) {
    const updated = await prisma.article.update({
      where: { id: existing.id },
      data: {
        ...data,
        revisions: {
          create: {
            editorId: author.id,
            title: existing.title,
            excerpt: existing.excerpt,
            content: existing.content as object,
            note: mode === "submit" ? "Article soumis pour relecture" : "Sauvegarde de brouillon",
          },
        },
        tags: {
          deleteMany: {},
          create: await Promise.all(
            tags.map(async (name) => {
              const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
              const tag = await prisma.tag.upsert({
                where: { name },
                update: {},
                create: { name, slug },
              });
              return { tag: { connect: { id: tag.id } } };
            })
          ),
        },
      },
    });
    try {
      await syncArticleMediaUsages(
        updated.id,
        contentJson,
        parsed.data.coverImageUrl || null
      );
    } catch (error) {
      console.error("Article saved, but media usage synchronization failed", error);
    }
    if (mode === "submit") {
      try {
        const reviewers = await prisma.user.findMany({
          where: {
            roles: {
              some: {
                role: {
                  name: { in: ["Editor-in-Chief", "Proofreader / Reviewer", "Director of Publication"] },
                },
              },
            },
          },
          select: { id: true },
        });
        if (reviewers.length > 0) {
          await prisma.notification.createMany({
            data: reviewers.map((reviewer) => ({
              userId: reviewer.id,
              title: "Nouvelle soumission",
              message: `« ${parsed.data.title} » attend une revue éditoriale.`,
              href: "/fr/admin/bureau-editorial",
            })),
          });
        }
      } catch (error) {
        console.error("Article submitted, but review notifications failed", error);
      }
    }
    revalidatePath("/fr/admin");
    revalidatePath("/fr/admin/articles");
    revalidatePath("/fr/admin/bureau-editorial");
    return { ok: true, id: updated.id };
  } else {
    const created = await prisma.article.create({
      data: {
        ...data,
        slug: `${slugBase}-${Date.now().toString(36)}`,
        authorId: author.id,
        tags: {
          create: await Promise.all(
            tags.map(async (name) => {
              const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
              const tag = await prisma.tag.upsert({
                where: { name },
                update: {},
                create: { name, slug },
              });
              return { tag: { connect: { id: tag.id } } };
            })
          ),
        },
      },
    });
    try {
      await syncArticleMediaUsages(
        created.id,
        contentJson,
        parsed.data.coverImageUrl || null
      );
    } catch (error) {
      console.error("Article saved, but media usage synchronization failed", error);
    }
    if (mode === "submit") {
      try {
        const reviewers = await prisma.user.findMany({
          where: {
            roles: {
              some: {
                role: {
                  name: { in: ["Editor-in-Chief", "Proofreader / Reviewer", "Director of Publication"] },
                },
              },
            },
          },
          select: { id: true },
        });
        if (reviewers.length > 0) {
          await prisma.notification.createMany({
            data: reviewers.map((reviewer) => ({
              userId: reviewer.id,
              title: "Nouvelle soumission",
              message: `« ${parsed.data.title} » attend une revue éditoriale.`,
              href: "/fr/admin/bureau-editorial",
            })),
          });
        }
      } catch (error) {
        console.error("Article submitted, but review notifications failed", error);
      }
    }
    revalidatePath("/fr/admin");
    revalidatePath("/fr/admin/articles");
    revalidatePath("/fr/admin/bureau-editorial");
    return { ok: true, id: created.id };
  }
}

const transitionSchema = z.object({
  articleId: z.string().min(1),
  note: z.string().trim().max(2000).optional(),
});

export async function reviewArticle(formData: FormData, decision: "approve" | "changes" | "reject") {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!can(role, "articles.review")) throw new Error("Non autorisé.");

  const parsed = transitionSchema.safeParse({
    articleId: formData.get("articleId"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) throw new Error("Article invalide.");
  if (!(await databaseIsConfigured())) throw new Error("Base de données non configurée.");

  const status =
    decision === "approve" ? "APPROVED" :
    decision === "changes" ? "CHANGES_REQUESTED" :
    "REJECTED";

  await prisma.article.update({
    where: { id: parsed.data.articleId },
    data: { status },
  });
  revalidatePath("/fr/admin");
  return { ok: true };
}

export async function publishArticle(formData: FormData) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!can(role, "articles.publish")) {
    throw new Error("Seul le Directeur de publication ou un administrateur peut publier.");
  }

  const articleId = String(formData.get("articleId") ?? "");
  const scheduledAtValue = String(formData.get("scheduledAt") ?? "");
  if (!articleId) throw new Error("Article invalide.");
  if (!(await databaseIsConfigured())) throw new Error("Base de données non configurée.");

  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article || article.status !== "APPROVED") {
    throw new Error("L’article doit être approuvé avant publication.");
  }

  await prisma.article.update({
    where: { id: articleId },
    data: scheduledAtValue
      ? { status: "SCHEDULED", scheduledAt: new Date(scheduledAtValue) }
      : { status: "PUBLISHED", publishedAt: new Date(), scheduledAt: null },
  });
  revalidatePath("/fr/admin");
  revalidatePath("/fr/admin/bureau-editorial");
  revalidatePath(`/${article.locale}/articles/${article.slug}`);
  revalidatePath(`/${article.locale}`);
  return { ok: true };
}

async function currentUser(session: Session | null) {
  if (!session?.user?.email) return null;
  return prisma.user.findUnique({ where: { email: session.user.email } });
}

export async function submitArticle(articleId: string) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!can(role, "articles.submit")) throw new Error("Non autorisé.");
  const user = await currentUser(session);
  if (!user) throw new Error("Compte introuvable.");
  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article || article.authorId !== user.id) throw new Error("Article introuvable ou vous n’en êtes pas l’auteur.");
  if (!["DRAFT", "CHANGES_REQUESTED", "REJECTED"].includes(article.status)) {
    throw new Error("Cet article ne peut pas être soumis dans son état actuel.");
  }

  await prisma.article.update({
    where: { id: articleId },
    data: { status: "SUBMITTED", rejectionReason: null, rejectedAt: null },
  });
  await prisma.notification.create({
    data: {
      userId: user.id,
      title: "Article soumis",
      message: `Votre article « ${article.title} » a été soumis pour revue.`,
      href: "/fr/admin/editorial-desk",
    },
  });
  const reviewers = await prisma.user.findMany({
    where: {
      roles: {
        some: {
          role: {
            name: { in: ["Editor-in-Chief", "Proofreader / Reviewer", "Director of Publication"] },
          },
        },
      },
    },
    select: { id: true },
  });
  if (reviewers.length > 0) {
    await prisma.notification.createMany({
      data: reviewers.map((reviewer) => ({
        userId: reviewer.id,
        title: "Nouvelle soumission",
        message: `« ${article.title} » attend une revue éditoriale.`,
        href: "/fr/admin/bureau-editorial",
      })),
    });
  }
  await prisma.auditLog.create({
    data: { userId: user.id, action: "ARTICLE_SUBMITTED", entityType: "Article", entityId: articleId, details: { status: "SUBMITTED" } },
  });
  revalidatePath("/fr/admin");
  return { ok: true };
}

export async function assignArticle(articleId: string, editorId: string) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!["Editor-in-Chief", "Director of Publication", "Administrator"].includes(role ?? "")) {
    throw new Error("Assignation réservée à la direction éditoriale.");
  }
  const editor = await prisma.user.findUnique({
    where: { id: editorId },
    include: { roles: { include: { role: true } } },
  });
  if (!editor) throw new Error("Utilisateur introuvable.");
  const validEditor = editor.roles.some((entry) =>
    ["Editor-in-Chief", "Proofreader / Reviewer"].includes(entry.role.name)
  );
  if (!validEditor) throw new Error("Seul un rédacteur en chef ou un réviseur peut être assigné.");

  const article = await prisma.article.update({
    where: { id: articleId },
    data: { assignedEditorId: editorId, status: "UNDER_REVIEW" },
  });
  await prisma.notification.create({
    data: {
      userId: editorId,
      title: "Article assigné",
      message: `L’article « ${article.title} » vous a été assigné.`,
      href: `/fr/admin/editorial-desk/${articleId}`,
    },
  });
  revalidatePath("/fr/admin");
  return { ok: true };
}

export async function editorDecision(articleId: string, decision: "approve" | "changes" | "reject", comment: string) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!["Editor-in-Chief", "Proofreader / Reviewer", "Administrator"].includes(role ?? "")) {
    throw new Error("Seule l’équipe éditoriale ou un administrateur peut rendre cette décision.");
  }
  const user = await currentUser(session);
  if (!user) throw new Error("Compte introuvable.");
  if (decision !== "approve" && !comment.trim()) {
    throw new Error("Un commentaire est obligatoire pour demander une correction ou rejeter.");
  }

  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article) throw new Error("Article introuvable.");
  if (article.assignedEditorId && article.assignedEditorId !== user.id) {
    throw new Error("Cet article est assigné à un autre éditeur.");
  }

  const status: ArticleStatus =
    decision === "approve" ? "APPROVED" :
    decision === "changes" ? "CHANGES_REQUESTED" :
    "REJECTED";

  await prisma.article.update({
    where: { id: articleId },
    data: {
      status,
      editorApprovedAt: decision === "approve" ? new Date() : null,
      rejectedAt: decision === "reject" ? new Date() : null,
      rejectionReason: decision === "reject" ? comment : null,
      revisions: {
        create: {
          editorId: user.id,
          title: article.title,
          excerpt: article.excerpt,
          content: article.content as object,
          note: comment || (decision === "approve" ? "Validation éditoriale" : "Décision éditoriale"),
        },
      },
      reviewComments: {
        create: {
          authorId: user.id,
          body: comment || "Article approuvé pour validation finale.",
          kind: decision === "approve" ? "APPROVAL" : decision === "reject" ? "REJECTION" : "CORRECTION",
        },
      },
    },
  });

  await prisma.notification.create({
    data: {
      userId: article.authorId,
      title: decision === "approve" ? "Article approuvé" : decision === "changes" ? "Corrections demandées" : "Article rejeté",
      message: `Votre article « ${article.title} » : ${comment || "Décision éditoriale."}`,
      href: `/fr/admin/articles/${articleId}/modifier`,
    },
  });

  if (decision === "approve") {
    const directors = await prisma.user.findMany({
      where: { roles: { some: { role: { name: "Director of Publication" } } } },
      select: { id: true },
    });
    await prisma.notification.createMany({
      data: directors.map((director) => ({
        userId: director.id,
        title: "Validation finale requise",
        message: `L’article « ${article.title} » attend votre approbation finale.`,
        href: `/fr/admin/editorial-desk/${articleId}`,
      })),
    });
  }
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `EDITOR_${decision.toUpperCase()}`,
      entityType: "Article",
      entityId: articleId,
      details: { status, comment },
    },
  });
  revalidatePath("/fr/admin");
  revalidatePath("/fr/admin/bureau-editorial");
  return { ok: true };
}

export async function directorDecision(articleId: string, decision: "publish" | "schedule" | "reject", scheduledAt?: string, comment?: string) {
  const session = (await auth()) as Session | null;
  const role = roleFor(session);
  if (!["Director of Publication", "Administrator"].includes(role ?? "")) {
    throw new Error("Seul le Directeur de publication ou un administrateur peut effectuer cette action.");
  }
  const user = await currentUser(session);
  if (!user) throw new Error("Compte introuvable.");
  const article = await prisma.article.findUnique({ where: { id: articleId } });
  if (!article) throw new Error("Article introuvable.");
  if (article.status !== "APPROVED") throw new Error("L’article doit d’abord être approuvé par la rédaction.");

  if (decision === "reject") {
    if (!comment?.trim()) throw new Error("Un commentaire est obligatoire pour le rejet final.");
    await prisma.article.update({
      where: { id: articleId },
      data: { status: "REJECTED", rejectedAt: new Date(), rejectionReason: comment },
    });
  } else if (decision === "schedule") {
    if (!scheduledAt) throw new Error("Une date de programmation est obligatoire.");
    const date = new Date(scheduledAt);
    if (Number.isNaN(date.getTime()) || date <= new Date()) throw new Error("La date doit être dans le futur.");
    await prisma.article.update({
      where: { id: articleId },
      data: { status: "SCHEDULED", scheduledAt: date, directorApprovedAt: new Date() },
    });
  } else {
    await prisma.article.update({
      where: { id: articleId },
      data: { status: "PUBLISHED", publishedAt: new Date(), scheduledAt: null, directorApprovedAt: new Date() },
    });
  }

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: `DIRECTOR_${decision.toUpperCase()}`,
      entityType: "Article",
      entityId: articleId,
      details: { decision, scheduledAt, comment },
    },
  });
  await prisma.notification.create({
    data: {
      userId: article.authorId,
      title: decision === "publish" ? "Article publié" : decision === "schedule" ? "Article programmé" : "Publication rejetée",
      message: `L’article « ${article.title} » a reçu une décision finale.`,
      href: `/fr/admin/articles/${articleId}/modifier`,
    },
  });
  revalidatePath("/fr/admin");
  revalidatePath("/fr/admin/bureau-editorial");
  revalidatePath(`/${article.locale}/articles/${article.slug}`);
  revalidatePath(`/${article.locale}`);
  return { ok: true };
}
