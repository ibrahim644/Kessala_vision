"use client";

import { useEffect, useState } from "react";
import { Languages } from "lucide-react";

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
  }
}

const languages = [
  { code: "fr", label: "Français" },
  { code: "ha", label: "Hausa" },
  { code: "en", label: "English" },
  { code: "ar", label: "العربية" },
  { code: "kr", label: "Kanuri" },
  { code: "ff", label: "Fulfulde" },
];

export default function GoogleTranslator() {
  const [language, setLanguage] = useState("fr");

  useEffect(() => {
    const googleCookie = document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith("googtrans="));
    const translatedLanguage = googleCookie?.split("/").pop();
    if (
      translatedLanguage &&
      languages.some((item) => item.code === translatedLanguage)
    ) {
      setLanguage(translatedLanguage);
    }

    if (window.googleTranslateElementInit) return;

    window.googleTranslateElementInit = () => {
      const google = (
        window as typeof window & {
          google: {
            translate: {
              TranslateElement: new (
                options: {
                  pageLanguage: string;
                  includedLanguages: string;
                  autoDisplay: boolean;
                },
                elementId: string
              ) => unknown;
            };
          };
        }
      ).google;

      new google.translate.TranslateElement(
        {
          pageLanguage: "fr",
          includedLanguages: "fr,ha,en,ar,kr,ff",
          autoDisplay: false,
        },
        "google_translate_element"
      );
    };

    const script = document.createElement("script");
    script.src =
      "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.body.appendChild(script);
  }, []);

  function changeLanguage(code: string) {
    setLanguage(code);

    const select = document.querySelector<HTMLSelectElement>(
      "#google_translate_element select.goog-te-combo"
    );

    const hostname = window.location.hostname;
    const cookiePrefixes = ["googtrans", "google_translate"];

    for (const prefix of cookiePrefixes) {
      document.cookie =
        `${prefix}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      document.cookie =
        `${prefix}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${hostname}`;
      document.cookie =
        `${prefix}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=.${hostname}`;
    }

    if (select) {
      select.value = code === "fr" ? "fr" : code;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    if (code === "fr") {
      document.cookie = "googtrans=/fr/fr; path=/";
    } else {
      document.cookie = `googtrans=/fr/${code}; path=/`;
    }

    window.location.reload();
  }

  return (
    <div className="flex items-center gap-1.5" title="Traduire avec Google Translate">
      <Languages size={17} className="text-muted" />
      <select
        value={language}
        onChange={(event) => changeLanguage(event.target.value)}
        aria-label="Google Translate"
        className="cursor-pointer appearance-none rounded-md border border-slate-200 bg-white px-2 py-1.5 pr-6 text-xs font-bold text-ink outline-none"
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code}>
            {item.label}
          </option>
        ))}
      </select>
      <div id="google_translate_element" className="hidden" />
    </div>
  );
}
