import Link from "next/link";
import Image from "next/image";
import {
  Facebook,
  Youtube,
  Mail,
  MapPin,
  Instagram,
  MessageCircle,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function SiteFooter({
  locale,
}: {
  locale: string;
}) {
  const socialSetting = await prisma.siteSetting.findUnique({ where: { key: "social" } }).catch(() => null);
  const social =
    socialSetting?.value && typeof socialSetting.value === "object"
      ? (socialSetting.value as Record<string, unknown>)
      : {};
  const facebookUrl = String(social.facebook ?? process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL ?? "https://www.facebook.com/kessalavision");
  const youtubeUrl = String(social.youtube ?? process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE_URL ?? "https://www.youtube.com/results?search_query=kessala+vision+channel");
  const instagramUrl = String(social.instagram ?? process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM_URL ?? "https://www.instagram.com/kessalavision/");
  const whatsappUrl = String(social.whatsapp ?? process.env.NEXT_PUBLIC_SOCIAL_WHATSAPP_URL ?? "https://wa.me/22796413131");
  return (
    <footer className="bg-primary text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 md:grid-cols-3">
        <div>
          <Image
            src="/kessala-logo.png"
            alt="KESSALA VISION"
            width={150}
            height={150}
            className="h-[84px] w-[84px] rounded-full bg-white object-contain sm:h-[96px] sm:w-[96px]"
          />

          <p className="mt-5 max-w-sm text-sm leading-7 text-blue-100">
            Votre média d&apos;information numérique depuis
            Maïné-Soroa, au Niger.
            Informer – Éduquer – Transformer.
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-bold">Navigation</h3>

          <div className="flex flex-col gap-3 text-sm text-blue-100">
            <Link href={`/${locale}/actualites`}>Actualités</Link>
            <Link href={`/${locale}/videos`}>Vidéos</Link>
            <Link href={`/${locale}/reportages`}>Reportages</Link>
            <Link href={`/${locale}/a-propos`}>À propos</Link>
            <Link href={`/${locale}/contact`}>Contact</Link>
            <Link href={`/${locale}/partenariats`}>Partenariats</Link>
          </div>
        </div>

        <div>
          <h3 className="mb-4 font-bold">Nous contacter</h3>

          <div className="flex flex-col gap-4 text-sm text-blue-100">
            <p className="flex items-center gap-2">
              <MapPin size={17} />
              Maïné-Soroa, Niger
            </p>

            <p className="flex items-center gap-2">
              <Mail size={17} />
              contact@kessalavision.com
            </p>
          </div>

          <div className="mt-6 flex gap-4">
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
            >
              <Facebook size={21} />
            </a>

            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
            >
              <Youtube size={21} />
            </a>
            {instagramUrl && (
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={21} /></a>
            )}
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={21} /></a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-5 py-5 text-xs text-blue-200 sm:flex-row">
          <p>
            © {new Date().getFullYear()} KESSALA VISION. Tous droits réservés.
          </p>

          <div className="flex gap-5">
            <Link href={`/${locale}/confidentialite`}>
              Confidentialité
            </Link>
            <Link href={`/${locale}/mentions-legales`}>
              Mentions légales
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}