"use client";

import { useEffect } from "react";

export default function AdBanner({
  id,
  title,
  imageUrl,
  targetUrl,
}: {
  id: string;
  title: string;
  imageUrl: string | null;
  targetUrl: string;
}) {
  useEffect(() => {
    fetch(`/api/advertisements/${id}/impression`, { method: "POST" }).catch(() => undefined);
  }, [id]);

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => fetch(`/api/advertisements/${id}/click`, { method: "POST" }).catch(() => undefined)}
      className="block overflow-hidden rounded-lg border border-slate-200 bg-white"
      aria-label={title}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl} alt={title} className="h-32 w-full object-cover" />
      ) : (
        <div className="flex h-32 items-center justify-center bg-slate-100 px-5 text-center text-sm font-black text-slate-500">{title}</div>
      )}
    </a>
  );
}
