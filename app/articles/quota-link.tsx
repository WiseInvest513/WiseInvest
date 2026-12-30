import { ArrowUpRight, CalendarDays } from "lucide-react";
import { getTicksHref } from "@/lib/home-journeys";
import type { ChapterExtra } from "@/lib/article-renderer";

const anchors: Record<string, { heading: string; after: string; nasdaq?: boolean }> = {
  "etf-premium-nav": {
    heading: "一、限购状态怎么看？先核对份额和渠道",
    after: "同一个基金可能有不同份额",
  },
  "nasdaq-investment-guide": {
    heading: "先检查标的、限购和总费用",
    after: "这条路不是低级版本",
    nasdaq: true,
  },
};

export function quotaLink(articleId: string): ChapterExtra | undefined {
  const anchor = anchors[articleId];
  if (!anchor) return;
  const { heading, after, nasdaq } = anchor;
  const href = getTicksHref("/today/qdii-limits" + (nasdaq ? "?index=nasdaq" : "?history=changes&change=resume"));
  return {
    heading, after,
    content: (
      <aside data-reading-chrome className="my-4" aria-label="WiseTicks 额度查询">
        <a href={href} target="_blank" rel="noopener noreferrer"
          className="group flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 hover:border-blue-400 dark:border-blue-900 dark:bg-blue-950/30">
          <CalendarDays size={20} aria-hidden className="shrink-0 text-blue-700 dark:text-blue-300" />
          <span className="flex-1">
            <strong className="block text-base text-slate-900 dark:text-white">
              {nasdaq ? "纳指 100 基金今天能申购多少？" : "哪些 QDII 基金恢复了申购？"}
            </strong>
            <span className="mt-1 block text-sm leading-6 text-slate-600 dark:text-slate-300">
              按基金代码查代销额度、快照日期和最近变化，再核对基金公告。
            </span>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 group-hover:underline dark:text-blue-300">
              去 WiseTicks 查额度 <ArrowUpRight size={16} aria-hidden />
            </span>
          </span>
        </a>
      </aside>
    ),
  };
}
