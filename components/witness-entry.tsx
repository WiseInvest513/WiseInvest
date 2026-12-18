"use client";

import { useEffect } from "react";
import { ArrowRight, MapPin } from "lucide-react";

const sections = [["locator", "网点查询"], ["banks", "银行对比"], ["process", "申请流程"], ["faq", "常见问题"], ["contact", "咨询"]];

export function WitnessSectionLinks({ className }: { className: string }) {
  useEffect(() => {
    // The browser can try the fragment before the streamed sections exist.
    // Leave history restoration and an existing scroll position untouched.
    const id = window.location.hash.slice(1);
    if (!sections.some(([name]) => name === id) || window.scrollY !== 0) return;
    const [navigation] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navigation?.type !== "back_forward") document.getElementById(id)?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <nav className={className} aria-label="见证开户指南">
      {sections.map(([id, label]) => <a key={id} href={"#" + id}>{label}</a>)}
    </nav>
  );
}

const openingGuides = new Set([
  "huifeng-register", "hsbc-account", "zhongying-register", "jianhang", "zhongan-register", "zhongan-intro",
  "tianxing-register", "xianggangmayi-register", "huili", "pingan", "hk-bank-comparison",
  "bank-account-preparation", "jianzheng", "wise-witness-guide",
]);

export function WitnessEntry({ articleId }: { articleId?: string }) {
  if (articleId && !openingGuides.has(articleId)) return null;
  const guide = articleId === "jianzheng" || articleId === "wise-witness-guide";
  return (
    <a href="/witness" data-reading-chrome="" data-witness-entry=""
      className="my-4 flex items-center gap-3 rounded-xl border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] px-4 py-3 text-sm leading-6 text-[var(--sample-blue-ink)] hover:underline">
      <MapPin size={18} className="shrink-0" aria-hidden />
      <span className="flex-1">
        <strong>{guide ? "准备预约见证开户？" : "暂时不便赴港？"}</strong>
        {guide ? "按城市查内地网点，先核对哪家支行受理你的申请。" : "查看五家银行的内地见证开户路径，向指定网点核实申请资格。"}
      </span>
      <ArrowRight size={16} className="shrink-0" aria-hidden />
    </a>
  );
}
