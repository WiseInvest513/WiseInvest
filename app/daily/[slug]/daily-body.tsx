"use client";

import { extractToc, renderMarkdown } from "@/lib/article-renderer";
import reading from "../../articles/article-reading.module.css";

export function DailyBody({ text, prefix = "" }: { text: string; prefix?: string }) {
  const toc = extractToc(text).map(item => ({ ...item, id: prefix + item.id }));
  return <div data-reading-body className={reading.body}>{renderMarkdown(text, toc)}</div>;
}
