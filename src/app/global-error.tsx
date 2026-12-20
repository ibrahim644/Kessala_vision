"use client";

import Image from "next/image";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, fontFamily: "Arial, sans-serif", background: "#0f172a", color: "white" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "24px", textAlign: "center" }}>
          <div>
            <Image
              src="/kessala-logo.png"
              alt="KESSALA VISION"
              width={112}
              height={112}
              style={{ width: 112, height: 112, borderRadius: "50%", background: "white", objectFit: "contain" }}
            />
            <h1>Une erreur inattendue est survenue</h1>
            <p style={{ color: "#cbd5e1" }}>L’équipe technique a été informée. Vous pouvez réessayer.</p>
            <button type="button" onClick={() => reset()} style={{ border: 0, borderRadius: "6px", background: "#e97827", color: "white", padding: "12px 18px", fontWeight: 800, cursor: "pointer" }}>
              Réessayer
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
