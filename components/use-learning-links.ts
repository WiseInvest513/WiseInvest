"use client";

import { useEffect, useState } from "react";
import type { LearningLink } from "@/lib/learning-links";

const empty: LearningLink[] = [];

// Supplemental results never block the local title search. Cancel the last
// lookup and never display links belonging to a different input or filter.
export function useLearningLinks(value: string) {
  const query = value.trim();
  const enabled = query.length > 0 && query.length <= 100;
  const [result, setResult] = useState<{ query: string; links: LearningLink[] }>();
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const delay = window.setTimeout(async () => {
      let links: LearningLink[] = empty;
      try {
        const response = await fetch("/api/learning-links?q=" + encodeURIComponent(query), { signal: controller.signal });
        const data = response.ok ? await response.json() : null;
        if (Array.isArray(data)) links = data;
      } catch {
        // The ordinary search results are still available while offline.
      }
      if (!controller.signal.aborted) setResult({ query, links });
    }, 160);
    return () => {
      window.clearTimeout(delay);
      controller.abort();
    };
  }, [enabled, query]);
  return { links: result?.query === query ? result.links : empty, pending: enabled && query !== result?.query };
}
