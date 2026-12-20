"use client";

import { useState } from "react";
import { createNewsletterCampaign, respondToContact, sendNewsletterCampaign } from "@/server/actions/communication";
import { saveAdvertisement } from "@/server/actions/advertising";

type Subscriber = {
  id: string;
  email: string;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  createdAt: Date;
};

type Campaign = {
  id: string;
  subject: string;
  status: string;
  recipientCount: number;
  sentAt: Date | null;
};

type Contact = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  kind: string;
  status: string;
  adminResponse: string | null;
  createdAt: Date;
};

type Ad = {
  id: string;
  title: string;
  placement: string;
  targetUrl: string;
  isActive: boolean;
  startsAt: Date | null;
  endsAt: Date | null;
};

export default function CommunicationManager({
  mode,
  subscribers,
  campaigns,
  contacts,
  advertisements,
}: {
  mode: "newsletter" | "contact" | "advertisements";
  subscribers: Subscriber[];
  campaigns: Campaign[];
  contacts: Contact[];
  advertisements: Ad[];
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage("Modification enregistrée.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {message && <div className="mb-5 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">{message}</div>}

      {mode === "newsletter" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <form action={async (formData) => run(() => createNewsletterCampaign(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Nouvelle campagne</h2>
            <label className="mt-5 block text-xs font-bold text-slate-600">Sujet<input name="subject" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Contenu<textarea name="content" required rows={10} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Programmation<input name="scheduledAt" type="datetime-local" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <button type="submit" disabled={busy} className="mt-5 rounded-md bg-primary px-4 py-3 text-xs font-black text-white">Créer la campagne</button>
          </form>
          <div className="space-y-6">
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-black text-slate-900">Abonnés</h2></div>
              {subscribers.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">Aucun abonné.</p>
              ) : subscribers.map((subscriber) => (
                <div key={subscriber.id} className="grid gap-2 border-b border-slate-100 px-5 py-3 text-xs last:border-0 sm:grid-cols-[1fr_100px_120px] sm:items-center">
                  <span className="font-bold text-slate-700">{subscriber.email}</span>
                  <span className={subscriber.confirmedAt ? "text-emerald-600" : "text-amber-600"}>{subscriber.confirmedAt ? "Confirmé" : "En attente"}</span>
                  <span className="text-slate-400">{subscriber.unsubscribedAt ? "Désabonné" : "Actif"}</span>
                </div>
              ))}
            </section>
            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-black text-slate-900">Campagnes</h2></div>
              {campaigns.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">Aucune campagne.</p>
              ) : campaigns.map((campaign) => (
                <div key={campaign.id} className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
                  <div><p className="text-sm font-black text-slate-800">{campaign.subject}</p><p className="mt-1 text-xs text-slate-400">{campaign.status} · {campaign.recipientCount} destinataires</p></div>
                  {campaign.status !== "SENT" && <button type="button" disabled={busy} onClick={() => run(() => sendNewsletterCampaign(campaign.id))} className="rounded-md bg-secondary px-3 py-2 text-xs font-black text-white">Envoyer</button>}
                </div>
              ))}
            </section>
          </div>
        </div>
      )}

      {mode === "contact" && (
        <div className="space-y-4">
          {contacts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">Aucune demande.</div>
          ) : contacts.map((contact) => (
            <article key={contact.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[10px] font-black uppercase text-secondary">{contact.kind}</p><h2 className="mt-1 font-black text-slate-900">{contact.subject}</h2><p className="mt-1 text-xs text-slate-400">{contact.name} · {contact.email}</p></div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-black text-slate-600">{contact.status}</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{contact.message}</p>
              {contact.adminResponse ? (
                <p className="mt-4 border-l-2 border-secondary pl-3 text-sm text-slate-600">{contact.adminResponse}</p>
              ) : (
                <form action={async (formData) => run(() => respondToContact(contact.id, String(formData.get("response") ?? "")))} className="mt-5">
                  <textarea name="response" required rows={3} placeholder="Réponse à l’expéditeur..." className="w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none" />
                  <button type="submit" disabled={busy} className="mt-2 rounded-md bg-primary px-4 py-2.5 text-xs font-black text-white">Envoyer la réponse</button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}

      {mode === "advertisements" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <form action={async (formData) => run(() => saveAdvertisement(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Nouvelle publicité</h2>
            <label className="mt-5 block text-xs font-bold text-slate-600">Titre<input name="title" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">URL image<input name="imageUrl" type="url" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Lien cible<input name="targetUrl" type="url" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Emplacement<input name="placement" required placeholder="header, sidebar, footer" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Position<input name="position" type="number" min="0" defaultValue="0" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Langue<select name="locale" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none"><option value="">Toutes</option><option value="fr">Français</option><option value="ha">Hausa</option><option value="en">English</option><option value="kan">Kanuri</option><option value="ff">Fulfulde</option></select></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Rubriques ciblées<input name="categories" placeholder="niger,diffa,afrique" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <div className="mt-4 grid grid-cols-2 gap-2"><label className="text-xs font-bold text-slate-600">Début<input name="startsAt" type="datetime-local" className="mt-2 w-full rounded-md border border-slate-300 px-2 py-2 text-xs font-normal" /></label><label className="text-xs font-bold text-slate-600">Fin<input name="endsAt" type="datetime-local" className="mt-2 w-full rounded-md border border-slate-300 px-2 py-2 text-xs font-normal" /></label></div>
            <label className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-600"><input name="isActive" type="checkbox" value="true" defaultChecked /> Active</label>
            <button type="submit" disabled={busy} className="mt-5 rounded-md bg-primary px-4 py-3 text-xs font-black text-white">Créer la campagne</button>
          </form>
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-black text-slate-900">Campagnes publicitaires</h2></div>
            {advertisements.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">Aucune publicité.</p>
            ) : advertisements.map((ad) => (
              <div key={ad.id} className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
                <div><p className="text-sm font-black text-slate-800">{ad.title}</p><p className="mt-1 text-xs text-slate-400">{ad.placement} · {ad.isActive ? "Active" : "Inactive"}</p></div>
                <span className="text-xs text-slate-400">{ad.startsAt?.toLocaleDateString() ?? "Sans début"} → {ad.endsAt?.toLocaleDateString() ?? "Sans fin"}</span>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
