"use client";

import { signIn } from "next-auth/react";
import { FormEvent, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import Image from "next/image";

export default function AdminLoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "");
    const password = String(form.get("password") ?? "");
    const callbackUrl =
      new URLSearchParams(window.location.search).get("callbackUrl") ??
      `${window.location.pathname.split("/").slice(0, 2).join("/")}/admin`;

    const result = await signIn("credentials", {
      username,
      password,
      redirect: false,
      callbackUrl,
    });

    if (result?.error) {
      setError("Identifiants incorrects ou compte non activé.");
      setLoading(false);
      return;
    }
    window.location.assign(result?.url ?? callbackUrl);
  }

  return (
    <main className="grid min-h-screen bg-slate-950 lg:grid-cols-[1fr_480px]">
      <section className="relative hidden overflow-hidden bg-primary p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border-[60px] border-white/10" />
        <div className="absolute bottom-[-180px] left-[-100px] h-96 w-96 rounded-[4rem] bg-secondary/90 rotate-12" />
        <div className="relative">
          <Image src="/kessala-logo.png" alt="KESSALA VISION" width={112} height={112} className="h-28 w-28 rounded-full bg-white object-contain" />
          <p className="mt-3 text-xs font-bold tracking-[0.18em] text-blue-100">UNE FAÇON DE VOIR CLAIR</p>
        </div>
        <div className="relative max-w-xl">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-300">Espace rédaction</p>
          <h1 className="mt-5 text-5xl font-black leading-tight">Publier avec rigueur. Informer avec clarté.</h1>
          <p className="mt-6 max-w-lg leading-7 text-blue-100">Accès réservé aux membres autorisés de la rédaction KESSALA VISION.</p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Image src="/kessala-logo.png" alt="KESSALA VISION" width={88} height={88} className="h-[88px] w-[88px] rounded-full bg-white object-contain" />
            <h1 className="mt-2 text-3xl font-black text-white">Espace rédaction</h1>
          </div>
          <h2 className="text-2xl font-black text-white">Connexion</h2>
          <p className="mt-2 text-sm text-slate-400">Utilisez votre compte newsroom.</p>

          {error && (
            <div role="alert" className="mt-5 rounded-md border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <label className="block text-sm font-bold text-slate-200">
              Nom d’utilisateur
              <div className="mt-2 flex items-center rounded-md border border-slate-700 bg-slate-900 px-3 focus-within:border-secondary">
                <Mail size={17} className="text-slate-500" />
                <input name="username" type="text" required autoComplete="username" className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none" placeholder="kessalaadmin" />
              </div>
            </label>
            <label className="block text-sm font-bold text-slate-200">
              Mot de passe
              <div className="mt-2 flex items-center rounded-md border border-slate-700 bg-slate-900 px-3 focus-within:border-secondary">
                <LockKeyhole size={17} className="text-slate-500" />
                <input name="password" type={showPassword ? "text" : "password"} required autoComplete="current-password" className="w-full bg-transparent px-3 py-3 text-sm text-white outline-none" placeholder="••••••••" />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  aria-pressed={showPassword}
                  className="ml-2 rounded-md p-1.5 text-slate-400 transition hover:text-white"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-md bg-secondary px-5 py-3.5 text-sm font-black text-white transition hover:bg-orange-600 disabled:opacity-60">
              {loading ? "Connexion..." : "Se connecter"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

        </div>
      </section>
    </main>
  );
}
