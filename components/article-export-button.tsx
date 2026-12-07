"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import type { ExportMode } from "@/lib/article-export/render";
import { cn } from "@/lib/utils";

interface ArticleExportButtonProps {
  articleId: string; categoryId: string; uid: string; title: string; summary: string;
  date: string; readTime: number; categoryName: string; categoryEmoji: string; content: string;
}

export function ArticleExportButton({ articleId, categoryId, uid, title, summary, date, readTime, categoryName, content }: ArticleExportButtonProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ExportMode>("standard");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!open) return;
    let active = true;
    setExporting(true); setPreviewUrl(null); setCopied(false); setError("");
    import("@/lib/article-export/render").then(({ renderArticleCard }) => renderArticleCard({
      articleUrl: siteConfig.url(getArticleRoute({ id: articleId, categoryId })),
      title, summary, date, readTime, categoryName, content, mode,
    })).then(url => { if (active) setPreviewUrl(url); }).catch(() => {
      if (active) setError("图片生成失败，请检查网络后重试。");
    }).finally(() => { if (active) setExporting(false); });
    return () => { active = false; };
  }, [open, articleId, categoryId, uid, title, summary, date, readTime, categoryName, content, mode, retry]);

  function download() {
    if (!previewUrl) return;
    const anchor = document.createElement("a");
    anchor.download = `${title.slice(0, 45).replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "-")}-${mode === "standard" ? "正文节选" : "更多正文"}.png`;
    anchor.href = previewUrl; anchor.click();
  }
  async function copy() {
    if (!previewUrl || copying) return;
    setCopying(true); setError("");
    try {
      const binary = atob(previewUrl.split(",")[1]);
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      await navigator.clipboard.write([new ClipboardItem({ "image/png": new Blob([bytes], { type: "image/png" }) })]);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch { setError("当前浏览器无法复制图片，请使用“下载图片”，或长按图片保存。"); }
    finally { setCopying(false); }
  }

  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild>
      <button type="button" title="导出文章正文长图" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:text-amber-300">
        <Download className="h-3.5 w-3.5" />导出图片
      </button>
    </DialogTrigger>
    <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl border-slate-200 bg-white p-0 dark:border-slate-800 dark:bg-slate-950">
      <DialogHeader className="shrink-0 border-b border-slate-100 px-5 py-4 pr-12 text-left dark:border-slate-800">
        <DialogTitle className="text-base font-semibold text-slate-900 dark:text-white">导出正文长图</DialogTitle>
        <DialogDescription className="text-xs leading-5 text-slate-500 dark:text-slate-400">保留连贯正文，适合保存阅读与分享。</DialogDescription>
      </DialogHeader>
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 py-3">
        <div role="group" aria-label="图片排版" className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {([['standard', '适量正文'], ['extended', '更多正文']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={cn("rounded-md px-3 py-1.5 text-xs font-medium transition-colors", mode === value ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white")}>{label}</button>)}
        </div>
        <span className="text-xs text-slate-400">高清 PNG</span>
      </div>
      <div aria-busy={exporting} className="flex min-h-0 flex-1 justify-center overflow-y-auto bg-[#f2f1ee] px-5 py-5 dark:bg-[#171c25]">
        {/* The preview is a locally generated PNG data URL, with no network image to optimize. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {previewUrl ? <img src={previewUrl} alt={`${title} — ${mode === "standard" ? "正文节选" : "更多正文"}预览`} className="h-auto w-full max-w-[390px] self-start rounded-sm shadow-[0_8px_32px_rgba(20,30,45,0.10)]" /> : <div role="status" className="flex min-h-64 items-center gap-2 text-sm text-slate-500 dark:text-slate-400">{exporting ? <><Loader2 className="h-4 w-4 animate-spin" />正在排版…</> : <button type="button" onClick={() => setRetry(n => n + 1)} className="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-600">重新生成</button>}</div>}
      </div>
      <div className="shrink-0 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
        {error && <p role="alert" className="mb-3 text-xs leading-5 text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">正文节选 · 署名与二维码在底部</p>
          <div className="flex gap-2">
            <button type="button" disabled={!previewUrl || copying} onClick={() => void copy()} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200">{copying ? <Loader2 className="h-4 w-4 animate-spin" /> : copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "已复制" : "复制图片"}</button>
            <button type="button" disabled={!previewUrl} onClick={download} className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-950 px-4 text-xs font-medium text-white disabled:opacity-40 dark:bg-slate-100 dark:text-slate-950"><Download className="h-4 w-4" />下载图片</button>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
