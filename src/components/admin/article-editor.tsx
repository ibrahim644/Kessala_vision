"use client";

import { useEffect, useRef, useState } from "react";
import NextImage from "next/image";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import Youtube from "@tiptap/extension-youtube";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  ImagePlus,
  Undo2,
  Redo2,
  Eye,
  Save,
  Send,
  X,
  Video,
} from "lucide-react";
import { saveArticle } from "@/server/actions/editorial";

type Category = {
  id: string;
  name: string;
};

type InitialArticle = {
  id?: string;
  title?: string;
  excerpt?: string;
  content?: unknown;
  locale?: string;
  categoryId?: string | null;
  coverImageUrl?: string | null;
  coverImageAlt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags?: string[];
  revisionHistory?: Array<{ id: string; note: string | null; createdAt: Date }>;
  reviewComments?: Array<{ id: string; body: string; kind: string; createdAt: Date }>;
};

export default function ArticleEditor({
  locale,
  categories,
  initialArticle,
}: {
  locale: string;
  categories: Category[];
  initialArticle?: InitialArticle;
}) {
  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt ?? "");
  const [categoryId, setCategoryId] = useState(initialArticle?.categoryId ?? "");
  const [articleLocale, setArticleLocale] = useState(initialArticle?.locale ?? locale);
  const [coverImageUrl, setCoverImageUrl] = useState(initialArticle?.coverImageUrl ?? "");
  const [coverImageAlt, setCoverImageAlt] = useState(initialArticle?.coverImageAlt ?? "");
  const [metaTitle, setMetaTitle] = useState(initialArticle?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(initialArticle?.metaDescription ?? "");
  const [tags, setTags] = useState(initialArticle?.tags?.join(", ") ?? "");
  const [articleId, setArticleId] = useState(initialArticle?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(false);
  const inlineImageInput = useRef<HTMLInputElement>(null);
  const coverImageInput = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer" } }),
      Image.configure({ allowBase64: false }),
      Youtube.configure({ width: 640, height: 360, modestBranding: true }),
      Placeholder.configure({ placeholder: "Commencez à rédiger votre article..." }),
    ],
    content:
      initialArticle?.content &&
      typeof initialArticle.content === "object"
        ? initialArticle.content
        : {
            type: "doc",
            content: [{ type: "paragraph" }],
          },
    editorProps: {
      attributes: {
        class: "min-h-[460px] px-5 py-5 text-[15px] leading-7 text-slate-800 outline-none prose prose-slate max-w-none",
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
  }, [editor]);

  async function uploadImage(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("/api/media/upload", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Téléversement impossible.");
    return String(data.url);
  }

  async function handleInlineImage(file: File) {
    try {
      setMessage("Téléversement de l’image...");
      const url = await uploadImage(file);
      editor?.chain().focus().setImage({ src: url, alt: file.name }).run();
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Téléversement impossible.");
    }
  }

  async function handleCoverImage(file: File) {
    try {
      setMessage("Téléversement de l’image de couverture...");
      setCoverImageUrl(await uploadImage(file));
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Téléversement impossible.");
    }
  }

  function addLink() {
    const url = window.prompt("Adresse du lien");
    if (!url) return;
    editor?.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  function addYoutube() {
    const url = window.prompt("Lien YouTube");
    if (!url) return;
    editor?.commands.setYoutubeVideo({ src: url, width: 640, height: 360 });
  }

  async function handleSave(mode: "draft" | "submit") {
    if (!title.trim()) {
      setMessage("Le titre est obligatoire.");
      return;
    }
    if (!editor) return;

    setSaving(true);
    setMessage("");
    const formData = new FormData();
    formData.append("articleId", articleId);
    formData.append("title", title);
    formData.append("excerpt", excerpt);
    formData.append("content", JSON.stringify(editor.getJSON()));
    formData.append("categoryId", categoryId);
    formData.append("locale", articleLocale);
    formData.append("coverImageUrl", coverImageUrl);
    formData.append("coverImageAlt", coverImageAlt);
    formData.append("metaTitle", metaTitle);
    formData.append("metaDescription", metaDescription);
    formData.append("tags", tags);

    try {
      const result = await saveArticle(formData, mode);
      if (result.id) setArticleId(result.id);
      setMessage(mode === "draft" ? "Brouillon enregistré." : "Article soumis pour revue.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  }

  const toolbarButton = (
    label: string,
    icon: React.ReactNode,
    active: boolean,
    action: () => void
  ) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={action}
      className={`flex h-9 w-9 items-center justify-center rounded-md transition ${
        active ? "bg-primary text-white" : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {icon}
    </button>
  );

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-5">
          {message && (
            <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700">
              {message}
            </div>
          )}
          <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 p-5">
              <label className="block">
                <span className="sr-only">Titre de l’article</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Titre de l’article"
                  className="w-full text-2xl font-black text-slate-900 outline-none placeholder:text-slate-300"
                />
              </label>
              <textarea
                value={excerpt}
                onChange={(event) => setExcerpt(event.target.value)}
                rows={2}
                placeholder="Résumé ou chapô..."
                className="mt-4 w-full resize-none text-sm leading-6 text-slate-600 outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-slate-200 bg-white px-3 py-2">
              {toolbarButton("Gras", <Bold size={17} />, !!editor?.isActive("bold"), () => editor?.chain().focus().toggleBold().run())}
              {toolbarButton("Italique", <Italic size={17} />, !!editor?.isActive("italic"), () => editor?.chain().focus().toggleItalic().run())}
              {toolbarButton("Souligné", <UnderlineIcon size={17} />, !!editor?.isActive("underline"), () => editor?.chain().focus().toggleUnderline().run())}
              {toolbarButton("Titre 2", <Heading2 size={17} />, !!editor?.isActive("heading", { level: 2 }), () => editor?.chain().focus().toggleHeading({ level: 2 }).run())}
              {toolbarButton("Titre 3", <Heading3 size={17} />, !!editor?.isActive("heading", { level: 3 }), () => editor?.chain().focus().toggleHeading({ level: 3 }).run())}
              {toolbarButton("Liste", <List size={17} />, !!editor?.isActive("bulletList"), () => editor?.chain().focus().toggleBulletList().run())}
              {toolbarButton("Liste numérotée", <ListOrdered size={17} />, !!editor?.isActive("orderedList"), () => editor?.chain().focus().toggleOrderedList().run())}
              {toolbarButton("Citation", <Quote size={17} />, !!editor?.isActive("blockquote"), () => editor?.chain().focus().toggleBlockquote().run())}
              {toolbarButton("Lien", <Link2 size={17} />, !!editor?.isActive("link"), addLink)}
              {toolbarButton("Vidéo YouTube", <Video size={17} />, !!editor?.isActive("youtube"), addYoutube)}
              {toolbarButton("Image", <ImagePlus size={17} />, false, () => inlineImageInput.current?.click())}
              <div className="mx-1 h-6 w-px bg-slate-200" />
              {toolbarButton("Annuler", <Undo2 size={17} />, false, () => editor?.chain().focus().undo().run())}
              {toolbarButton("Rétablir", <Redo2 size={17} />, false, () => editor?.chain().focus().redo().run())}
              <input
                ref={inlineImageInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={(event) => event.target.files?.[0] && handleInlineImage(event.target.files[0])}
              />
            </div>
            <EditorContent editor={editor} />
          </section>
        </section>

        <aside className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Publication</h2>
            <label className="mt-5 block text-xs font-bold text-slate-600">
              Rubrique
              <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none">
                <option value="">Sans rubrique</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Langue
              <select value={articleLocale} onChange={(event) => setArticleLocale(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm outline-none">
                <option value="fr">Français</option>
                <option value="ha">Hausa</option>
                <option value="en">English</option>
                <option value="kan">Kanuri</option>
                <option value="ff">Fulfulde</option>
              </select>
            </label>
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Tags
              <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="Niger, Diffa, jeunesse" className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
            </label>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Image de couverture</h2>
            {coverImageUrl ? (
              <div className="mt-4">
                <div className="relative mt-4 h-36 w-full">
                  <NextImage src={coverImageUrl} alt={coverImageAlt} fill sizes="300px" className="rounded-md object-cover" />
                </div>
                <button type="button" onClick={() => setCoverImageUrl("")} className="mt-2 text-xs font-bold text-red-600">Retirer</button>
              </div>
            ) : (
              <button type="button" onClick={() => coverImageInput.current?.click()} className="mt-4 flex h-32 w-full flex-col items-center justify-center rounded-md border border-dashed border-slate-300 text-slate-400 hover:border-secondary hover:text-secondary">
                <ImagePlus size={22} />
                <span className="mt-2 text-xs font-bold">Téléverser une image</span>
              </button>
            )}
            <input ref={coverImageInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(event) => event.target.files?.[0] && handleCoverImage(event.target.files[0])} />
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Texte alternatif
              <input value={coverImageAlt} onChange={(event) => setCoverImageAlt(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
            </label>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-black text-slate-900">Référencement</h2>
            <label className="mt-4 block text-xs font-bold text-slate-600">
              Titre SEO
              <input value={metaTitle} onChange={(event) => setMetaTitle(event.target.value)} maxLength={70} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
              <span className="mt-1 block text-right text-[10px] text-slate-400">{metaTitle.length}/70</span>
            </label>
            <label className="mt-3 block text-xs font-bold text-slate-600">
              Description SEO
              <textarea value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} maxLength={160} rows={3} className="mt-2 w-full resize-none rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
              <span className="mt-1 block text-right text-[10px] text-slate-400">{metaDescription.length}/160</span>
            </label>
          </section>

          {(initialArticle?.reviewComments?.length ?? 0) > 0 && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-black text-slate-900">Revue éditoriale</h2>
              <div className="mt-4 space-y-3">
                {initialArticle?.reviewComments?.map((comment) => (
                  <div key={comment.id} className="border-l-2 border-secondary pl-3">
                    <p className="text-[10px] font-black uppercase text-slate-400">{comment.kind}</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{comment.body}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(initialArticle?.revisionHistory?.length ?? 0) > 0 && (
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-black text-slate-900">Historique</h2>
              <div className="mt-4 space-y-3">
                {initialArticle?.revisionHistory?.map((revision) => (
                  <div key={revision.id} className="text-xs text-slate-500">
                    <p className="font-bold text-slate-700">{revision.note || "Révision enregistrée"}</p>
                    <p className="mt-1">{revision.createdAt.toLocaleString("fr-FR")}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={saving} onClick={() => setPreview(true)} className="flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-3 text-sm font-bold text-slate-700">
              <Eye size={16} /> Aperçu
            </button>
            <button type="button" disabled={saving} onClick={() => handleSave("draft")} className="flex items-center justify-center gap-2 rounded-md border border-primary bg-white px-3 py-3 text-sm font-bold text-primary">
              <Save size={16} /> Brouillon
            </button>
          </div>
          <button type="button" disabled={saving} onClick={() => handleSave("submit")} className="flex w-full items-center justify-center gap-2 rounded-md bg-secondary px-5 py-3 text-sm font-black text-white">
            <Send size={16} /> {saving ? "Enregistrement..." : "Soumettre pour revue"}
          </button>
        </aside>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/70 p-4 sm:p-8" role="dialog" aria-modal="true">
          <article className="mx-auto max-w-3xl rounded-lg bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <p className="text-xs font-black uppercase tracking-widest text-secondary">Aperçu article</p>
              <button type="button" onClick={() => setPreview(false)} aria-label="Fermer l’aperçu" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            {coverImageUrl && (
              <div className="relative h-[420px] w-full">
                <NextImage src={coverImageUrl} alt={coverImageAlt} fill sizes="768px" className="object-cover" />
              </div>
            )}
            <div className="px-6 py-8 sm:px-10">
              <h1 className="text-3xl font-black leading-tight text-slate-900 sm:text-5xl">{title || "Titre de l’article"}</h1>
              {excerpt && <p className="mt-5 text-lg leading-8 text-slate-600">{excerpt}</p>}
              <div className="mt-8 border-t pt-7">
                {editor && <EditorContent editor={editor} />}
              </div>
            </div>
          </article>
        </div>
      )}
    </>
  );
}
