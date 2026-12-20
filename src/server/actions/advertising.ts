"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  const role =
    session?.user &&
    ((session.user as typeof session.user & { role?: string }).role ?? "");
  if (!session?.user) throw new Error("Non autorisé.");
  if (!["Administrator", "Director of Publication"].includes(role ?? "")) {
    throw new Error("Accès réservé aux administrateurs et à la direction.");
  }
  return session;
}

const adSchema = z.object({
  title: z.string().trim().min(3).max(160),
  imageUrl: z.string().url().or(z.literal("")).optional(),
  targetUrl: z.string().url(),
  placement: z.string().trim().min(2).max(80),
  position: z.coerce.number().int().min(0).max(999),
  locale: z.string().optional(),
  categories: z.array(z.string()).optional(),
  isActive: z.boolean(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
});

export async function saveAdvertisement(formData: FormData) {
  await requireAdmin();
  const adId = String(formData.get("adId") ?? "");
  const parsed = adSchema.safeParse({
    title: String(formData.get("title") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    targetUrl: String(formData.get("targetUrl") ?? ""),
    placement: String(formData.get("placement") ?? ""),
    position: String(formData.get("position") ?? "0"),
    locale: String(formData.get("locale") ?? "") || undefined,
    categories: String(formData.get("categories") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    isActive: formData.get("isActive") === "true",
    startsAt: String(formData.get("startsAt") ?? "") || undefined,
    endsAt: String(formData.get("endsAt") ?? "") || undefined,
  });
  if (!parsed.success) throw new Error("Informations publicitaires invalides.");

  const data = {
    title: parsed.data.title,
    imageUrl: parsed.data.imageUrl || null,
    targetUrl: parsed.data.targetUrl,
    placement: parsed.data.placement,
    position: parsed.data.position,
    locale: parsed.data.locale || null,
    categories: parsed.data.categories ?? [],
    isActive: parsed.data.isActive,
    startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
    endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
  };
  if (adId) {
    await prisma.advertisement.update({ where: { id: adId }, data });
  } else {
    await prisma.advertisement.create({ data });
  }
  revalidatePath("/fr/admin/advertisements");
  revalidatePath("/fr");
  return { ok: true };
}

export async function recordAdvertisementImpression(advertisementId: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  await prisma.advertisementStat.upsert({
    where: { advertisementId_date: { advertisementId, date: today } },
    update: { impressions: { increment: 1 } },
    create: { advertisementId, date: today, impressions: 1 },
  });
  return { ok: true };
}

export async function recordAdvertisementClick(advertisementId: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  await prisma.advertisementStat.upsert({
    where: { advertisementId_date: { advertisementId, date: today } },
    update: { clicks: { increment: 1 } },
    create: { advertisementId, date: today, clicks: 1 },
  });
  return { ok: true };
}
