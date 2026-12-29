"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  Search,
  Menu,
  MapPin,
  CalendarDays,
  X,
  Facebook,
  Instagram,
  MessageCircle,
  Youtube,
} from "lucide-react";
import GoogleTranslator from "./google-translator";
import ThemeToggle from "@/components/ui/theme-toggle";

const navigation = [
  { label: "Accueil", href: "" },
  { label: "Actualités", href: "/actualites" },
  { label: "Niger", href: "/niger" },
  { label: "Diffa", href: "/diffa" },
  { label: "Afrique", href: "/afrique" },
  { label: "International", href: "/international" },
  { label: "Politique", href: "/politique" },
  { label: "Société", href: "/societe" },
  { label: "Économie", href: "/economie" },
  { label: "Éducation", href: "/education" },
  { label: "Santé", href: "/sante" },
  { label: "Environnement", href: "/environnement" },
  { label: "Culture", href: "/culture" },
  { label: "Reportages", href: "/reportages" },
  { label: "Vidéos", href: "/videos" },
];

export default function SiteHeader({
  locale,
  breakingNews,
}: {
  locale: string;
  breakingNews?: string | string[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const today = new Intl.DateTimeFormat(
    locale === "ha" ? "ha" : locale === "en" ? "en-GB" : "fr-FR",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  ).format(new Date());

  return (
    <header className="w-full bg-white">
      {/* Top information bar */}
      <div className="bg-primary text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
          <div className="flex items-center gap-2">
            <MapPin size={14} />
            <span>Maïné-Soroa, Niger</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 sm:flex">
              <CalendarDays size={14} />
              <span className="capitalize">{today}</span>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="https://www.facebook.com/kessalavision"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="transition hover:text-blue-200"
              >
                <Facebook size={16} />
              </a>
              <a
                href="https://www.instagram.com/kessalavision/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="transition hover:text-pink-200"
              >
                <Instagram size={16} />
              </a>
              <a
                href="https://www.youtube.com/results?search_query=kessala+vision+channel"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="transition hover:text-red-200"
              >
                <Youtube size={16} />
              </a>
              <a
                href="https://wa.me/22796413131"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="transition hover:text-green-200"
              >
                <MessageCircle size={16} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Brand section */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-6">
        <Link href={`/${locale}`} className="flex min-w-0 items-center gap-3" aria-label="Accueil KESSALA VISION">
          <Image
            src="/kessala-logo.png"
            alt="KESSALA VISION"
            width={236}
            height={236}
            priority
            className="h-[56px] w-[56px] rounded-full object-contain sm:h-[64px] sm:w-[64px]"
          />
          <div className="hidden sm:block">
            <p className="text-[10px] font-bold tracking-[0.2em] text-muted">UNE FAÇON DE VOIR CLAIR</p>
            <p className="mt-1 text-[9px] font-bold tracking-wider text-ink">INFORMER – ÉDUQUER – TRANSFORMER</p>
          </div>
        </Link>

        <div className="hidden items-center gap-5 md:flex">
          <GoogleTranslator />
          <ThemeToggle />

          <Link
            href={`/${locale}/recherche`}
            aria-label="Search"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-paper transition hover:bg-primary hover:text-white"
          >
            <Search size={19} />
          </Link>
        </div>

        <div className="flex items-center gap-3 md:hidden">
          <GoogleTranslator />
          <ThemeToggle />

          <button
            type="button"
            aria-label="Open navigation"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            className="rounded-md bg-paper p-2 text-primary"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setMenuOpen(true);
            }}
          >
            <Menu size={23} />
          </button>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="hidden border-y border-gray-200 bg-white md:block">
        <div className="mx-auto max-w-7xl overflow-x-auto px-4">
          <div className="flex min-w-max items-center gap-6 py-3">
            {navigation.map((item, index) => (
              <Link
                key={item.label}
                href={`/${locale}${item.href}`}
                className={`whitespace-nowrap text-sm font-semibold transition hover:text-secondary ${
                  index === 0
                    ? "text-primary"
                    : "text-gray-700"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {menuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-slate-950/50"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          />
          <div id="mobile-navigation" className="absolute inset-y-0 right-0 flex h-dvh w-[88%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <Image src="/kessala-logo.png" alt="KESSALA VISION" width={56} height={56} className="h-14 w-14 rounded-full object-contain" />
              <button type="button" aria-label="Close navigation" onClick={() => setMenuOpen(false)} className="rounded-md p-2 text-ink">
                <X size={22} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {navigation.map((item) => (
                <Link
                  key={item.label}
                  href={`/${locale}${item.href}`}
                  onClick={() => setMenuOpen(false)}
                  className="block border-b border-slate-100 py-3.5 text-sm font-bold text-ink"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="flex items-center gap-5 border-t px-5 py-5">
              <a href="https://www.facebook.com/kessalavision" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={20} /></a>
              <a href="https://www.instagram.com/kessalavision/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={20} /></a>
              <a href="https://www.youtube.com/results?search_query=kessala+vision+channel" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><Youtube size={20} /></a>
              <a href="https://wa.me/22796413131" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={20} /></a>
            </div>
          </div>
        </div>
      )}

      {/* Breaking news strip */}
      <div className="bg-secondary text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
          <span className="shrink-0 rounded-sm bg-white px-2 py-1 text-[10px] font-black uppercase tracking-wider text-secondary">
            À la une
          </span>
          {Array.isArray(breakingNews) && breakingNews.length > 1 ? (
            <div className="spotlight-window min-w-0 flex-1 overflow-hidden" aria-label="Actualités à la une">
              <div
                className="spotlight-track"
                style={{ animationDuration: `${Math.max(18, breakingNews.length * 3)}s` }}
              >
                {[...breakingNews, ...breakingNews].map((headline, index) => (
                  <p
                    key={`${headline}-${index}`}
                    className="spotlight-item flex h-6 shrink-0 items-center whitespace-nowrap px-8 text-xs font-medium"
                  >
                    {headline}
                  </p>
                ))}
              </div>
            </div>
          ) : (
            <p className="truncate text-xs font-medium">
              {Array.isArray(breakingNews)
                ? breakingNews[0]
                : breakingNews ?? "KESSALA VISION — Informer, éduquer et transformer."}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}