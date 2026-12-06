"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  clearSeriesProgress,
  getSeriesProgressSnapshot,
  isSeriesProgressDisabled,
  readSeriesProgressIds,
  setSeriesProgressDisabled,
  type SeriesProgressSnapshot,
} from "@/lib/article-series-progress";
import type { ArticleSeries } from "@/lib/article-library";
import type { SeriesReadingState } from "@/lib/article-series";
import styles from "./series-reader.module.css";
import { fetchAccountReadingProgress } from "@/lib/article-reading-progress-client";
import type { ReadingRecord } from "@/lib/account-reading";

export function getReadableSeriesArticleIds(
  series: Pick<ArticleSeries, "existingArticleId">,
  reading: Pick<SeriesReadingState, "chapters" | "existingHref">,
) {
  const ids = reading.chapters
    .filter(chapter => chapter.href && chapter.articleId)
    .map(chapter => chapter.articleId as string);
  if (series.existingArticleId && reading.existingHref && !ids.includes(series.existingArticleId)) {
    ids.unshift(series.existingArticleId);
  }
  return ids;
}

export function useReadableSeriesProgress(
  series: Pick<ArticleSeries, "kind" | "existingArticleId">,
  reading: Pick<SeriesReadingState, "chapters" | "existingHref">,
  articleId?: string,
  markCurrent = true,
) {
  const chapterKey = reading.chapters.map(chapter => `${chapter.articleId ?? ""}:${chapter.href ? "1" : "0"}`).join("|");
  const readableArticleIds = useMemo(
    () => getReadableSeriesArticleIds(series, reading),
    // chapterKey captures published chapter identity without depending on fresh array references.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series.existingArticleId, series.kind, reading.existingHref, chapterKey],
  );
  return useSeriesProgress({
    readableArticleIds,
    currentArticleId: articleId,
    unit: series.kind === "topic" ? "篇" : "课",
    markCurrent: markCurrent && Boolean(articleId),
  });
}


function browserStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function useSeriesProgress(options: {
  readableArticleIds: readonly string[];
  currentArticleId?: string;
  unit?: "课" | "篇";
  markCurrent?: boolean;
}) {
  const { readableArticleIds, currentArticleId, unit = "课" } = options;
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [disabled, setDisabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      fetchAccountReadingProgress().then(records => {
        if (!active) return;
        setAccount(records !== null);
        setDisabled(records === null && isSeriesProgressDisabled(browserStorage()));
        setReadIds(records ? new Set(records.filter(r => r.completedAt).map(r => r.articleId)) : readSeriesProgressIds(browserStorage()));
        setReady(true);
      }).catch(() => { if (active) { setReadIds(new Set()); setReady(true); } });
    };
    const changed = (event: Event) => {
      const record = (event as CustomEvent<ReadingRecord | undefined>).detail;
      if (record) {
        setAccount(true); setDisabled(false);
        setReadIds(current => { const next = new Set(current); if (record.completedAt) next.add(record.articleId); else next.delete(record.articleId); return next; });
      } else refresh();
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("wise-reading-progress-changed", changed);
    return () => { active = false; window.removeEventListener("focus", refresh); window.removeEventListener("storage", refresh); window.removeEventListener("wise-reading-progress-changed", changed); };
  }, []);

  const snapshot = useMemo(
    () => getSeriesProgressSnapshot(readableArticleIds, readIds, currentArticleId, unit),
    [readableArticleIds, readIds, currentArticleId, unit],
  );

  const clear = useCallback(() => {
    clearSeriesProgress(browserStorage());
    setReadIds(new Set());
    window.dispatchEvent(new CustomEvent("wise-reading-progress-changed"));
  }, []);

  const toggleDisabled = useCallback(() => {
    const storage = browserStorage();
    const next = !disabled;
    setSeriesProgressDisabled(next, storage);
    setDisabled(next);
    if (next) {
      clearSeriesProgress(storage);
      setReadIds(new Set());
    } else {
      setReadIds(readSeriesProgressIds(storage));
    }
    window.dispatchEvent(new CustomEvent("wise-reading-progress-changed"));
  }, [disabled]);

  const isRead = useCallback((articleId?: string) => Boolean(articleId && readIds.has(articleId)), [readIds]);

  return { snapshot, ready, disabled, isRead, clear: account ? undefined : clear, toggleDisabled: account ? undefined : toggleDisabled };
}

export function SeriesProgressPanel({
  snapshot,
  ready,
  disabled,
  onClear,
  onToggleDisabled,
  compact = false,
}: {
  snapshot: SeriesProgressSnapshot;
  ready?: boolean;
  disabled?: boolean;
  onClear?: () => void;
  onToggleDisabled?: () => void;
  compact?: boolean;
}) {
  if (!ready) {
    return (
      <div className={compact ? styles.progressCompact : styles.progressPanel} aria-hidden="true">
        <div className={styles.progressTrack}><span style={{ width: "0%" }} /></div>
        <p className={styles.progressLabel}>学习进度加载中</p>
      </div>
    );
  }

  if (disabled) {
    return (
      <div className={compact ? styles.progressCompact : styles.progressPanel}>
        <p className={styles.progressLabel}>本机进度已关闭</p>
        {onToggleDisabled && (
          <button type="button" className={styles.progressAction} onClick={onToggleDisabled}>
            重新开启
          </button>
        )}
      </div>
    );
  }

  if (snapshot.total === 0) return null;

  return (
    <div className={compact ? styles.progressCompact : styles.progressPanel} aria-label="系列学习进度">
      <div className={styles.progressMeta}>
        <p className={styles.progressLabel}>{snapshot.label}</p>
        <span className={styles.progressPercent}>{snapshot.percent}%</span>
      </div>
      <div className={styles.progressTrack} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={snapshot.percent} aria-label={`已读 ${snapshot.readCount} / ${snapshot.total}`}>
        <span style={{ width: `${snapshot.percent}%` }} />
      </div>
      {!compact && (onClear || onToggleDisabled) && (
        <div className={styles.progressActions}>
          {onClear && snapshot.readCount > 0 && (
            <button type="button" className={styles.progressAction} onClick={onClear}>
              清除本机进度
            </button>
          )}
          {onToggleDisabled && (
            <button type="button" className={styles.progressAction} onClick={onToggleDisabled}>
              关闭本机进度
            </button>
          )}
        </div>
      )}
    </div>
  );
}
