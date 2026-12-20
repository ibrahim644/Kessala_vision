"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";
import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";

async function authorized() {
  const session = await auth();
  const role =
    session?.user &&
    ((session.user as typeof session.user & { role?: string }).role ?? "");
  if (!session?.user) throw new Error("Non autorisé.");
  if (!role || !["Administrator", "Director of Publication", "Editor-in-Chief", "Journalist / Correspondent", "Proofreader / Reviewer", "Audiovisual Manager"].includes(role)) {
    throw new Error("Rôle non autorisé.");
  }
  return session;
}

export async function updateMediaAsset(mediaId: string, caption: string, altText: string, categoryId?: string) {
  await authorized();
  await prisma.mediaAsset.update({
    where: { id: mediaId },
    data: {
      caption: caption.trim() || null,
      altText: altText.trim() || null,
      categoryId: categoryId || null,
    },
  });
  revalidatePath("/fr/admin/medias");
  return { ok: true };
}

export async function deleteMediaAsset(mediaId: string) {
  await authorized();
  const media = await prisma.mediaAsset.findUnique({
    where: { id: mediaId },
    include: { usages: true },
  });
  if (!media) throw new Error("Média introuvable.");

  const usedAsCover = await prisma.article.count({
    where: { coverImageUrl: media.publicUrl },
  });
  const articles = await prisma.article.findMany({
    select: { content: true },
  });
  const isEmbeddedInline = articles.some((article) =>
    JSON.stringify(article.content).includes(media.publicUrl)
  );
  const usedByCollection = await prisma.editorialCollection.count({
    where: { coverImageUrl: media.publicUrl },
  });
  if (media.usages.length > 0 || usedAsCover > 0 || isEmbeddedInline || usedByCollection > 0) {
    throw new Error("Ce média est utilisé et ne peut pas être supprimé.");
  }

  const s3 = new S3Client({ forcePathStyle: true });
  await s3.send(new DeleteObjectCommand({ Bucket: "kessala-media", Key: media.storageKey }));
  await prisma.mediaAsset.delete({ where: { id: mediaId } });
  revalidatePath("/fr/admin/medias");
  return { ok: true };
}

const videoSchema = z.object({
  url: z.string().url(),
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1000).optional(),
  categoryId: z.string().optional(),
  isFeatured: z.boolean(),
});

function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.slice(1).split("/")[0] || null;
    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/shorts/") || parsed.pathname.startsWith("/embed/")) {
        return parsed.pathname.split("/")[2] || null;
      }
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

export async function saveVideo(formData: FormData) {
  await authorized();
  const url = String(formData.get("url") ?? "");
  const youtubeId = extractYouTubeId(url);
  if (!youtubeId) throw new Error("Lien YouTube invalide.");

  const parsed = videoSchema.safeParse({
    url,
    title: String(formData.get("title") ?? ""),
    description: String(formData.get("description") ?? ""),
    categoryId: String(formData.get("categoryId") ?? "") || undefined,
    isFeatured: formData.get("isFeatured") === "true",
  });
  if (!parsed.success) throw new Error("Veuillez vérifier les informations de la vidéo.");

  const video = await prisma.video.upsert({
    where: { youtubeId },
    update: {
      title: parsed.data.title,
      description: parsed.data.description || null,
      categoryId: parsed.data.categoryId || null,
      isFeatured: parsed.data.isFeatured,
    },
    create: {
      youtubeId,
      url: parsed.data.url,
      title: parsed.data.title,
      description: parsed.data.description || null,
      thumbnail: `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
      categoryId: parsed.data.categoryId || null,
      isFeatured: parsed.data.isFeatured,
      publishedAt: new Date(),
    },
  });
  revalidatePath("/fr/admin/medias");
  revalidatePath("/fr/videos");
  return { ok: true, video };
}

export async function deleteVideo(videoId: string) {
  await authorized();
  await prisma.video.delete({ where: { id: videoId } });
  revalidatePath("/fr/admin/medias");
  revalidatePath("/fr/videos");
  return { ok: true };
}

const collectionSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().max(1000).optional(),
  type: z.enum(["REPORTAGE", "INTERVIEW", "DOCUMENTARY", "GRAND_ENTRETIEN"]),
  isFeatured: z.boolean(),
  coverImageUrl: z.string().url().or(z.literal("")).optional(),
});

export async function saveCollection(formData: FormData) {
  await authorized();
  const title = String(formData.get("title") ?? "");
  const parsed = collectionSchema.safeParse({
    title,
    description: String(formData.get("description") ?? ""),
    type: String(formData.get("type") ?? "REPORTAGE"),
    isFeatured: formData.get("isFeatured") === "true",
    coverImageUrl: String(formData.get("coverImageUrl") ?? ""),
  });
  if (!parsed.success) throw new Error("Veuillez vérifier les informations de la collection.");

  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const collection = await prisma.editorialCollection.create({
    data: {
      slug: `${slug}-${Date.now().toString(36)}`,
      title: parsed.data.title,
      description: parsed.data.description || null,
      type: parsed.data.type,
      isFeatured: parsed.data.isFeatured,
      coverImageUrl: parsed.data.coverImageUrl || null,
      publishedAt: new Date(),
    },
  });
  if (parsed.data.coverImageUrl) {
    const cover = await prisma.mediaAsset.findFirst({
      where: { publicUrl: parsed.data.coverImageUrl },
      select: { id: true },
    });
    if (cover) {
      await prisma.mediaUsage.create({
        data: { mediaId: cover.id, collectionId: collection.id, context: "cover" },
      });
    }
  }
  revalidatePath("/fr/admin/medias");
  revalidatePath("/fr/reportages");
  return { ok: true, collection };
}

export async function syncArticleMediaUsages(
  articleId: string,
  content: unknown,
  coverImageUrl: string | null
) {
  await prisma.mediaUsage.deleteMany({
    where: { articleId, context: { in: ["cover", "inline"] } },
  });

  if (coverImageUrl) {
    const cover = await prisma.mediaAsset.findFirst({
      where: { publicUrl: coverImageUrl },
      select: { id: true },
    });
    if (cover) {
      await prisma.mediaUsage.create({
        data: { mediaId: cover.id, articleId, context: "cover" },
      });
    }
  }

  const urls = new Set<string>();
  function visit(node: unknown) {
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    if (record.type === "image" && record.attrs && typeof record.attrs === "object") {
      const src = (record.attrs as Record<string, unknown>).src;
      if (typeof src === "string") urls.add(src);
    }
    if (Array.isArray(record.content)) {
      record.content.forEach(visit);
    }
  }
  visit(content);

  for (const url of urls) {
    const media = await prisma.mediaAsset.findFirst({
      where: { publicUrl: url },
      select: { id: true },
    });
    if (media) {
      await prisma.mediaUsage.create({
        data: { mediaId: media.id, articleId, context: "inline" },
      });
    }
  }
}

export async function addCollectionItem(collectionId: string, articleId?: string, videoId?: string) {
  await authorized();
  if (!articleId && !videoId) throw new Error("Sélectionnez un article ou une vidéo.");
  if (articleId && videoId) throw new Error("Ajoutez seulement un article ou une vidéo à la fois.");

  const count = await prisma.editorialCollectionItem.count({ where: { collectionId } });
  const existing = await prisma.editorialCollectionItem.findFirst({
    where: articleId
      ? { collectionId, articleId }
      : { collectionId, videoId },
  });
  if (!existing) {
    await prisma.editorialCollectionItem.create({
      data: {
      collectionId,
      articleId: articleId ?? null,
      videoId: videoId ?? null,
      position: count,
      },
    });
  }
  revalidatePath("/fr/reportages");
  revalidatePath("/fr/admin/medias");
  return { ok: true };
}

export async function removeCollectionItem(itemId: string) {
  await authorized();
  await prisma.editorialCollectionItem.delete({ where: { id: itemId } });
  revalidatePath("/fr/reportages");
  revalidatePath("/fr/admin/medias");
  return { ok: true };
}
