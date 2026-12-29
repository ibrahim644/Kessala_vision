"use client";

import { MessageCircle } from "lucide-react";
import { usePathname } from "next/navigation";

export default function FloatingWhatsApp() {
  const pathname = usePathname();

  if (pathname?.includes("/admin")) return null;

  return (
    <a
      href="https://wa.me/22796413131"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter KESSALA VISION sur WhatsApp"
      title="Contacter sur WhatsApp"
      className="fixed bottom-5 right-5 z-[90] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:-translate-y-1 hover:shadow-xl sm:bottom-6 sm:right-6"
    >
      <MessageCircle size={29} strokeWidth={2.2} />
    </a>
  );
}
