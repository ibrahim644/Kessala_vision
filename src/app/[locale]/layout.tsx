import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  setRequestLocale,
} from "next-intl/server";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";
import LocaleDocumentSettings from "@/components/layout/locale-document-settings";
import AnalyticsTracker from "@/components/public/analytics-tracker";
import FloatingWhatsApp from "@/components/public/floating-whatsapp";

export const metadata: Metadata = {
  title: {
    default: "KESSALA VISION",
    template: "%s | KESSALA VISION",
  },
  description:
    "KESSALA VISION — Une façon de voir clair. Informer, éduquer et transformer.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <AnalyticsTracker kind="PAGE_VIEW" locale={locale} />
      <LocaleDocumentSettings locale={locale} />
      <FloatingWhatsApp />
      {children}
    </NextIntlClientProvider>
  );
}