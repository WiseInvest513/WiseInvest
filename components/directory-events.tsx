"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { shanghaiDay } from "@/lib/site-actions";
import { priorExposure, sendDirectory, sendProduct } from "@/lib/directory-events";

function questionClick(target: Element, path: string) {
  const summary = target.closest("summary");
  const link = target.closest("a");
  const domain = target.closest<HTMLElement>("[data-domain]")?.dataset.domain || "";
  if (summary && !summary.closest("details")?.open) {
    sendDirectory("questions_question", { placement: path === "/questions" ? "results" : "detail", domain });
    return;
  }
  if (!link) return;
  const url = new URL(link.href);
  if (link.dataset.quick) {
    sendDirectory("questions_quick_" + link.dataset.quick, {
      placement: location.search ? "search" : "directory", domain,
      destination: url.origin === location.origin ? "tutorial" : "tool",
    });
    return;
  }
  const featured = link.dataset.featuredTerm;
  const keyword = link.hasAttribute("data-question-keyword");
  const destination = url.hostname.endsWith("wise-etf.com") || url.pathname.startsWith("/tools") ? "tool" :
    url.pathname.startsWith("/articles/") ? "tutorial" :
    url.pathname.startsWith("/platforms/") ? "platform" :
    url.pathname.startsWith("/questions/") || url.searchParams.has("term") ? "keyword" :
    url.pathname === "/questions" ? "category" : "other";
  const placement = featured ? "featured" : keyword ? "keywords" : path !== "/questions" ? "detail" :
    link.closest("details") || location.search ? "results" : "directory";
  sendDirectory("questions_" + (featured ? "featured" : keyword ? "keyword" : destination),
    { placement, destination, term: featured || "", domain: domain || url.searchParams.get("domain") || "" });
}

function perkClick(target: Element, path: string) {
  const control = target.closest<HTMLElement>("[data-perk-action]");
  if (control) {
    sendProduct(control, control.dataset.perkAction!);
    return;
  }
  const link = target.closest("a");
  if (path !== "/perk" || !link) return;
  const search = link.hasAttribute("data-perk-search");
  const url = new URL(link.href);
  if (url.pathname === path && url.hash) return;
  const placement = search ? "search" : link.closest("#featured-perks, [aria-labelledby=featured-perks]") ?
    "featured" : url.pathname.startsWith("/vip") ? "vip" : link.hasAttribute("data-category") ? "category" : "directory";
  sendDirectory(search ? "perk_search" : "perk_section", { placement, section: url.pathname.split("/")[2] || "" });
}

// Only inspect the visible card after a real input, never on mount, focus restoration or prefetched routes.
function watchCards(root: HTMLElement) {
  const seen = new Map<string, number>();
  let timer: number | undefined;
  function sample() {
    if (document.hidden || document.querySelector('[role="dialog"][aria-modal="true"],[data-state="open"][role="dialog"]')) return;
    for (const card of root.querySelectorAll<HTMLElement>('article[data-perk-product], [data-perk-product="east-west-bank"]')) {
      const key = card.dataset.perkProduct!;
      const now = Date.now(), start = seen.get(key) ?? priorExposure(location.pathname, key, now);
      if (start && start <= now && now - start < 1800000 && shanghaiDay(start) === shanghaiDay(now)) {
        seen.set(key, start);
        continue;
      }
      const rect = card.getBoundingClientRect();
      const top = Math.max(0, rect.top), bottom = Math.min(innerHeight, rect.bottom);
      if (rect.width <= 0 || rect.height <= 0 || bottom - top < Math.min(rect.height, innerHeight) / 2) continue;
      if (!card.contains(document.elementFromPoint(rect.left + rect.width / 2, (top + bottom) / 2))) continue;
      seen.set(key, now);
      sendProduct(card, "seen");
    }
  }
  function input(event: Event) {
    if (!event.isTrusted || document.hidden) return;
    clearTimeout(timer);
    timer = window.setTimeout(sample, 500);
  }
  const events = ["wheel","touchmove","keydown","pointerdown"];
  for (const type of events) root.addEventListener(type, input, { passive: true });
  return () => {
    clearTimeout(timer);
    for (const type of events) root.removeEventListener(type, input);
  };
}

export function DirectoryEvents({ area }: { area: "questions" | "perk" | "card" }) {
  const path = usePathname() ?? "";
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(`[data-directory="${area}"]`);
    if (!root) return;
    function click(e: MouseEvent) {
      if (!e.isTrusted || !(e.target instanceof Element) || e.button !== (e.type === "auxclick" ? 1 : 0)) return;
      try {
        if (area === "questions") questionClick(e.target, path);
        else perkClick(e.target, path);
      } catch { /* Do not interfere with clicks. */ }
    }
    // The payment-card comparison lives in a portal, the guide below the card list.
    const listener = area === "card" ? document.body : root;
    listener.addEventListener("click", click, true);
    listener.addEventListener("auxclick", click, true);
    const stop = area !== "questions" && path !== "/perk" ? watchCards(root) : undefined;
    return () => {
      listener.removeEventListener("click", click, true);
      listener.removeEventListener("auxclick", click, true);
      stop?.();
    };
  }, [area, path]);
  return null;
}
