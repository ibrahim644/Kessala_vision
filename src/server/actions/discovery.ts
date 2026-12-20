"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  const role =
    session?.user &&
    ((session.user as typeof session.user & { role?: string }).role ?? "");
  if (!session?.user) throw new Error("Non autorisé.");
  if (!["Administrator", "Director of Publication", "Editor-in-Chief"].includes(role ?? "")) {
    throw new Error("Accès réservé à l’équipe éditoriale.");
  }
  return session;
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const categorySchema = z.object({
  categoryId: z.string().optional(),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().url().or(z.literal("")).optional(),
  position: z.coerce.number().int().min(0).max(999),
  isPublished: z.boolean(),
});

export async function saveCategory(formData: FormData) {
  await requireAdmin();
  const parsed = categorySchema.safeParse({
    categoryId: String(formData.get("categoryId") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    position: String(formData.get("position") ?? "0"),
    isPublished: formData.get("isPublished") === "true",
  });
  if (!parsed.success) throw new Error("Informations de rubrique invalides.");

  const data = {
    name: parsed.data.name,
    description: parsed.data.description || null,
    imageUrl: parsed.data.imageUrl || null,
    position: parsed.data.position,
    isPublished: parsed.data.isPublished,
  };

  if (parsed.data.categoryId) {
    await prisma.category.update({
      where: { id: parsed.data.categoryId },
      data,
    });
  } else {
    await prisma.category.create({
      data: { ...data, slug: slugify(parsed.data.name) },
    });
  }
  revalidatePath("/fr/admin/categories");
  revalidatePath("/fr");
  return { ok: true };
}

export async function saveCategoryTranslation(formData: FormData) {
  await requireAdmin();
  const categoryId = String(formData.get("categoryId") ?? "");
  const locale = String(formData.get("locale") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  if (!categoryId || !["fr", "ha", "en", "kan", "ff"].includes(locale) || name.length < 2) {
    throw new Error("Traduction de rubrique invalide.");
  }
  await prisma.categoryTranslation.upsert({
    where: { categoryId_locale: { categoryId, locale } },
    update: { name, description: description || null },
    create: { categoryId, locale, name, description: description || null },
  });
  revalidatePath("/fr/admin/categories");
  revalidatePath(`/${locale}`);
  return { ok: true };
}

export async function saveTag(formData: FormData) {
  await requireAdmin();
  const tagId = String(formData.get("tagId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) throw new Error("Nom de tag invalide.");
  if (tagId) {
    await prisma.tag.update({
      where: { id: tagId },
      data: { name, slug: slugify(name) },
    });
  } else {
    await prisma.tag.upsert({
      where: { name },
      update: { slug: slugify(name) },
      create: { name, slug: slugify(name) },
    });
  }
  revalidatePath("/fr/admin/tags");
  return { ok: true };
}

export async function saveTagTranslation(formData: FormData) {
  await requireAdmin();
  const tagId = String(formData.get("tagId") ?? "");
  const locale = String(formData.get("locale") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!tagId || !["fr", "ha", "en", "kan", "ff"].includes(locale) || name.length < 2) {
    throw new Error("Traduction de tag invalide.");
  }
  await prisma.tagTranslation.upsert({
    where: { tagId_locale: { tagId, locale } },
    update: { name },
    create: { tagId, locale, name },
  });
  revalidatePath("/fr/admin/tags");
  return { ok: true };
}

export async function setHomepageSettings(formData: FormData) {
  await requireAdmin();
  const breakingNews = String(formData.get("breakingNews") ?? "").trim();
  const sectionOrder = String(formData.get("sectionOrder") ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  await prisma.siteSetting.upsert({
    where: { key: "homepage-editorial" },
    update: {
      value: { breakingNews, sectionOrder },
    },
    create: {
      key: "homepage-editorial",
      value: { breakingNews, sectionOrder },
    },
  });
  revalidatePath("/fr");
  revalidatePath("/ha");
  revalidatePath("/en");
  revalidatePath("/kan");
  revalidatePath("/ff");
  return { ok: true };
}
