"use client";

import { useState } from "react";
import { assignArticle, directorDecision, editorDecision } from "@/server/actions/editorial";

type ArticleRow = {
  id: string;
  title: string;
  status: string;
  author: { name: string };
  assignedEditor: { id: string; name: string } | null;
};

type Editor = {
  id: string;
  name: string;
  role: string;
};

export default function EditorialDesk({
  articles,
  editors,
  role,
}: {
  articles: ArticleRow[];
  editors: Editor[];
  role: string;
}) {
  const [active, setActive] = useState<ArticleRow | null>(null);
  const [comment, setComment] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage("Décision enregistrée.");
      setActive(null);
      setComment("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Action impossible.");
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
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-[1fr_160px_180px_120px] gap-4 border-b border-slate-200 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 max-md:hidden">
          <span>Soumission</span><span>Auteur</span><span>Statut</span><span />
        </div>
        {articles.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-slate-500">Aucune soumission en attente.</div>
        ) : articles.map((article) => (
          <div key={article.id} className="grid gap-3 border-b border-slate-100 px-5 py-4 last:border-0 md:grid-cols-[1fr_160px_180px_120px] md:items-center">
            <div className="min-w-0">
              <p className="truncate text-sm font-black text-slate-800">{article.title}</p>
              <p className="mt-1 text-xs text-slate-400">
                {article.assignedEditor ? `Assigné à ${article.assignedEditor.name}` : "Non assigné"}
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">{article.author.name}</span>
            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black text-slate-700">{article.status}</span>
            <button type="button" onClick={() => setActive(article)} className="text-right text-xs font-black text-primary">Ouvrir</button>
          </div>
        ))}
      </div>

      {active && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white shadow-2xl">
            <div className="border-b border-slate-200 px-6 py-5">
              <p className="text-xs font-black uppercase tracking-widest text-secondary">Revue éditoriale</p>
              <h2 className="mt-2 text-xl font-black text-slate-900">{active.title}</h2>
              <p className="mt-2 text-xs text-slate-500">Auteur : {active.author.name}</p>
            </div>
            <div className="space-y-5 px-6 py-5">
              {["Editor-in-Chief", "Director of Publication", "Administrator"].includes(role) && (
                <label className="block text-xs font-bold text-slate-600">
                  Assigner à
                  <select
                    value={active.assignedEditor?.id ?? ""}
                    onChange={(event) => run(() => assignArticle(active.id, event.target.value))}
                    className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none"
                  >
                    <option value="">Choisir un éditeur</option>
                    {editors.map((editor) => (
                      <option key={editor.id} value={editor.id}>{editor.name} — {editor.role}</option>
                    ))}
                  </select>
                </label>
              )}

              {["Editor-in-Chief", "Proofreader / Reviewer", "Administrator"].includes(role) && (
                <>
                  <label className="block text-xs font-bold text-slate-600">
                    Commentaire ou correction
                    <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" disabled={busy} onClick={() => run(() => editorDecision(active.id, "approve", comment))} className="rounded-md bg-emerald-600 px-3 py-2.5 text-xs font-black text-white">Approuver</button>
                    <button type="button" disabled={busy} onClick={() => run(() => editorDecision(active.id, "changes", comment))} className="rounded-md bg-amber-500 px-3 py-2.5 text-xs font-black text-white">Corrections</button>
                    <button type="button" disabled={busy} onClick={() => run(() => editorDecision(active.id, "reject", comment))} className="rounded-md bg-red-600 px-3 py-2.5 text-xs font-black text-white">Rejeter</button>
                  </div>
                </>
              )}

              {["Director of Publication", "Administrator"].includes(role) && (
                <>
                  <label className="block text-xs font-bold text-slate-600">
                    Programmation
                    <input type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
                  </label>
                  <label className="block text-xs font-bold text-slate-600">
                    Commentaire final
                    <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} className="mt-2 w-full resize-y rounded-md border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none" />
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button type="button" disabled={busy} onClick={() => run(() => directorDecision(active.id, "publish", undefined, comment))} className="rounded-md bg-primary px-3 py-2.5 text-xs font-black text-white">Publier</button>
                    <button type="button" disabled={busy} onClick={() => run(() => directorDecision(active.id, "schedule", scheduledAt, comment))} className="rounded-md bg-secondary px-3 py-2.5 text-xs font-black text-white">Programmer</button>
                    <button type="button" disabled={busy} onClick={() => run(() => directorDecision(active.id, "reject", undefined, comment))} className="rounded-md bg-red-600 px-3 py-2.5 text-xs font-black text-white">Rejeter</button>
                  </div>
                </>
              )}
            </div>
            <div className="border-t border-slate-200 px-6 py-4 text-right">
              <button type="button" onClick={() => setActive(null)} className="rounded-md px-4 py-2 text-xs font-bold text-slate-500">Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
