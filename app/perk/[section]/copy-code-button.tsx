"use client";

import { sendProduct } from "@/lib/directory-events";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import styles from "./section-intro.module.css";

export function CopyCodeButton({ code, compact = false }: { code: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const trusted = event.nativeEvent.isTrusted;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        if (!document.execCommand("copy")) return;
      } catch { return; }
      finally { textarea.remove(); }
    }
    if (trusted) sendProduct(button, "copy");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      data-copied={copied}
      className={`shrink-0 ${styles.compactAction}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          <span className={compact ? "sr-only sm:not-sr-only" : undefined}>已复制</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span className={compact ? "sr-only sm:not-sr-only" : undefined}>复制</span>
        </>
      )}
    </button>
  );
}
