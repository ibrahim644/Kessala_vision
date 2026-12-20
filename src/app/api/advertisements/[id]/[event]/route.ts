import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; event: string }> }
) {
  const { id, event } = await params;
  if (!["impression", "click"].includes(event)) {
    return NextResponse.json({ error: "Événement invalide." }, { status: 400 });
  }
  const advertisement = await prisma.advertisement.findUnique({ where: { id } });
  if (!advertisement) return NextResponse.json({ error: "Publicité introuvable." }, { status: 404 });

  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  await prisma.advertisementStat.upsert({
    where: { advertisementId_date: { advertisementId: id, date } },
    update: event === "click" ? { clicks: { increment: 1 } } : { impressions: { increment: 1 } },
    create:
      event === "click"
        ? { advertisementId: id, date, clicks: 1 }
        : { advertisementId: id, date, impressions: 1 },
  });
  return NextResponse.json({ ok: true });
}
