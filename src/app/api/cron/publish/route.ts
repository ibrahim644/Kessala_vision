import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authorization = request.headers.get("authorization");
    if (authorization !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }
  }

  const now = new Date();
  const dueArticles = await prisma.article.findMany({
    where: {
      status: "SCHEDULED",
      scheduledAt: { lte: now },
    },
    select: { id: true, title: true, authorId: true },
  });

  for (const article of dueArticles) {
    await prisma.article.update({
      where: { id: article.id },
      data: {
        status: "PUBLISHED",
        publishedAt: now,
        scheduledAt: null,
      },
    });
    await prisma.notification.create({
      data: {
        userId: article.authorId,
        title: "Article publié",
        message: `Votre article « ${article.title} » a été publié conformément à sa programmation.`,
        href: `/fr/admin/articles/${article.id}/modifier`,
      },
    });
  }

  return NextResponse.json({ published: dueArticles.length });
}
