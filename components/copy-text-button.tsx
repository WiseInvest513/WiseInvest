"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { trackExchangeCopy, type ExchangeAction } from "@/lib/exchange-events";
import { cn } from "@/lib/utils";

export function CopyTextButton({
  value,
  children,
  className,
  tracking,
}: {
  value: string;
  children?: React.ReactNode;
  className?: string;
  tracking?: ExchangeAction;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async event => {
        const button = event?.currentTarget;
        const trusted = event?.nativeEvent?.isTrusted;
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          setCopied(false);
          return;
        }
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
        if (trusted && button.closest("[data-reading-article]")) {
          button.dispatchEvent(new Event("wise:article-copy", { bubbles: true }));
        }
        if (tracking) trackExchangeCopy(tracking);
      }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-amber-800 dark:hover:bg-amber-950/30 dark:hover:text-amber-200",
        className
      )}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
      {copied ? "已复制" : (children ?? "复制")}
    </button>
  );
}
