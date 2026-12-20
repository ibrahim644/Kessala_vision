import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KESSALA VISION",
  description: "Une façon de voir clair. Informer – Éduquer – Transformer.",
  icons: {
    icon: "/icon.png",
    shortcut: "/icon.png",
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
