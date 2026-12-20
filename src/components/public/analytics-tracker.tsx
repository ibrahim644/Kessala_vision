"use client";

import { useEffect } from "react";

export default function AnalyticsTracker({
  kind,
  locale,
  articleId,
  videoId,
}: {
  kind: "PAGE_VIEW" | "ARTICLE_VIEW" | "VIDEO_VIEW";
  locale: string;
  articleId?: string;
  videoId?: string;
}) {
  useEffect(() => {
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind,
        locale,
        articleId,
        videoId,
        path: window.location.pathname,
      }),
      keepalive: true,
    }).catch(() => undefined);
  }, [kind, locale, articleId, videoId]);
  return null;
}
