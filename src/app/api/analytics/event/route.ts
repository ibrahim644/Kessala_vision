import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { AnalyticsEventKind } from "@prisma/client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const kind = String(body?.kind ?? "");
  const allowed: AnalyticsEventKind[] = [
    "PAGE_VIEW",
    "ARTICLE_VIEW",
    "VIDEO_VIEW",
    "SEARCH",
    "CONTACT_SUBMIT",
    "NEWSLETTER_SUBSCRIBE",
  ];
  if (!allowed.includes(kind as AnalyticsEventKind)) {
    return NextResponse.json({ error: "Invalid analytics event." }, { status: 400 });
  }

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ipHash = forwarded
    ? createHash("sha256").update(forwarded).digest("hex").slice(0, 32)
    : null;

  await prisma.analyticsEvent.create({
    data: {
      kind: kind as AnalyticsEventKind,
      locale: String(body?.locale ?? "fr").slice(0, 10),
      articleId: typeof body?.articleId === "string" ? body.articleId : null,
      videoId: typeof body?.videoId === "string" ? body.videoId : null,
      path: typeof body?.path === "string" ? body.path.slice(0, 500) : null,
      value: typeof body?.value === "string" ? body.value.slice(0, 500) : null,
      ipHash,
      userAgent: request.headers.get("user-agent")?.slice(0, 500) ?? null,
    },
  });
  return NextResponse.json({ ok: true });
}
