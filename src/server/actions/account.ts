"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/server/auth/password";

async function currentUser() {
  const session = await auth();
  if (!session?.user?.email) throw new Error("Non autorisé.");
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user) throw new Error("Compte introuvable.");
  return user;
}

export async function updateProfile(formData: FormData) {
  const user = await currentUser();
  const parsed = z.object({
    name: z.string().trim().min(2).max(100),
    phone: z.string().trim().max(30).optional(),
    title: z.string().trim().max(100).optional(),
    bio: z.string().trim().max(1000).optional(),
    image: z.string().trim().max(1000).optional(),
  }).safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || "",
    title: formData.get("title") || "",
    bio: formData.get("bio") || "",
    image: formData.get("image") || "",
  });
  if (!parsed.success) throw new Error("Informations du profil invalides.");
  await prisma.user.update({
    where: { id: user.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      title: parsed.data.title || null,
      bio: parsed.data.bio || null,
      image: parsed.data.image || null,
    },
  });
  revalidatePath("/fr/admin");
  revalidatePath("/fr/admin/profil");
  return { ok: true };
}

export async function changePassword(formData: FormData) {
  const user = await currentUser();
  if (!user.passwordHash) throw new Error("Ce compte utilise une autre méthode de connexion.");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    throw new Error("Mot de passe actuel incorrect.");
  }
  if (newPassword.length < 8) throw new Error("Le nouveau mot de passe doit contenir au moins 8 caractères.");
  if (newPassword !== confirmPassword) throw new Error("La confirmation ne correspond pas.");
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hashPassword(newPassword) },
  });
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "PASSWORD_CHANGED",
      entityType: "User",
      entityId: user.id,
    },
  });
  return { ok: true };
}

export async function markNotificationsRead() {
  const user = await currentUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  });
  revalidatePath("/fr/admin");
  return { ok: true };
}
