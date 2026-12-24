"use server";

import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import type { Session } from "next-auth";
import { consumeRateLimit } from "@/lib/rate-limit";

function roleOf(session: Session | null) {
  return session?.user
    ? (session.user as typeof session.user & { role?: string }).role ?? ""
    : "";
}

async function requireCommunicationRole() {
  const session = (await auth()) as Session | null;
  if (!session?.user) throw new Error("Non autorisé.");
  if (!["Administrator", "Director of Publication", "Editor-in-Chief", "Audiovisual Manager"].includes(roleOf(session))) {
    throw new Error("Accès réservé à l’équipe autorisée.");
  }
  return session;
}

export async function subscribeNewsletter(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const locale = String(formData.get("locale") ?? "fr");
  if (!z.string().email().safeParse(email).success) {
    throw new Error("Adresse email invalide.");
  }
  const limit = consumeRateLimit(`newsletter:${email}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) throw new Error("Trop de tentatives. Réessayez plus tard.");
  const token = randomBytes(32).toString("hex");
  const subscriber = await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: {
      locale,
      unsubscribedAt: null,
      confirmationTokenHash: createHash("sha256").update(token).digest("hex"),
      unsubscribeTokenHash: createHash("sha256").update(token).digest("hex"),
    },
    create: {
      email,
      locale,
      confirmationTokenHash: createHash("sha256").update(token).digest("hex"),
      unsubscribeTokenHash: createHash("sha256").update(token).digest("hex"),
    },
  });
  const appUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "https://www.kessalavision.com";
  const confirmationUrl = `${appUrl}/${locale}/newsletter/confirmation?token=${token}&email=${encodeURIComponent(email)}`;
  await sendEmail({
    to: subscriber.email,
    subject: "Confirmez votre inscription à KESSALA VISION",
    text: `Confirmez votre inscription: ${confirmationUrl}`,
  });
  // Subscription state is stored in Prisma; email delivery is provider-optional.
}

export async function confirmNewsletter(email: string, token: string) {
  const hash = createHash("sha256").update(token).digest("hex");
  const subscriber = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (!subscriber || subscriber.confirmationTokenHash !== hash) {
    return { ok: false };
  }
  await prisma.newsletterSubscriber.update({
    where: { id: subscriber.id },
    data: { confirmedAt: new Date(), confirmationTokenHash: null },
  });
  return { ok: true };
}

export async function unsubscribeNewsletter(email: string, token: string) {
  const subscriber = await prisma.newsletterSubscriber.findUnique({ where: { email } });
  if (!subscriber || subscriber.unsubscribeTokenHash !== token) return { ok: false };
  await prisma.newsletterSubscriber.update({
    where: { id: subscriber.id },
    data: { unsubscribedAt: new Date(), confirmationTokenHash: null },
  });
  return { ok: true };
}

export async function createNewsletterCampaign(formData: FormData) {
  await requireCommunicationRole();
  const subject = String(formData.get("subject") ?? "").trim();
  const content = String(formData.get("content") ?? "").trim();
  const scheduledAt = String(formData.get("scheduledAt") ?? "");
  if (subject.length < 3 || content.length < 10) throw new Error("Sujet ou contenu invalide.");
  await prisma.newsletterCampaign.create({
    data: {
      subject,
      content,
      status: scheduledAt ? "SCHEDULED" : "DRAFT",
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    },
  });
  revalidatePath("/fr/admin/newsletter");
  return { ok: true };
}

export async function sendNewsletterCampaign(campaignId: string) {
  await requireCommunicationRole();
  const campaign = await prisma.newsletterCampaign.findUnique({ where: { id: campaignId } });
  if (!campaign) throw new Error("Campagne introuvable.");
  const subscribers = await prisma.newsletterSubscriber.findMany({
    where: { confirmedAt: { not: null }, unsubscribedAt: null },
  });
  await prisma.newsletterCampaign.update({
    where: { id: campaignId },
    data: { status: "SENDING", recipientCount: subscribers.length },
  });
  let sent = 0;
  for (const subscriber of subscribers) {
    const appUrl =
      process.env.NEXT_PUBLIC_SITE_URL ??
      process.env.AUTH_URL ??
      "https://www.kessalavision.com";
    const token = subscriber.unsubscribeTokenHash ?? "";
    await sendEmail({
      to: subscriber.email,
      subject: campaign.subject,
      text: `${campaign.content}\n\nSe désabonner: ${appUrl}/${subscriber.locale}/newsletter/unsubscribe?email=${encodeURIComponent(subscriber.email)}&token=${token}`,
    });
    sent++;
  }
  await prisma.newsletterCampaign.update({
    where: { id: campaignId },
    data: { status: "SENT", sentAt: new Date(), recipientCount: sent },
  });
  revalidatePath("/fr/admin/newsletter");
  return { ok: true, sent };
}

export async function submitContact(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const subject = String(formData.get("subject") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const locale = String(formData.get("locale") ?? "fr");
  const kind = String(formData.get("kind") ?? "CONTACT");
  if (name.length < 2 || !z.string().email().safeParse(email).success || subject.length < 3 || message.length < 10) {
    throw new Error("Veuillez compléter correctement le formulaire.");
  }
  const limit = consumeRateLimit(`contact:${email}`, 5, 15 * 60 * 1000);
  if (!limit.allowed) throw new Error("Trop de demandes. Réessayez plus tard.");
  await prisma.contactMessage.create({
    data: {
      name,
      email,
      subject,
      message,
      locale,
      kind: kind as "CONTACT" | "PARTNERSHIP" | "ADVERTISING" | "INFORMATION" | "CORRECTION",
      status: "NEW",
    },
  });
}

export async function respondToContact(contactId: string, response: string) {
  await requireCommunicationRole();
  if (response.trim().length < 5) throw new Error("Réponse trop courte.");
  const contact = await prisma.contactMessage.findUnique({ where: { id: contactId } });
  if (!contact) throw new Error("Demande introuvable.");
  const session = await auth();
  await prisma.contactMessage.update({
    where: { id: contactId },
    data: {
      adminResponse: response.trim(),
      respondedAt: new Date(),
      respondedById: session?.user?.id ?? null,
      status: "RESPONDED",
      isRead: true,
    },
  });
  await sendEmail({
    to: contact.email,
    subject: `Réponse: ${contact.subject}`,
    text: response.trim(),
  });
  revalidatePath("/fr/admin/contact");
  return { ok: true };
}
