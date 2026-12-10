"use client";
import type { ReadingRecord } from "@/lib/account-reading";
import { readNavSession } from "@/lib/auth/nav-session-client";

// Coalesce the reader's desktop/mobile subscriptions without persisting account data.
let pending: Promise<ReadingRecord[] | null> | null = null;
export function fetchAccountReadingProgress(): Promise<ReadingRecord[] | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (pending) return pending;
  pending = readNavSession()
    .then(async (session) => {
      if (!session) return null;
      const response = await fetch("/api/account/reading-progress", {
        cache: "no-store",
      });
      if (response.status === 401) return null;
      const data = await response.json();
      if (!response.ok || !data.ok)
        throw new Error(data.message || "阅读进度暂时无法加载。");
      return data.records;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

let pendingWrite: Promise<ReadingRecord> | null = null;

export async function waitForAccountReadingWrites() {
  await pendingWrite?.catch(() => {});
}

export function saveAccountReadingProgress(
  articleId: string,
  action: "visit" | "complete" | "uncomplete",
  href = `${window.location.pathname}${window.location.search}`,
) {
  const send = async () => {
    const response = await fetch("/api/account/reading-progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId, action, href }),
      keepalive: true,
    });
    const data = await response.json();
    if (!response.ok || !data.ok)
      throw new Error(data.message || "进度未保存，请重试。");
    if (action !== "visit")
      window.dispatchEvent(
        new CustomEvent("wise-reading-progress-changed", { detail: data.record }),
      );
    return data.record as ReadingRecord;
  };
  // Even when the next write is for a different article, keep the user's read order.
  const previous = pendingWrite;
  const write = (previous ? previous.then(send, send) : send()).finally(() => {
    if (pendingWrite === write) pendingWrite = null;
  });
  pendingWrite = write;
  return write;
}
