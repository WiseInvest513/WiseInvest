"use client";

import { useEffect, useState, type RefObject } from "react";
import { observeArticleTraversal, type ArticleTraversal } from "@/lib/article-traversal";

export function useArticleTraversal(bodyRef: RefObject<HTMLElement | null>, paneRef: RefObject<HTMLElement | null>) {
  const [traversed, setTraversed] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    const pane = paneRef.current;
    if (!body || !pane) return;

    const lead = body.parentElement?.querySelector<HTMLElement>("[data-article-lead]");
    let progress: ArticleTraversal | null = null;
    let frame = 0;
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let fromScroll = false;
    let finished = false;
    let hash = window.location.hash;
    let suppressUntil = 0;

    const update = () => {
      frame = 0;
      clearTimeout(deadline);
      if (finished || document.hidden || !body.isConnected) return;
      const scrolled = fromScroll;
      fromScroll = false;
      if (hash !== window.location.hash) {
        hash = window.location.hash;
        progress = null;
      }

      const time = performance.now();
      if (time < suppressUntil) return;
      const bounds = pane.getBoundingClientRect();
      const top = Math.max(0, bounds.top);
      const bottom = Math.min(window.innerHeight, bounds.bottom);
      if (bottom <= top) return;

      const articleStart = (lead ?? body).getBoundingClientRect().top;
      const articleEnd = body.getBoundingClientRect().bottom;
      const height = articleEnd - articleStart;
      progress = observeArticleTraversal(progress, {
        viewportHeight: bottom - top, height, from: Math.max(0, top - articleStart),
        to: Math.min(height, bottom - articleStart), scrolled, time,
      });

      if (progress?.readyAt == null || articleEnd > bottom + 4) return;
      if (progress.readyAt > time) {
        deadline = setTimeout(schedule, Math.ceil(progress.readyAt - time));
        return;
      }
      finished = true;
      setTraversed(true);
    };

    const schedule = () => { if (!finished && !frame) frame = requestAnimationFrame(update); };
    const scroll = () => {
      fromScroll = true;
      schedule();
    };
    const reset = () => {
      progress = null;
      fromScroll = false;
      schedule();
    };
    const pauseForAnchor = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor || anchor.hash.length < 2 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      // TOC links can animate past many screens without a reading gesture.
      suppressUntil = performance.now() + 1_000;
      reset();
    };

    schedule();
    pane.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", reset);
    document.addEventListener("click", pauseForAnchor, true);
    document.addEventListener("visibilitychange", reset);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      pane.removeEventListener("scroll", scroll);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", reset);
      document.removeEventListener("click", pauseForAnchor, true);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [bodyRef, paneRef]);

  return traversed;
}
