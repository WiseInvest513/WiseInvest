"use client";

import styles from "./video-library.module.css";

import { allCategories, categoryEmoji, VideoPlayer, useVideoSelection } from "@/app/videos/video-player";
import { videoData } from "@/lib/public-videos";
import { ChevronDown, ChevronRight, Search, Play, Calendar, Youtube } from "lucide-react";
import { cn } from "@/lib/utils";

export default function VideoContentPage() {
  const { selectedVideo, selectedVideoId, archived, selectVideo, searchQuery, setSearchQuery,
    videosByCategory, isCategoryOpen, toggleCategory } = useVideoSelection("/videos");

  return (
    <div className={styles.page}>
      <div className={styles.shell}>

        {/* ══ LEFT SIDEBAR ═══════════════════════════════ */}
        <aside className={styles.directory} data-site-panel>
          <div className="px-5 pt-6 pb-4">
            <h1 className={styles.heading}><span data-site-tile data-sample-tone="red"><Youtube aria-hidden /></span>视频内容</h1>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索视频..."
                aria-label="搜索视频"
                className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-transparent transition-all"
              />
            </div>
          </div>
          <div className="mx-5 h-px bg-slate-100 dark:bg-slate-800" />
          <nav className="flex-1 overflow-y-auto py-3 scrollbar-hide">
            {videosByCategory.size === 0 && (
              <p role="status" className="px-5 py-3 text-sm text-slate-600 dark:text-slate-300">没有匹配的视频，换个关键词试试。</p>
            )}
            {allCategories.map(cat => {
              const videos = videosByCategory.get(cat);
              if (!videos) return null;
              const isOpen = isCategoryOpen(cat);
              const hasSelected = videos.some(v => v.id === selectedVideoId);
              return (
                <div key={cat} className="mb-0.5">
                  <button
                    onClick={() => toggleCategory(cat)}
                    aria-expanded={isOpen}
                    className={cn(
                      "w-full flex items-center gap-3 px-5 py-2.5 text-sm font-medium transition-colors",
                      hasSelected
                        ? "text-blue-700 dark:text-blue-400"
                        : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    )}
                    data-list-lift="row"
                  >
                    <span className="text-base leading-none">{categoryEmoji[cat]}</span>
                    <span className="flex-1 text-left">{cat}</span>
                    <span className={cn(
                      "text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded-full",
                      hasSelected
                        ? "bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                    )}>{videos.length}</span>
                    <span className="text-slate-400 dark:text-slate-600">
                      {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="mb-1">
                      {videos.map(video => {
                        const isActive = selectedVideoId === video.id;
                        return (
                          <button
                            key={video.id}
                            onClick={() => selectVideo(video)}
                            aria-pressed={isActive}
                            className={cn(
                              "w-full text-left px-5 pl-[3.25rem] py-2.5 text-sm transition-all duration-150 relative",
                              isActive
                                ? "text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/15 font-medium"
                                : "text-slate-500 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            )}
                            data-list-lift="row"
                          >
                            {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-[var(--sample-blue-signal)] rounded-r-full" />}
                            <span className="line-clamp-2 text-balance leading-snug">{video.title}</span>
                            <span className="flex items-center gap-1 mt-1 text-[11px] text-slate-400 dark:text-slate-600">
                              <Calendar className="w-2.5 h-2.5" />{video.date}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* ══ CENTER: VIDEO PLAYER ════════════════════════ */}
        <section className={styles.content} data-site-panel aria-label="视频播放器">
          {archived ? (
            <VideoPlayer video={archived} />
          ) : selectedVideo ? (
            <div className="flex flex-col">
              <VideoPlayer video={selectedVideo} />
              {/* Info */}
              <div className="mt-5 px-1">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  {selectedVideo.category.split(",").map((cat, i) => (
                    <span key={i} className="text-xs px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-medium">
                      {categoryEmoji[cat.trim()]} {cat.trim()}
                    </span>
                  ))}
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />{selectedVideo.date}
                  </span>
                </div>
                <h2 className="text-balance text-xl font-bold text-slate-900 dark:text-white leading-snug">
                  <a className="hover:underline" href={selectedVideo.youtubeLink} target="_blank" rel="noopener noreferrer" title="在 YouTube 打开">
                    {selectedVideo.title}
                  </a>
                </h2>
              </div>
            </div>
          ) : (
            // 空屏
            <div className="flex flex-col items-center justify-center px-2 py-8 sm:px-8 sm:py-14">
              <div className="mb-4" data-site-tile data-sample-tone="red">
                <Youtube aria-hidden />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2 tracking-tight">选择一个视频开始观看</h2>
              <p className="text-sm text-slate-400 dark:text-slate-500 max-w-sm text-center leading-relaxed mb-10">
                按分类浏览或搜索视频，选择后可在此播放。
              </p>
              {/* 最新视频预览 */}
              <div className="grid grid-cols-1 gap-3 w-full max-w-2xl sm:grid-cols-2">
                {videoData.slice(0, 4).map(video => (
                  <button
                    key={video.id}
                    onClick={() => selectVideo(video)}
                    className={cn(styles.entry, "group p-4")}
                    data-site-panel
                    data-list-lift="card"
                  >
                    <div className="w-8 h-8 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center mb-3">
                      <Play className="w-4 h-4 text-red-500" fill="currentColor" />
                    </div>
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors leading-snug mb-2">
                      {video.title}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />{video.date}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ══ RIGHT SIDEBAR ══════════════════════════════ */}
        <aside className={styles.details} data-site-panel>
          <div className="px-5 pt-6 pb-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-900 dark:text-slate-100">相关信息</p>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-8 scrollbar-hide">
            {selectedVideo ? (
              <div className="space-y-5">
                {/* 分类 */}
                <div>
                  <p className="text-xs text-slate-400 mb-2">分类</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedVideo.category.split(",").map((cat, i) => (
                      <span key={i} className="text-xs px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50">
                        {categoryEmoji[cat.trim()]} {cat.trim()}
                      </span>
                    ))}
                  </div>
                </div>
                {/* 发布日期 */}
                <div>
                  <p className="text-xs text-slate-400 mb-1">发布日期</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />{selectedVideo.date}
                  </p>
                </div>
                {/* 同分类其他视频 */}
                <div>
                  <p className="text-xs text-slate-400 mb-2">同类视频</p>
                  <div className="space-y-2">
                    {videoData
                      .filter(v => v.id !== selectedVideo.id && v.category.split(",").some(c => selectedVideo.category.split(",").includes(c)))
                      .slice(0, 5)
                      .map(v => (
                        <button
                          key={v.id}
                          onClick={() => selectVideo(v)}
                          className="w-full text-left group"
                          data-list-lift="row"
                        >
                          <div className="flex gap-2 items-start">
                            <div className="w-5 h-5 rounded bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0 mt-0.5">
                              <Play className="w-2.5 h-2.5 text-red-500" fill="currentColor" />
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-2 leading-snug transition-colors">
                              {v.title}
                            </p>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic leading-relaxed pt-2">
                选择视频后显示相关信息
              </p>
            )}
          </div>
        </aside>

      </div>
    </div>
  );
}
