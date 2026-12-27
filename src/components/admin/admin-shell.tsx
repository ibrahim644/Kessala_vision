"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  FileText,
  Languages,
  LayoutDashboard,
  Menu,
  Newspaper,
  Search,
  Settings,
  UserRound,
  Users,
  Video,
  X,
} from "lucide-react";
import AdminSignOut from "./admin-sign-out";
import { markNotificationsRead } from "@/server/actions/account";
import ThemeToggle from "@/components/ui/theme-toggle";
import GoogleTranslator from "@/components/layout/google-translator";

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  href: string | null;
};

const rolePermissions: Record<string, string[]> = {
  Administrator: ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Utilisateurs", "Médias", "Paramètres"],
  "Director of Publication": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Newsletter", "Demandes", "Publicités", "Statistiques", "Médias"],
  "Editor-in-Chief": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions", "Rubriques", "Tags", "Accueil éditorial", "Médias"],
  "Journalist / Correspondent": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Proofreader / Reviewer": ["Vue d'ensemble", "Bureau éditorial", "Articles", "Traductions"],
  "Audiovisual Manager": ["Vue d'ensemble", "Articles", "Médias"],
};

function hrefFor(locale: string, item: string) {
  const map: Record<string, string> = {
    "Vue d'ensemble": "admin",
    Articles: "admin/articles",
    "Bureau éditorial": "admin/bureau-editorial",
    Traductions: "admin/traductions",
    Rubriques: "admin/rubriques",
    Tags: "admin/tags",
    "Accueil éditorial": "admin/accueil-editorial",
    Newsletter: "admin/newsletter",
    Demandes: "admin/contact",
    Publicités: "admin/advertisements",
    Statistiques: "admin/analytics",
    Utilisateurs: "admin/utilisateurs",
    Médias: "admin/medias",
    Paramètres: "admin/parametres",
  };
  return `/${locale}/${map[item] ?? "admin"}`;
}

export default function AdminShell({
  locale,
  role,
  name,
  notifications,
  title,
  children,
}: {
  locale: string;
  role: string;
  name: string;
  notifications: NotificationRow[];
  title: string;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const resolvedRole =
    role
      .split(",")
      .map((item) => item.trim())
      .find((item) => rolePermissions[item]) ?? role;
  const menu = rolePermissions[resolvedRole] ?? ["Vue d'ensemble", "Articles"];
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <main className="min-h-screen bg-slate-100 lg:flex">
      <aside className={`${mobileOpen ? "fixed flex" : "hidden"} inset-y-0 left-0 z-[60] h-dvh w-[248px] flex-col bg-slate-950 text-white lg:flex lg:static lg:h-auto`}>
        <div className="flex h-[72px] items-center justify-between border-b border-white/10 px-6">
          <Link href={`/${locale}`} aria-label="Accueil KESSALA VISION" className="flex items-center gap-2">
            <Image src="/kessala-logo.png" alt="KESSALA VISION" width={44} height={44} className="h-11 w-11 rounded-full bg-white object-contain" />
            <span className="text-sm font-black leading-tight tracking-wide">KESSALA <span className="text-secondary">VISION</span></span>
          </Link>
          <button type="button" onClick={() => setMobileOpen(false)} className="lg:hidden" aria-label="Fermer le menu"><X size={20} /></button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto space-y-1 px-3 py-5">
          {menu.map((item) => (
            <Link key={item} href={hrefFor(locale, item)} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-bold text-slate-300 transition hover:bg-white/10 hover:text-white">
              {item === "Articles" ? <Newspaper size={18} /> : item === "Traductions" ? <Languages size={18} /> : item === "Utilisateurs" ? <Users size={18} /> : item === "Médias" ? <Video size={18} /> : item === "Paramètres" ? <Settings size={18} /> : item === "Vue d'ensemble" ? <LayoutDashboard size={18} /> : <FileText size={18} />}
              {item}
            </Link>
          ))}
        </nav>
        <button type="button" onClick={() => setProfileOpen(true)} className="border-t border-white/10 p-4 text-left">
          <div className="flex items-center gap-3 rounded-md bg-white/5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-xs font-black">{initials}</div>
            <div className="min-w-0"><p className="truncate text-xs font-bold">{name}</p><p className="mt-1 truncate text-[10px] text-slate-400">{role}</p></div>
          </div>
        </button>
      </aside>
      {mobileOpen && <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="min-w-0 flex-1">
        <header className="flex h-[72px] items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} className="rounded-md border border-slate-200 p-2 text-slate-600 lg:hidden" aria-label="Ouvrir le menu"><Menu size={19} /></button>
            <div><p className="text-xs font-bold text-slate-400">Espace rédaction</p><h1 className="text-lg font-black text-slate-900">{title}</h1></div>
          </div>
          <div className="relative flex items-center gap-1 sm:gap-2">
            <GoogleTranslator />
            <ThemeToggle />
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Rechercher" className="hidden h-10 w-10 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 sm:flex"><Search size={18} /></button>
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} aria-label="Notifications" className="relative h-10 w-10 rounded-md text-slate-500 hover:bg-slate-100">
              <Bell size={18} className="mx-auto" />
              {notifications.length > 0 && <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-secondary px-1 text-[8px] font-black text-white">{notifications.length}</span>}
            </button>
            {notificationsOpen && (
              <div className="absolute right-12 top-12 z-50 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b px-4 py-3"><p className="text-sm font-black text-slate-900">Notifications</p><form action={async () => { await markNotificationsRead(); }}><button type="submit" className="text-[10px] font-bold text-primary">Tout marquer lu</button></form></div>
                {notifications.length === 0 ? <p className="px-4 py-8 text-center text-xs text-slate-500">Aucune notification.</p> : notifications.map((notification) => (
                  <Link key={notification.id} href={notification.href ?? `/${locale}/admin`} onClick={() => setNotificationsOpen(false)} className="block border-b border-slate-100 px-4 py-3 last:border-0 hover:bg-slate-50"><p className="text-xs font-black text-slate-800">{notification.title}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{notification.message}</p></Link>
                ))}
              </div>
            )}
            <div className="mx-1 h-8 w-px bg-slate-200" />
            <button type="button" onClick={() => setProfileOpen((value) => !value)} className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-black text-white">{initials}</div>
              <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
            </button>
            {profileOpen && (
              <div className="absolute right-12 top-12 z-50 w-48 rounded-lg border border-slate-200 bg-white p-2 shadow-xl">
                <Link href={`/${locale}/admin/profil`} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"><UserRound size={16} /> Mon profil</Link>
              </div>
            )}
            <AdminSignOut />
          </div>
        </header>
        <div className="p-4 lg:p-8">{children}</div>
      </div>

      {searchOpen && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/60 p-4 pt-[15vh]" role="dialog" aria-modal="true">
          <form action={`/${locale}/admin/recherche`} method="get" className="flex w-full max-w-xl items-center rounded-lg bg-white p-2 shadow-2xl">
            <Search size={20} className="ml-3 text-slate-400" />
            <input name="q" autoFocus placeholder="Rechercher dans l’administration..." className="min-w-0 flex-1 px-3 py-3 text-sm outline-none" />
            <button type="button" onClick={() => setSearchOpen(false)} className="rounded-md p-2 text-slate-400" aria-label="Fermer"><X size={19} /></button>
          </form>
        </div>
      )}
    </main>
  );
}
