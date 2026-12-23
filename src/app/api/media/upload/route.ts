import { NextResponse } from "next/server";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { auth } from "@/server/auth/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "Fichier invalide." }, { status: 400 });
  }

  if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
    return NextResponse.json({ error: "Format image non pris en charge." }, { status: 415 });
  }
  if (file.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "La taille maximale est 10 Mo." }, { status: 413 });
  }

  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  if (!endpoint || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    return NextResponse.json(
      { error: "Stockage Neon non configuré. Exécutez neon deploy." },
      { status: 503 }
    );
  }

  const extension =
    file.type === "image/jpeg" ? "jpg" :
    file.type === "image/png" ? "png" :
    file.type === "image/webp" ? "webp" : "gif";
  const key = `articles/${randomUUID()}.${extension}`;
  const bucket = "kessala-media";

  const s3 = new S3Client({ forcePathStyle: true });
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type,
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const publicUrl = `${endpoint.replace(/\/$/, "")}/${bucket}/${key}`;
  const email = session.user.email;
  const uploader = email
    ? await prisma.user.findUnique({ where: { email } }).catch(() => null)
    : null;
  try {
    await prisma.mediaAsset.create({
      data: {
        storageKey: key,
        publicUrl,
        fileName: file instanceof File ? file.name : key.split("/").pop() || "image",
        mimeType: file.type,
        sizeBytes: file.size,
        uploadedById: uploader?.id,
        folder: "articles",
      },
    });
  } catch (error) {
    console.error("Could not register uploaded media in the database", error);
    return NextResponse.json(
      { error: "Le fichier a été envoyé, mais la base de données est temporairement inaccessible." },
      { status: 503 }
    );
  }
  return NextResponse.json({ url: publicUrl, key });
}
