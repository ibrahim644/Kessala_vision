"use client";

import { Facebook, Instagram, Link as LinkIcon, Send } from "lucide-react";

export default function ShareButtons({ title }: { title: string }) {
  function shareUrl() {
    if (typeof window === "undefined") return "";
    return encodeURIComponent(window.location.href);
  }

  return (
    <div className="mt-6 flex items-center gap-2">
      <span className="mr-1 text-xs font-bold text-slate-500">Partager</span>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl()}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Partager sur Facebook"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white"
      >
        <Facebook size={16} />
      </a>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(title)}%20${shareUrl()}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Partager sur WhatsApp"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white"
      >
        <Send size={16} />
      </a>
      <a
        href="https://www.instagram.com/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Ouvrir Instagram"
        title="Ouvrir Instagram"
        onClick={() => navigator.clipboard?.writeText(`${title}\n${window.location.href}`)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 text-white"
      >
        <Instagram size={16} />
      </a>
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(window.location.href)}
        aria-label="Copier le lien"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-slate-700"
      >
        <LinkIcon size={16} />
      </button>
    </div>
  );
}
