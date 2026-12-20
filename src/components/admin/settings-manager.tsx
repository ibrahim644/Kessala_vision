"use client";

import { useState } from "react";
import { saveGeneralSettings, saveSocialSettings } from "@/server/actions/settings";

export default function SettingsManager({
  general,
  social,
}: {
  general: Record<string, unknown>;
  social: Record<string, unknown>;
}) {
  const [message, setMessage] = useState("");

  async function run(action: () => Promise<unknown>) {
    setMessage("");
    try {
      await action();
      setMessage("Paramètres enregistrés.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action impossible.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {message && <div className="lg:col-span-2 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">{message}</div>}
      <form action={async (formData) => run(() => saveGeneralSettings(formData))} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-black text-slate-900">Informations générales</h2>
        <label className="mt-5 block text-xs font-bold text-slate-600">Nom du site<input name="siteName" required defaultValue={String(general.siteName ?? "KESSALA VISION")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">Description<textarea name="siteDescription" rows={4} defaultValue={String(general.siteDescription ?? "")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">Email de contact<input name="contactEmail" type="email" required defaultValue={String(general.contactEmail ?? "contact@kessalavision.com")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">Adresse publique<input name="publicUrl" type="url" required defaultValue={String(general.publicUrl ?? "https://www.kessalavision.com")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <button type="submit" className="mt-5 rounded-md bg-primary px-5 py-3 text-xs font-black text-white">Enregistrer</button>
      </form>
      <form action={async (formData) => run(() => saveSocialSettings(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-black text-slate-900">Réseaux sociaux</h2>
        <label className="mt-5 block text-xs font-bold text-slate-600">Facebook<input name="facebook" type="url" defaultValue={String(social.facebook ?? "")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">YouTube<input name="youtube" type="url" defaultValue={String(social.youtube ?? "")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">Instagram<input name="instagram" type="url" defaultValue={String(social.instagram ?? "")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <label className="mt-4 block text-xs font-bold text-slate-600">WhatsApp<input name="whatsapp" type="url" defaultValue={String(social.whatsapp ?? "")} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
        <button type="submit" className="mt-5 rounded-md bg-secondary px-5 py-3 text-xs font-black text-white">Enregistrer les liens</button>
      </form>
    </div>
  );
}
