"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";

async function requireAdministrator() {
  const session = await auth();
  const role =
    session?.user &&
    ((session.user as typeof session.user & { role?: string }).role ?? "");
  if (!session?.user || role !== "Administrator") {
    throw new Error("Réservé à l’administrateur.");
  }
  return session;
}

export async function saveGeneralSettings(formData: FormData) {
  await requireAdministrator();
  const parsed = z.object({
    siteName: z.string().trim().min(2).max(100),
    siteDescription: z.string().trim().max(500).optional(),
    contactEmail: z.string().email(),
    publicUrl: z.string().url(),
  }).safeParse({
    siteName: formData.get("siteName"),
    siteDescription: formData.get("siteDescription") || "",
    contactEmail: formData.get("contactEmail"),
    publicUrl: formData.get("publicUrl"),
  });
  if (!parsed.success) throw new Error("Informations générales invalides.");

  await prisma.siteSetting.upsert({
    where: { key: "general" },
    update: { value: parsed.data },
    create: { key: "general", value: parsed.data },
  });
  revalidatePath("/");
  revalidatePath("/fr");
  revalidatePath("/fr/admin/parametres");
  return { ok: true };
}

export async function saveSocialSettings(formData: FormData) {
  await requireAdministrator();
  const value = {
    facebook: String(formData.get("facebook") ?? "").trim(),
    youtube: String(formData.get("youtube") ?? "").trim(),
    instagram: String(formData.get("instagram") ?? "").trim(),
    whatsapp: String(formData.get("whatsapp") ?? "").trim(),
  };
  await prisma.siteSetting.upsert({
    where: { key: "social" },
    update: { value },
    create: { key: "social", value },
  });
  revalidatePath("/fr");
  revalidatePath("/fr/admin/parametres");
  return { ok: true };
}
