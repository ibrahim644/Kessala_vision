"use client";

import { useMemo, useState } from "react";
import { Grid3X3, List, Search, Upload, Trash2, Pencil, Play, Star, Plus } from "lucide-react";
import { addCollectionItem, deleteMediaAsset, deleteVideo, removeCollectionItem, saveCollection, saveVideo, updateMediaAsset } from "@/server/actions/media";

type MediaRow = {
  id: string;
  fileName: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  altText: string | null;
  caption: string | null;
  createdAt: Date;
  categoryId: string | null;
  category: { id: string; name: string } | null;
  usages: Array<{ id: string; articleId: string | null; collectionId: string | null }>;
};

type VideoRow = {
  id: string;
  youtubeId: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  isFeatured: boolean;
};

type CollectionRow = {
  id: string;
  slug: string;
  title: string;
  type: string;
  items: Array<{
    id: string;
    article: { id: string; title: string } | null;
    video: { id: string; title: string } | null;
  }>;
};

type ArticleRow = {
  id: string;
  title: string;
};

export default function MediaManager({
  media,
  videos,
  categories,
  collections,
  articles,
}: {
  media: MediaRow[];
  videos: VideoRow[];
  categories: Array<{ id: string; name: string }>;
  collections: CollectionRow[];
  articles: ArticleRow[];
}) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [activeTab, setActiveTab] = useState<"images" | "videos" | "collections">("images");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return media.filter((item) => {
      const matchesText =
        !needle ||
        item.fileName.toLowerCase().includes(needle) ||
        item.caption?.toLowerCase().includes(needle) ||
        item.altText?.toLowerCase().includes(needle);
      const matchesCategory = !categoryFilter || item.categoryId === categoryFilter;
      const matchesDate =
        !dateFilter ||
        item.createdAt.toISOString().slice(0, 10) >= dateFilter;
      return matchesText && matchesCategory && matchesDate;
    });
  }, [media, query, categoryFilter, dateFilter]);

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

  async function uploadImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/media/upload", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Téléversement impossible.");
  }

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      await uploadImage(file);
      setMessage("Image ajoutée à la bibliothèque.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Téléversement impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      {message && (
        <div className="mb-5 rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">
          {message}
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-md border border-slate-200 bg-white p-1">
          {(["images", "videos", "collections"] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={`rounded px-3 py-2 text-xs font-black ${activeTab === tab ? "bg-primary text-white" : "text-slate-500"}`}>
              {tab === "images" ? "Bibliothèque" : tab === "videos" ? "Vidéos" : "Collections"}
            </button>
          ))}
        </div>
        {activeTab === "images" && (
          <label className="flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-black text-white">
            <Upload size={16} /> Importer
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handleUpload} />
          </label>
        )}
      </div>

      {activeTab === "images" && (
        <>
          <div className="mb-5 flex items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center rounded-md border border-slate-200 bg-white px-3">
              <Search size={16} className="text-slate-400" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une image..." className="w-full px-3 py-2.5 text-sm outline-none" />
            </div>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filtrer par catégorie" className="hidden rounded-md border border-slate-200 bg-white px-3 py-2.5 text-xs sm:block">
              <option value="">Toutes catégories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            <input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} aria-label="Filtrer à partir de cette date" className="hidden rounded-md border border-slate-200 bg-white px-3 py-2 text-xs sm:block" />
            <div className="flex rounded-md border border-slate-200 bg-white p-1">
              <button type="button" aria-label="Vue grille" onClick={() => setView("grid")} className={`rounded p-2 ${view === "grid" ? "bg-slate-100 text-primary" : "text-slate-400"}`}><Grid3X3 size={16} /></button>
              <button type="button" aria-label="Vue liste" onClick={() => setView("list")} className={`rounded p-2 ${view === "list" ? "bg-slate-100 text-primary" : "text-slate-400"}`}><List size={16} /></button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center text-sm text-slate-500">Aucun média trouvé.</div>
          ) : view === "grid" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((item) => (
                <article key={item.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="relative h-44 bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.publicUrl} alt={item.altText ?? item.fileName} className="h-full w-full object-cover" />
                    {item.usages.length > 0 && (
                      <span className="absolute right-2 top-2 rounded-full bg-emerald-600 px-2 py-1 text-[9px] font-black text-white">Utilisé {item.usages.length}×</span>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="truncate text-xs font-black text-slate-800">{item.fileName}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{(item.sizeBytes / 1024 / 1024).toFixed(2)} Mo</p>
                    <MediaEdit item={item} categories={categories} onSave={(caption, altText, categoryId) => run(() => updateMediaAsset(item.id, caption, altText, categoryId))} />
                    <button type="button" disabled={busy || item.usages.length > 0} onClick={() => run(() => deleteMediaAsset(item.id))} className="mt-3 flex items-center gap-2 text-xs font-bold text-red-600 disabled:cursor-not-allowed disabled:opacity-40">
                      <Trash2 size={14} /> Supprimer
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              {filtered.map((item) => (
                <div key={item.id} className="grid gap-4 border-b border-slate-100 p-4 last:border-0 sm:grid-cols-[64px_1fr_100px_120px] sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.publicUrl} alt={item.altText ?? item.fileName} className="h-16 w-16 rounded-md object-cover" />
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{item.fileName}</p><p className="mt-1 text-xs text-slate-400">{item.caption || "Sans légende"} · {item.usages.length} utilisation(s)</p></div>
                  <MediaEdit item={item} compact categories={categories} onSave={(caption, altText, categoryId) => run(() => updateMediaAsset(item.id, caption, altText, categoryId))} />
                  <button type="button" disabled={busy || item.usages.length > 0} onClick={() => run(() => deleteMediaAsset(item.id))} className="text-xs font-bold text-red-600 disabled:opacity-40">Supprimer</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "videos" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <VideoForm categories={categories} onSave={run} />
          <div className="grid gap-4 sm:grid-cols-2">
            {videos.map((video) => (
              <article key={video.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="relative h-44 bg-slate-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={video.thumbnail ?? `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-white"><Play fill="white" size={18} /></span></div>
                  {video.isFeatured && <span className="absolute left-3 top-3 flex items-center gap-1 rounded bg-amber-400 px-2 py-1 text-[9px] font-black text-slate-900"><Star size={10} fill="currentColor" /> À LA UNE</span>}
                </div>
                <div className="p-4">
                  <p className="font-black text-slate-800">{video.title}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{video.description}</p>
                  <button type="button" disabled={busy} onClick={() => run(() => deleteVideo(video.id))} className="mt-4 text-xs font-bold text-red-600">Supprimer</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {activeTab === "collections" && (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <CollectionForm onSave={run} />
          <div className="space-y-4">
            {collections.map((collection) => (
              <CollectionLinker
                key={collection.id}
                collection={collection}
                articles={articles}
                videos={videos}
                onSave={run}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MediaEdit({
  item,
  compact,
  categories,
  onSave,
}: {
  item: MediaRow;
  compact?: boolean;
  categories: Array<{ id: string; name: string }>;
  onSave: (caption: string, altText: string, categoryId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState(item.caption ?? "");
  const [altText, setAltText] = useState(item.altText ?? "");
  const [categoryId, setCategoryId] = useState(item.categoryId ?? "");
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className={`${compact ? "text-xs" : "mt-3"} flex items-center gap-2 font-bold text-primary`}><Pencil size={13} /> Modifier</button>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5">
            <h3 className="font-black text-slate-900">Métadonnées de l’image</h3>
            <label className="mt-4 block text-xs font-bold text-slate-600">Légende<textarea value={caption} onChange={(event) => setCaption(event.target.value)} rows={3} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Texte alternatif<input value={altText} onChange={(event) => setAltText(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none" /></label>
            <label className="mt-4 block text-xs font-bold text-slate-600">Catégorie<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none"><option value="">Sans catégorie</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setOpen(false)} className="px-3 py-2 text-xs font-bold text-slate-500">Annuler</button><button type="button" onClick={() => { onSave(caption, altText, categoryId); setOpen(false); }} className="rounded-md bg-primary px-4 py-2 text-xs font-bold text-white">Enregistrer</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function VideoForm({ categories, onSave }: { categories: Array<{ id: string; name: string }>; onSave: (action: () => Promise<unknown>) => Promise<void> }) {
  return (
    <form action={async (formData) => onSave(() => saveVideo(formData))} className="h-fit rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-black text-slate-900">Ajouter une vidéo</h2>
      <label className="mt-5 block text-xs font-bold text-slate-600">URL YouTube<input name="url" required type="url" placeholder="https://youtube.com/watch?v=..." className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Titre<input name="title" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Description<textarea name="description" rows={4} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Rubrique<select name="categoryId" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none"><option value="">Sans rubrique</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-600"><input name="isFeatured" value="true" type="checkbox" /> Mettre en vedette</label>
      <button type="submit" className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-secondary px-4 py-3 text-xs font-black text-white"><Plus size={15} /> Ajouter</button>
    </form>
  );
}

function CollectionForm({ onSave }: { onSave: (action: () => Promise<unknown>) => Promise<void> }) {
  return (
    <form action={async (formData) => onSave(() => saveCollection(formData))} className="max-w-xl rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-black text-slate-900">Nouvelle collection éditoriale</h2>
      <label className="mt-5 block text-xs font-bold text-slate-600">Titre<input name="title" required className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Description<textarea name="description" rows={4} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Type<select name="type" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none"><option value="REPORTAGE">Reportage</option><option value="INTERVIEW">Interview</option><option value="DOCUMENTARY">Documentaire</option><option value="GRAND_ENTRETIEN">Le Grand Entretien</option></select></label>
      <label className="mt-4 block text-xs font-bold text-slate-600">Image de couverture<input name="coverImageUrl" type="url" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" /></label>
      <label className="mt-4 flex items-center gap-2 text-xs font-bold text-slate-600"><input name="isFeatured" value="true" type="checkbox" /> Collection à la une</label>
      <button type="submit" className="mt-5 rounded-md bg-primary px-5 py-3 text-xs font-black text-white">Créer la collection</button>
    </form>
  );
}

function CollectionLinker({
  collection,
  articles,
  videos,
  onSave,
}: {
  collection: CollectionRow;
  articles: ArticleRow[];
  videos: VideoRow[];
  onSave: (action: () => Promise<unknown>) => Promise<void>;
}) {
  const [articleId, setArticleId] = useState("");
  const [videoId, setVideoId] = useState("");

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-secondary">{collection.type.replace("_", " ")}</p>
          <h2 className="mt-1 font-black text-slate-900">{collection.title}</h2>
        </div>
        <span className="text-xs text-slate-400">{collection.items.length} éléments</span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-slate-600">
          Article
          <select value={articleId} onChange={(event) => setArticleId(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none">
            <option value="">Choisir un article</option>
            {articles.map((article) => <option key={article.id} value={article.id}>{article.title}</option>)}
          </select>
          <button type="button" disabled={!articleId} onClick={() => onSave(() => addCollectionItem(collection.id, articleId, undefined))} className="mt-2 rounded-md bg-primary px-3 py-2 text-[11px] font-black text-white disabled:opacity-40">Ajouter l’article</button>
        </label>
        <label className="text-xs font-bold text-slate-600">
          Vidéo
          <select value={videoId} onChange={(event) => setVideoId(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none">
            <option value="">Choisir une vidéo</option>
            {videos.map((video) => <option key={video.id} value={video.id}>{video.title}</option>)}
          </select>
          <button type="button" disabled={!videoId} onClick={() => onSave(() => addCollectionItem(collection.id, undefined, videoId))} className="mt-2 rounded-md bg-secondary px-3 py-2 text-[11px] font-black text-white disabled:opacity-40">Ajouter la vidéo</button>
        </label>
      </div>

      {collection.items.length > 0 && (
        <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
          {collection.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-3">
              <p className="text-xs font-bold text-slate-700">{item.article?.title ?? item.video?.title}</p>
              <button type="button" onClick={() => onSave(() => removeCollectionItem(item.id))} className="text-[11px] font-bold text-red-600">Retirer</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
