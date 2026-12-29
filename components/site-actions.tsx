"use client";

import { useEffect } from "react";
import { moduleAction, validModule } from "@/lib/article-modules";
import { classifyLink, handoff, shanghaiDay, type ArticleAction } from "@/lib/site-actions";

// Counts are kept only in this tab's rendered article, without a visitor or read identifier.
type Reading = { article: string; date: string; modules: Set<string>; actions: Set<ArticleAction> };
let current: Reading | undefined;

export function ArticleReading({ id }: { id: string }) {
  useEffect(() => {
    let reading: Reading | undefined;
    function begin() {
      if (!reading && !document.hidden) current = reading = { article: id, date: shanghaiDay(Date.now()), modules: new Set(), actions: new Set() };
    }
    let sent = false;
    const submitted = new Set<ArticleAction>();
    function flush() {
      if (!reading || process.env.NEXT_PUBLIC_ARTICLE_COUNTS !== "1") return;
      const actions = Array.from(reading.actions).filter(a => !submitted.has(a));
      if (sent && !actions.length) return;
      const body = JSON.stringify({ article: id, date: reading.date, actions,
        read: !sent, engaged: submitted.size === 0 && actions.length > 0 });
      sent = true;
      for (const action of actions) submitted.add(action);
      void fetch("/api/internal/article-actions", {
        method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true,
        headers: { "Content-Type": "application/json" }, body,
      }).catch(() => {});
    }
    function visibility() { if (document.hidden) flush(); else begin(); }
    function finish() {
      if (!reading) return;
      flush();
      if (current === reading) current = undefined;
      reading = undefined;
    }
    // Defer the initial mount so React's development-only setup/cleanup is not a read.
    const frame = requestAnimationFrame(begin);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", finish);
    window.addEventListener("pageshow", begin);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", finish);
      window.removeEventListener("pageshow", begin);
      finish();
    };
  }, [id]);
  return null;
}

function record(element: Element, article: string, action: ArticleAction) {
  if (current?.article === article) current.actions.add(action);
  const placement = element.closest("[data-article-vip-footer],[data-article-recommendations],[data-article-bottom]") ?
    "footer" : element.closest("[data-reading-article]") ? "body" : "series";
  (window as Window & { a7s?: (n: string, p: Record<string,string>) => void }).a7s?.("article_" + action, { article, placement });
}

export function SiteActions() {
  useEffect(() => {
    function capture(e: Event) {
      try {
        if (!(e.target instanceof Element)) return;
        const article = e.target.closest<HTMLElement>("[data-source-article]")?.dataset.sourceArticle;
        if (e.type === "wise:article-copy") {
          if (article) record(e.target, article, "copy");
          return;
        }
        if (!e.isTrusted) return;
        const click = e.type === "click" || e.type === "auxclick";
        if (click && (!(e instanceof MouseEvent) || e.button !== (e.type === "auxclick" ? 1 : 0))) return;
        const detail = article && current?.article === article && e.target.closest("[data-reading-article]")
          ? moduleAction(e.target, e.type, e instanceof KeyboardEvent ? e.key : undefined) : undefined;
        const moduleHit = detail && article && validModule(detail[0], article, detail[1]);
        const link = click && e.target.closest<HTMLAnchorElement>("a[href]");
        if (link && !link.hasAttribute("download")) {
          const target = new URL(link.href);
          const tagged = handoff(target, location.pathname, article);
          if (tagged) {
            const original = link.getAttribute("href")!;
            link.href = tagged;
            window.setTimeout(() => { if (link.href === tagged) link.setAttribute("href", original); }, 0);
          }
          if (!article) return;
          const action = classifyLink(target, location.origin, location.pathname, link.hasAttribute("data-article-next"), link.relList.contains("sponsored") && (link.dataset.articleInvite === "register" || !!link.closest("[data-article-vip-footer]")));
          if (action) record(link, article, action);
          else if (link.dataset.articleInvite === "offer") record(link, article, "perk");
        }
        if (moduleHit && article && detail && current) {
          const [name, target] = detail;
          const key = name + ":" + target;
          if (current.modules.has(key)) return;
          current.modules.add(key);
          (window as Window & { a7s?: (n: string, p: Record<string,string>) => void }).a7s?.(name, { article, placement: "body", target });
        }
      } catch { /* Never interrupt the original link or clipboard interaction. */ }
    }
    const types = ["click", "auxclick", "change", "keydown", "wise:article-copy"];
    for (const type of types) document.addEventListener(type, capture, true);
    return () => { for (const type of types) document.removeEventListener(type, capture, true); };
  }, []);
  return null;
}
