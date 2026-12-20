"use client";

import { useTransition } from "react";
import { Languages, ChevronDown } from "lucide-react";
import { useLocale } from "next-intl";
import { usePathname } from "@/i18n/navigation";

const languages = [
  { code: "fr", label: "Français" },
  { code: "ha", label: "Hausa" },
  { code: "en", label: "English" },
  { code: "kan", label: "Kanuri" },
  { code: "ff", label: "Fulfulde" },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function handleChange(newLocale: string) {
    startTransition(() => {
      const cleanPath = pathname === "/" ? "" : pathname;
      window.location.assign(`/${newLocale}${cleanPath}${window.location.search}${window.location.hash}`);
    });
  }

  return (
    <div className="relative flex items-center gap-2">
      <Languages size={17} className="text-muted" />

      <select
        value={locale}
        disabled={isPending}
        onChange={(event) => handleChange(event.target.value)}
        aria-label="Select language"
        className="cursor-pointer appearance-none bg-transparent pr-5 text-sm font-semibold text-ink outline-none disabled:opacity-50"
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={14}
        className="pointer-events-none absolute right-0 text-muted"
      />
    </div>
  );
}