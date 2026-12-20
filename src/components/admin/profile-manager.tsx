"use client";

import { useState } from "react";
import { changePassword, updateProfile } from "@/server/actions/account";

export default function ProfileManager({
  name,
  username,
  email,
  phone,
  title,
  bio,
  image,
  role,
}: {
  name: string;
  username: string | null;
  email: string;
  phone: string | null;
  title: string | null;
  bio: string | null;
  image: string | null;
  role: string;
}) {
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<unknown>) {
    setMessage("");
    try {
      await action();
      setMessage("Modification enregistrée.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action impossible.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      {message && <div className="lg:col-span-2 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">{message}</div>}
      <form action={async (formData) => run(() => updateProfile(formData))} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-black text-white">
            {name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
          </div>
          <div><h2 className="font-black text-slate-900">{name}</h2><p className="mt-1 text-xs text-slate-500">@{username ?? email} · {role}</p></div>
        </div>
        <div className="mt-5 grid gap-4">
          <label className="text-xs font-bold text-slate-600">Nom complet<input name="name" required defaultValue={name} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">Adresse email<input value={email} disabled className="mt-2 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-500" /></label>
          <label className="text-xs font-bold text-slate-600">Téléphone<input name="phone" defaultValue={phone ?? ""} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">Fonction professionnelle<input name="title" defaultValue={title ?? ""} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">Biographie<textarea name="bio" rows={4} defaultValue={bio ?? ""} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">URL de la photo<input name="image" type="url" defaultValue={image ?? ""} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        </div>
        <button type="submit" className="mt-5 rounded-md bg-primary px-5 py-3 text-xs font-black text-white">Enregistrer le profil</button>
      </form>

      <form action={async (formData) => run(() => changePassword(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-black text-slate-900">Changer le mot de passe</h2>
        <div className="mt-5 grid gap-4">
          <label className="text-xs font-bold text-slate-600">Mot de passe actuel<input name="currentPassword" type="password" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">Nouveau mot de passe<input name="newPassword" type="password" required minLength={8} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" /></label>
          <label className="text-xs font-bold text-slate-600">Confirmation<input name="confirmPassword" type="password" required minLength={8} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" /></label>
        </div>
        <button type="submit" className="mt-5 rounded-md bg-secondary px-5 py-3 text-xs font-black text-white">Mettre à jour</button>
      </form>
    </div>
  );
}
