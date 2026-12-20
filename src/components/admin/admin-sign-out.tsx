"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export default function AdminSignOut() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/fr/admin/login" })}
      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-100 hover:text-primary"
    >
      <LogOut size={17} />
      <span className="hidden xl:inline">Déconnexion</span>
    </button>
  );
}
