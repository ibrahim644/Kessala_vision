import { confirmNewsletter } from "@/server/actions/communication";
import Link from "next/link";
import Image from "next/image";

export default async function NewsletterConfirmation({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const email = typeof query.email === "string" ? query.email : "";
  const token = typeof query.token === "string" ? query.token : "";
  const result = email && token ? await confirmNewsletter(email, token) : { ok: false };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 text-white">
      <div className="max-w-md text-center">
        <Image src="/kessala-logo.png" alt="KESSALA VISION" width={96} height={96} className="mx-auto h-24 w-24 rounded-full bg-white object-contain" />
        <h1 className="mt-4 text-3xl font-black">{result.ok ? "Inscription confirmée" : "Lien invalide"}</h1>
        <p className="mt-4 text-sm leading-7 text-slate-300">
          {result.ok ? "Vous recevrez désormais les actualités sélectionnées par notre rédaction." : "Ce lien est expiré ou a déjà été utilisé."}
        </p>
        <Link href={`/${locale}`} className="mt-6 inline-block rounded-md bg-secondary px-5 py-3 text-sm font-black">Retour à l’accueil</Link>
      </div>
    </main>
  );
}
