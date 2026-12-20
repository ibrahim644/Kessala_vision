"use client";

import { useState } from "react";
import {
  saveCategory,
  saveCategoryTranslation,
  saveTag,
  saveTagTranslation,
  setHomepageSettings,
} from "@/server/actions/discovery";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  position: number;
  isPublished: boolean;
  translations: Array<{ locale: string; name: string; description: string | null }>;
};

type TagRow = {
  id: string;
  name: string;
  slug: string;
  translations: Array<{ locale: string; name: string }>;
};

export default function DiscoveryManager({
  mode,
  categories,
  tags,
  breakingNews,
  sectionOrder,
}: {
  mode: "categories" | "tags" | "homepage";
  categories: CategoryRow[];
  tags: TagRow[];
  breakingNews: string;
  sectionOrder: string[];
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

      {mode === "categories" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <form action={async (formData) => run(() => saveCategory(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Nouvelle rubrique</h2>
            <label className="mt-5 block text-xs font-bold text-slate-600">Nom<input name="name" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Description<textarea name="description" rows={3} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Image (URL)<input name="imageUrl" type="url" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Position<input name="position" type="number" min="0" defaultValue="0" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <label className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-600"><input name="isPublished" type="checkbox" value="true" defaultChecked /> Publiée</label>
            <button disabled={busy} type="submit" className="mt-5 rounded-md bg-primary px-4 py-3 text-xs font-black text-white">Créer la rubrique</button>
          </form>
          <div className="space-y-4">
            {categories.map((category) => (
              <article key={category.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div><h3 className="font-black text-slate-900">{category.name}</h3><p className="mt-1 text-xs text-slate-400">/{category.slug} · Position {category.position}</p></div>
                  <span className={`rounded-full px-2 py-1 text-[9px] font-black ${category.isPublished ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{category.isPublished ? "PUBLIÉE" : "MASQUÉE"}</span>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-5">
                  {["fr", "ha", "en", "kan", "ff"].map((locale) => {
                    const translation = category.translations.find((item) => item.locale === locale);
                    return (
                      <form key={locale} action={async (formData) => run(() => saveCategoryTranslation(formData))} className="rounded-md border border-slate-100 p-3">
                        <input type="hidden" name="categoryId" value={category.id} />
                        <input type="hidden" name="locale" value={locale} />
                        <p className="text-[10px] font-black uppercase text-secondary">{locale}</p>
                        <input name="name" defaultValue={translation?.name ?? ""} placeholder={category.name} className="mt-2 w-full border-b border-slate-200 py-1 text-xs outline-none" />
                        <textarea name="description" defaultValue={translation?.description ?? ""} rows={2} placeholder="Description" className="mt-2 w-full resize-none border-b border-slate-200 text-xs outline-none" />
                        <button type="submit" className="mt-2 text-[10px] font-black text-primary">Enregistrer</button>
                      </form>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {mode === "tags" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <form action={async (formData) => run(() => saveTag(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Nouveau tag</h2>
            <label className="mt-5 block text-xs font-bold text-slate-600">Nom<input name="name" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
            <button type="submit" className="mt-5 rounded-md bg-primary px-4 py-3 text-xs font-black text-white">Créer le tag</button>
          </form>
          <div className="grid gap-4 sm:grid-cols-2">
            {tags.map((tag) => (
              <article key={tag.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <h3 className="font-black text-slate-900">#{tag.name}</h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {["fr", "ha", "en", "kan", "ff"].map((locale) => {
                    const translation = tag.translations.find((item) => item.locale === locale);
                    return (
                      <form key={locale} action={async (formData) => run(() => saveTagTranslation(formData))}>
                        <input type="hidden" name="tagId" value={tag.id} />
                        <input type="hidden" name="locale" value={locale} />
                        <label className="text-[9px] font-black uppercase text-secondary">{locale}<input name="name" defaultValue={translation?.name ?? ""} placeholder={tag.name} className="mt-1 w-full border-b border-slate-200 py-1 text-xs normal-case outline-none" /></label>
                      </form>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {mode === "homepage" && (
        <form action={async (formData) => run(() => setHomepageSettings(formData))} className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-black text-slate-900">Contrôle éditorial de l’accueil</h2>
          <label className="mt-5 block text-xs font-bold text-slate-600">Fil d’actualité / Breaking news<input name="breakingNews" defaultValue={breakingNews} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-3 text-sm font-normal outline-none" /></label>
          <label className="mt-5 block text-xs font-bold text-slate-600">Ordre des sections<input name="sectionOrder" defaultValue={sectionOrder.join(",")} placeholder="niger,diffa,afrique,international" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-3 text-sm font-normal outline-none" /><span className="mt-2 block text-[10px] text-slate-400">Séparez les identifiants par des virgules.</span></label>
          <button disabled={busy} type="submit" className="mt-5 rounded-md bg-primary px-5 py-3 text-xs font-black text-white">Enregistrer la configuration</button>
        </form>
      )}
    </div>
  );
}
