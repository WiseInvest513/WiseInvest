"use client";

import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { archivedVideos, genVideoUid, videoData, type Video } from "@/lib/public-videos";

export const allCategories = ["赚钱", "投资", "虚拟 U 卡", "出入金", "alpha", "港卡", "美股", "券商", "AI", "手机卡"];

export const categoryEmoji: Record<string, string> = {
  "赚钱": "💰", "投资": "📈", "虚拟 U 卡": "💳", "出入金": "🏦",
  "alpha": "⚡", "港卡": "🌐", "美股": "🗽", "券商": "🏛️",
  "AI": "🤖", "手机卡": "📱",
};

export function useVideoSelection(base: "/videos" | "/practice/video-content") {
  const [searchQuery, setQuery] = useState("");
  const [openCategories, setOpenCategories] = useState(() => new Set<string>(base === "/videos" ? [] : allCategories));
  const path = usePathname() ?? base;
  const uid = path.startsWith(base + "/") ? path.slice(base.length + 1) : "";
  const selectedVideo = videoData.find(v => genVideoUid(v.id) === uid);
  const archived = archivedVideos.find(v => genVideoUid(v.id) === uid);
  const selectVideo = (video: Video) => {
    const next = base + "/" + genVideoUid(video.id);
    if (next !== path) window.history.pushState(null, "", next);
  };
  const selectedVideoId = selectedVideo?.id;

  const filteredVideos = useMemo(() => {
    if (!searchQuery.trim()) return videoData;
    const q = searchQuery.trim().toLowerCase();
    return videoData.filter(v => (v.title + " " + v.category).toLowerCase().includes(q));
  }, [searchQuery]);

  const videosByCategory = useMemo(() => {
    const map = new Map<string, Video[]>();
    allCategories.forEach(cat => {
      const videos = filteredVideos.filter(v => v.category.split(",").map(c => c.trim()).includes(cat));
      if (videos.length > 0) map.set(cat, videos);
    });
    return map;
  }, [filteredVideos]);

  const [collapsedResults, setCollapsedResults] = useState<Set<string>>(new Set());
  const toggleCategory = (cat: string) => {
    const toggle = searchQuery.trim() ? setCollapsedResults : setOpenCategories;
    toggle(prev => {
      const n = new Set(prev);
      n.has(cat) ? n.delete(cat) : n.add(cat);
      return n;
    });
  };

  function setSearchQuery(value: string) {
    setQuery(value);
    setCollapsedResults(new Set());
  }
  function isCategoryOpen(cat: string) {
    return searchQuery.trim() ? !collapsedResults.has(cat) : openCategories.has(cat);
  }
  return { selectedVideo, selectedVideoId, archived, selectVideo, searchQuery, setSearchQuery,
    videosByCategory, isCategoryOpen, toggleCategory };
}

export function VideoPlayer({ video }: { video: Video | (typeof archivedVideos)[number] }) {
  if (!("youtubeLink" in video)) {
    return (
      <div className="flex flex-col justify-center gap-3 p-5 sm:p-8" data-archived-video>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{video.title}</h2>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          这条视频暂时无法在 YouTube 观看。你可以在视频目录里搜索其他教程。
        </p>
      </div>
    );
  }
  return (
    <iframe
      key={video.youtubeId}
      src={`https://www.youtube.com/embed/${video.youtubeId}`}
      title={video.title}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      className="aspect-video w-full rounded-2xl border-0 bg-black shadow-xl"
    />
  );
}
