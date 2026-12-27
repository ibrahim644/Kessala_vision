import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["fr", "ha", "en", "kan", "ff"],
  defaultLocale: "fr",
  localePrefix: "always",
  localeDetection: false,
  localeCookie: false,
});
