"use client";

import { useEffect, type RefObject } from "react";
import { saveAccountReadingProgress } from "@/lib/article-reading-progress-client";

export function useArticleReadingLocation(
  articleId: string,
  enabled: boolean,
  bodyRef: RefObject<HTMLElement | null>,
  paneRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const body = bodyRef.current;
    const pane = paneRef.current;
    if (!enabled || !body || !pane) return;

    const headings = [...body.querySelectorAll<HTMLElement>("h1[id], h2[id], h3[id], h4[id]")]
      .filter(heading => /^h-\d+$/.test(heading.id));
    if (headings.length === 0) return;

    const href = `${window.location.pathname}${window.location.search}`;
    const initialAnchor = window.location.hash.slice(1);
    let pending: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let lastQueued = "";
    let readingLocation = "";

    function save(anchor: string) {
      if (!anchor || anchor === lastQueued) return;
      lastQueued = anchor;
      void saveAccountReadingProgress(articleId, "visit", `${href}#${anchor}`).catch(() => {
        if (lastQueued === anchor) lastQueued = "";
      });
    }

    function update() {
      if (!pane || !body?.isConnected) return;
      const bounds = pane.getBoundingClientRect();
      // Clear the header and the heading's scroll margin on both scrolling surfaces.
      const line = Math.min(Math.min(bounds.bottom, window.innerHeight) - 1, Math.max(0, bounds.top) + 128);
      if (line < Math.max(0, bounds.top)) return;
      readingLocation = "";
      for (let index = headings.length - 1; index >= 0; index--) {
        if (headings[index].getBoundingClientRect().top > line) continue;
        readingLocation = headings[index].id;
        break;
      }
    }

    function flush() {
      clearTimeout(pending);
      pending = undefined;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        update();
      }
      save(readingLocation);
    }

    function onScroll() {
      if (document.hidden) return;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
      clearTimeout(pending);
      pending = setTimeout(flush, 380);
    }

    function onVisibilityChange() {
      if (document.hidden) flush();
    }

    if (headings.some(heading => heading.id === initialAnchor)) {
      // The article router normally lands on this anchor before account data loads.
      update();
      save(readingLocation || initialAnchor);
    }
    pane.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      flush();
      pane.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [articleId, enabled, bodyRef, paneRef]);
}
