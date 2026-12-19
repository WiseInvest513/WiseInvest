"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpRight, ChevronUp, Play } from "lucide-react";
import type { ArticleClip } from "@/lib/article-videos";

function timecode(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export function ArticleVideo({ clip }: { clip: ArticleClip }) {
  const [start, setStart] = useState<number | null>(null);
  const open = start !== null;
  const id = useId();
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (open) box.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  return (
    <section ref={box} data-article-video aria-label="本节视频"
      className="my-2 scroll-m-20 overflow-hidden rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] text-[var(--sample-ink)]">
      <div className="flex items-start gap-2 px-3 py-3 sm:items-center sm:gap-4 sm:px-4">
        <button type="button" aria-expanded={open} aria-controls={id}
          aria-label={`${open ? "收起视频" : "展开视频"} · ${clip.title}`}
          className="group flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--sample-link)] sm:items-center"
          onClick={() => setStart(open ? null : clip.start)}>
          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-[var(--sample-link)] text-[var(--sample-paper)] group-hover:opacity-85 sm:mt-0 sm:size-10">
            {open ? <ChevronUp size={21} aria-hidden /> : <Play size={16} fill="currentColor" className="ml-0.5" aria-hidden />}
          </span>
          <span className="min-w-0">
            <span className="block text-[15px] text-balance leading-6 font-semibold group-hover:text-[var(--sample-link)]">{clip.title}</span>
            <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-[13px] leading-5 text-[var(--sample-muted)]">
              <span className="hidden font-medium text-[var(--sample-link)] sm:inline">{open ? "收起视频" : "展开视频"}</span>
              <span className="whitespace-nowrap tabular-nums">{timecode(start ?? clip.start)}–{timecode(clip.end)}</span>
              <time className="whitespace-nowrap" dateTime={clip.date}>{clip.date.slice(0, 7)} 发布</time>
            </span>
          </span>
        </button>
        <a href={clip.href} target="_blank" rel="noopener noreferrer"
          aria-label={`在 YouTube 从 ${timecode(clip.start)} 打开原片（新窗口）`}
          className="inline-flex min-h-10 shrink-0 items-center gap-0.5 rounded text-[13px] font-medium text-[var(--sample-link)] hover:underline focus-visible:outline-2">
          原片<ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
      <div id={id} hidden={!open}>
        {open && <>
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-[var(--sample-line)] px-4 py-2 text-[14px] leading-6">
            <span>{clip.note}</span>
            {clip.start > 0 && (
              <button type="button" onClick={() => setStart(start ? 0 : clip.start)}
                className="min-h-9 rounded text-[13px] font-medium text-[var(--sample-link)] hover:underline focus-visible:outline-2">
                {start ? "跳转卡住？从头加载" : `回到片段 ${timecode(clip.start)}`}
              </button>
            )}
          </div>
          <iframe key={start} title={clip.title} className="block aspect-video min-h-[200px] w-full border-0 bg-black"
            src={`https://www.youtube.com/embed/${clip.youtubeId}?start=${start}&end=${clip.end}&playsinline=1&rel=0`}
            referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </>}
      </div>
    </section>
  );
}
