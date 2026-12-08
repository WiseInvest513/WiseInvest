"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { cn } from "@/lib/utils";

type ArticleShareButtonProps = {
  href: string;
  className?: string;
};

/** Copy the canonical article URL. Previously shared /s/ links remain valid. */
export function ArticleShareButton({ href, className }: ArticleShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const copyArticleLink = async () => {
    const articleUrl = siteConfig.url(href);

    try {
      await navigator.clipboard.writeText(articleUrl);
    } catch {
      const input = document.createElement("textarea");
      input.value = articleUrl;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      input.remove();
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={() => void copyArticleLink()}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-black text-slate-500 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-amber-800 dark:hover:bg-amber-950/30 dark:hover:text-amber-200",
        className
      )}
      aria-label="复制文章链接"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Share2 className="h-4 w-4" />}
      {copied ? "已复制" : "分享"}
    </button>
  );
}
