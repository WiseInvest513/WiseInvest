"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, History, MapPin } from "lucide-react";
import type { ReadingRecord, ReadingResume, ReadingSeries, SeriesVisit } from "@/lib/account-reading";
import { waitForAccountReadingWrites } from "@/lib/article-reading-progress-client";
import { accountSectionHref, type AccountPreviewData } from "./account-model";
import { getProfileReading, type ProfileArticle } from "./account-profile-reading";
import styles from "./account-profile-learning.module.css";

type ProgressState = {
  records: ReadingRecord[];
  visits: SeriesVisit[];
  resume?: ReadingResume | null;
  loading: boolean;
  error: string;
  loginRequired: boolean;
};

export function AccountProfileLearning({ catalog, articleIndex, basePath, preview, previewResume }: {
  catalog: ReadingSeries[];
  articleIndex: ProfileArticle[];
  basePath: string;
  preview?: AccountPreviewData;
  previewResume?: ReadingResume;
}) {
  const [state, setState] = useState<ProgressState>({
    records: preview?.records ?? [], visits: [], loading: !preview, error: "", loginRequired: false,
  });
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    setState(previous => ({ ...previous, loading: true, error: "", loginRequired: false }));
    async function load() {
      try {
        await waitForAccountReadingWrites();
        if (controller.signal.aborted) return;
        const response = await fetch("/api/account/reading-progress?view=resume", { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok || !data.ok) {
          setState(previous => ({ ...previous, loading: false,
            error: response.status === 401 ? "登录已失效，请重新登录。" : "暂时无法读取学习记录，请重试。",
            loginRequired: response.status === 401,
          }));
          return;
        }
        setState({
          records: data.records, visits: data.visits ?? [], resume: data.resume,
          loading: false, error: "", loginRequired: false,
        });
      } catch {
        if (!controller.signal.aborted) setState(previous => ({ ...previous, loading: false, error: "暂时无法读取学习记录，请重试。" }));
      }
    }
    void load();
    return () => controller.abort();
  }, [preview, reload]);

  useEffect(() => {
    if (preview) return;
    const refresh = () => setReload(value => value + 1);
    window.addEventListener("focus", refresh);
    window.addEventListener("wise-reading-progress-changed", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("wise-reading-progress-changed", refresh);
    };
  }, [preview]);

  const resume = preview ? previewResume : state.resume;
  const { currentSeries, lastArticle } = useMemo(
    () => getProfileReading(catalog, articleIndex, state.records, state.visits, resume),
    [catalog, articleIndex, state.records, state.visits, resume],
  );

  return (
    <section className={styles.panel} aria-labelledby="profile-learning-title" aria-busy={state.loading}>
      <header className={styles.header}>
        <h2 id="profile-learning-title"><span className={styles.headerIcon}><History size={17} aria-hidden="true" /></span>继续阅读</h2>
        <Link className={styles.textLink} href={accountSectionHref(basePath, "progress")}>学习进度<ArrowRight size={14} aria-hidden="true" /></Link>
      </header>
      {state.error ? (
        <div className={styles.status} role="alert">
          <p>{state.error}</p>
          {state.loginRequired
            ? <Link className={styles.textLink} href={`/login?callbackUrl=${encodeURIComponent(basePath)}`}>重新登录<ArrowRight size={14} aria-hidden="true" /></Link>
            : <button className={styles.retry} onClick={() => setReload(value => value + 1)}>重新加载</button>}
        </div>
      ) : state.loading ? (
        <div className={styles.status} role="status">正在读取学习记录…</div>
      ) : lastArticle ? (
        <>
          <div className={styles.location}>
            <div className={styles.article}>
              {lastArticle.cover ? (
                <Image className={styles.cover} src={lastArticle.cover} alt="" width={160} height={90} sizes="(max-width:480px) 110px, 136px" />
              ) : <div className={styles.coverFallback} aria-hidden="true"><BookOpen size={30} strokeWidth={1.55} /></div>}
              <div className={styles.locationText}>
                <p className={styles.eyebrow}><MapPin size={13} aria-hidden="true" />{lastArticle.heading ? "上次读到" : "最近阅读"}</p>
                <h3>{lastArticle.heading ?? lastArticle.title}</h3>
                {lastArticle.heading && <p className={styles.articleTitle}>{lastArticle.title}</p>}
              </div>
            </div>
            <Link className={styles.continueLink} href={lastArticle.href}>
              {lastArticle.heading ? "继续读这一节" : "继续阅读"}<ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {currentSeries && (
            <div className={styles.series}>
              <div className={styles.ring} role="progressbar"
                aria-label={`${currentSeries.title}，已读 ${currentSeries.done} / ${currentSeries.total} 篇`}
                aria-valuemin={0} aria-valuemax={currentSeries.total} aria-valuenow={currentSeries.done}>
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <circle className={styles.track} cx="32" cy="32" r="28" strokeWidth="4" fill="none" />
                  {currentSeries.done > 0 && <circle className={styles.fill} cx="32" cy="32" r="28" strokeWidth="4" fill="none" pathLength="100"
                    strokeDasharray={`${currentSeries.percent} 100`} transform="rotate(-90 32 32)" />}
                </svg>
                <span className={styles.ringLabel} aria-hidden="true"><strong>{currentSeries.done}</strong><small>/{currentSeries.total}</small></span>
              </div>
              <div className={styles.seriesText}>
                <Link href={currentSeries.href}>{currentSeries.title}</Link>
                <p>{currentSeries.complete ? "已读完现有章节" : `还剩 ${currentSeries.total - currentSeries.done} 篇 · 已读 / 总篇数`}</p>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className={styles.status}>
          <BookOpen size={25} aria-hidden="true" />
          <p>还没有系列学习记录</p>
          <Link className={styles.continueLink} href="/articles/series">浏览学习系列<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      )}
    </section>
  );
}
