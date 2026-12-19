import catalog from "./video-catalog.json";

// 简单 UID（取视频 id hash 前8位）
export function genVideoUid(id: number): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const h = id * 2654435761;
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars[Math.abs(h >> (i * 4)) % chars.length];
  }
  return result;
}

// Numeric IDs are permanent. They are never derived from playlist order.
export type Video = (typeof catalog)[number] & { youtubeLink: string };

export const videoData: Video[] = catalog.map(item => ({
  ...item,
  youtubeLink: `https://www.youtube.com/watch?v=${item.youtubeId}`,
}));

// Keep previously shared pages without advertising an unavailable player.
export const archivedVideos = [
  { id: 8, youtubeId: "bRWxDaZepJQ", title: "币安 Alpha 交易量操作演示" },
];
export const videoRoutes = [...videoData, ...archivedVideos];
