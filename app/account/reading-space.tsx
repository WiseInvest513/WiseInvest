"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Globe2,
  Link2,
  ShieldCheck,
} from "lucide-react";
import {
  buildReadingSeries,
  type ConnectedSite,
  type ReadingRecord,
  type ReadingSeries,
  type SeriesVisit,
} from "@/lib/account-reading";
import type { LearningInsightArticle, LearningInsightCategory } from "@/lib/account-learning-insights";
import type { AccountPreviewData, AccountSection } from "./account-model";
import { LearningOverview, LearningProgress } from "./learning-overview";
import { AccountFavorites } from "./account-favorites";
import { LearningRecommendations, useAccountInterests } from "./account-learning-recommendations";
import styles from "./reading-space.module.css";

const scopeNames: Record<string, string> = {
  openid: "Wise ID 身份",
  profile: "昵称与头像",
  email: "邮箱与验证状态",
  "wise.membership": "会员等级",
};
const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(value))
    : "";
async function readJson(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { cache: "no-store", signal });
  const data = await response.json();
  if (!response.ok || !data.ok)
    throw new Error(
      response.status === 401
        ? "登录已失效，请重新登录。"
        : data.message || "暂时无法加载，请重试。",
    );
  return data;
}
function Empty({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Bookmark;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.empty}>
      <Icon size={30} strokeWidth={1.4} />
      <h3>{title}</h3>
      {children}
    </div>
  );
}
function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className={styles.error} role="alert">
      <p>{message}</p>
      <button onClick={retry}>重新加载</button>
      <Link href="/login?callbackUrl=%2Faccount">重新登录</Link>
    </div>
  );
}

export function ReadingSpace(props: Parameters<typeof ReadingWorkspace>[0]) {
  return props.tab === "favorites" ? <AccountFavorites {...props} /> : <ReadingWorkspace {...props} />;
}

function ReadingWorkspace({
  catalog, articleIndex, categories, tab, basePath, preview,
}: {
  catalog: ReadingSeries[];
  articleIndex: LearningInsightArticle[];
  categories: LearningInsightCategory[];
  tab: AccountSection;
  basePath: string;
  preview?: AccountPreviewData;
}) {
  const [records, setRecords] = useState<ReadingRecord[]>(preview?.records ?? []);
  const [visits, setVisits] = useState<SeriesVisit[]>([]);
  const [viewed, setViewed] = useState<SeriesVisit[]>(preview?.records ?? []);
  const [sites, setSites] = useState<ConnectedSite[]>(preview?.sites ?? []);
  const [progressError, setProgressError] = useState("");
  const [siteError, setSiteError] = useState("");
  const [loadingProgress, setLoadingProgress] = useState(!preview);
  const [loadingSites, setLoadingSites] = useState(!preview);
  const [reloadProgress, setReloadProgress] = useState(0);
  const [reloadSites, setReloadSites] = useState(0);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const interests = useAccountInterests({
    catalog, articleIndex, categories, preview, reload: reloadProgress, enabled: tab === "progress",
  });
  const series = useMemo(
    () => buildReadingSeries(catalog, records, visits),
    [catalog, records, visits],
  );
  const completed = series.filter((s) => s.complete).length;
  const visibleSeries = series.filter(
    (s) => filter === "all" || (filter === "done" ? s.complete : !s.complete),
  );
  useEffect(() => {
    if (preview || (tab !== "profile" && tab !== "progress")) return;
    const controller = new AbortController();
    setLoadingProgress(true);
    setProgressError("");
    readJson("/api/account/reading-progress", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setRecords(data.records);
          setVisits(data.visits ?? []);
          setViewed(data.viewed ?? []);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setProgressError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingProgress(false);
      });
    return () => controller.abort();
  }, [preview, tab, reloadProgress]);
  useEffect(() => {
    if (preview || tab !== "sites") return;
    const controller = new AbortController();
    setLoadingSites(true);
    setSiteError("");
    readJson("/api/account/sites", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setSites(data.sites);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setSiteError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingSites(false);
      });
    return () => controller.abort();
  }, [preview, tab, reloadSites]);
  useEffect(() => {
    const refresh = () => {
      setReloadProgress((n) => n + 1);
      setReloadSites((n) => n + 1);
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  async function toggleComplete(
    chapter: { id: string; href: string },
    complete: boolean,
  ) {
    if (busy) return;
    if (preview) {
      const now = new Date().toISOString();
      setRecords(current => {
        const previous = current.find(record => record.articleId === chapter.id);
        return [{
          articleId: chapter.id, href: chapter.href,
          seriesId: new URL(chapter.href, "https://www.wise-invest.org").searchParams.get("series") ?? previous?.seriesId ?? null,
          lastReadAt: now, completedAt: complete ? now : null,
        }, ...current.filter(record => record.articleId !== chapter.id)];
      });
      setNotice(complete ? "已标记为已读" : "已恢复为未读");
      return;
    }
    setBusy(chapter.id);
    setNotice("");
    try {
      const response = await fetch("/api/account/reading-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleId: chapter.id,
          href: chapter.href,
          action: complete ? "complete" : "uncomplete",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok)
        throw new Error(data.message || "进度未保存，请重试。");
      setRecords((current) => [
        data.record,
        ...current.filter((r) => r.articleId !== chapter.id),
      ]);
      if (data.record.seriesId)
        setVisits((current) => [
          data.record,
          ...current.filter((v) => v.seriesId !== data.record.seriesId),
        ]);
      window.dispatchEvent(
        new CustomEvent("wise-reading-progress-changed", {
          detail: data.record,
        }),
      );
      setNotice(complete ? "已标记为已读" : "已恢复为未读");
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "进度未保存，请重试。",
      );
    } finally {
      setBusy(null);
    }
  }
  if (tab === "progress") {
    return (
      <div className={styles.workspace}>
        {notice && <div className={styles.notice} role="status">
          <span>{notice}</span>
          <button type="button" aria-label="关闭提示" onClick={() => setNotice("")}>关闭</button>
        </div>}
        <LearningProgress records={records} visits={visits} viewed={viewed} categories={categories}
            articleIndex={articleIndex} series={series}
            progressStatus={loadingProgress
              ? <div className={styles.loading} role="status">正在加载阅读进度…</div>
              : progressError ? <LoadError message={progressError} retry={() => setReloadProgress(value => value + 1)} /> : null}
            recommendations={<LearningRecommendations summary={interests.summary}
              recommendations={interests.recommendations} titleId="progress-recommendations-title" />}
            seriesPanel={(
              <section aria-labelledby="learning-series">
                <div className={styles.sectionIntro}>
                  <h2 id="learning-series">系列学习进度</h2>
                  <p>从头读到文末可自动标记已读，也可以在下方手动调整。</p>
                </div>
                <div className={styles.filters} aria-label="系列阅读状态">
                  {[
                    { id: "all", label: `全部 ${series.length}` },
                    {
                      id: "reading",
                      label: `阅读中 ${series.length - completed}`,
                    },
                    { id: "done", label: `已读完 ${completed}` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      aria-pressed={filter === f.id}
                      className={filter === f.id ? styles.selectedFilter : ""}
                      onClick={() => setFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {!visibleSeries.length ? (
                  <Empty
                    icon={BookOpen}
                    title={
                      series.length
                        ? "这个状态下还没有系列"
                        : "你的学习路线，从第一篇开始"
                    }
                  >
                    <p>打开系列中的文章，这里会记录你读到的章节。</p>
                    <Link
                      href="/articles?view=series"
                      className={styles.outlineButton}
                    >
                      探索学习系列
                      <ArrowRight size={15} />
                    </Link>
                  </Empty>
                ) : (
                  <div className={styles.seriesList}>
                    {visibleSeries.map((s) => (
                      <article key={s.id} className={styles.seriesRow} data-list-lift="card">
                        <div className={styles.seriesTop}>
                          {s.cover && (
                            <Image src={s.cover} width={104} height={59} alt="" />
                          )}
                          <div>
                            <Link href={s.href}>
                              <h3>{s.title}</h3>
                            </Link>
                            <p>
                              {s.complete
                                ? "已经阅读完毕"
                                : `上次读到：${s.current.stage ? `${s.current.stage} · ` : ""}${s.current.title}`}
                            </p>
                          </div>
                          {s.complete && (
                            <CheckCircle2
                              size={20}
                              className={styles.completeIcon}
                            />
                          )}
                        </div>
                        <div className={styles.progressLine}>
                          <div
                            role="progressbar"
                            aria-label={`${s.title}已读进度`}
                            aria-valuenow={s.percent}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <span style={{ width: `${s.percent}%` }} />
                          </div>
                          <span>
                            已读 {s.done} / {s.total} 篇 · 还剩 {s.total - s.done} 篇
                          </span>
                        </div>
                        {s.description && <p className={styles.seriesOutcomes}>{s.description}</p>}
                        <div className={styles.seriesBottom}>
                          <span>
                            {s.planned
                              ? `按 ${s.total} 篇已发布内容计算，另有 ${s.planned} 篇筹备中`
                              : `最近阅读 ${date(s.lastReadAt)}`}
                          </span>
                          <Link
                            className={styles.textLink}
                            href={s.complete ? s.href : s.resumeHref}
                          >
                            {s.complete
                              ? "回顾本系列"
                              : `继续：${s.resume.title}`}
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                        <details className={styles.chapters}>
                          <summary>查看章节与已读状态</summary>
                          <ul>
                            {s.chapters.map((chapter) => {
                              const done = Boolean(
                                records.find((r) => r.articleId === chapter.id)
                                  ?.completedAt,
                              );
                              return (
                                <li key={chapter.id}>
                                  <Link href={chapter.href}>
                                    {done ? (
                                      <Check size={15} />
                                    ) : (
                                      <span className={styles.dot} />
                                    )}
                                    {chapter.title}
                                  </Link>
                                  <button
                                    disabled={Boolean(busy)}
                                    aria-label={`${done ? "取消" : "标记"}已读：${chapter.title}`}
                                    onClick={() => toggleComplete(chapter, !done)}
                                  >
                                    {done ? "已读 · 取消" : "标记为已读"}
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </details>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          />
      </div>
    );
  }

  return (
    <div className={styles.workspace}>
      {tab === "profile" && loadingProgress && <div className={styles.loading} role="status">正在加载学习进度…</div>}
      {tab === "profile" && progressError && <LoadError message={progressError} retry={() => setReloadProgress(value => value + 1)} />}
      {tab === "profile" && !loadingProgress && !progressError && (
        <LearningOverview records={records} visits={visits} categories={categories}
          articleIndex={articleIndex} series={series} basePath={basePath} />
      )}
      {tab !== "profile" && <section className={styles.panel}>
        {notice && (
          <div className={styles.notice} role="status">
            <span>{notice}</span>
            <button
              aria-label="关闭提示"
              onClick={() => {
                setNotice("");
              }}
            >
              关闭
            </button>
          </div>
        )}
        <div className={styles.panelBody}>
          {tab === "sites" && (
            <>
              <div className={styles.sectionIntro}>
                <h2>用 Wise ID 登录过的子站</h2>
                <p>
                  查看你曾授权登录的站点，以及最近一次登录时共享的资料范围。
                </p>
              </div>
              {loadingSites ? (
                <div className={styles.loading} role="status">
                  正在加载子站授权…
                </div>
              ) : siteError ? (
                <LoadError
                  message={siteError}
                  retry={() => setReloadSites((n) => n + 1)}
                />
              ) : !sites.length ? (
                <Empty icon={Link2} title="还没有子站授权记录">
                  <p>在子站选择 Wise ID 登录并完成授权后，记录会出现在这里。</p>
                  <Link href="/website" className={styles.outlineButton}>
                    了解旗下网站
                    <ArrowUpRight size={15} />
                  </Link>
                </Empty>
              ) : (
                <div className={styles.siteList}>
                  {sites.map((site) => (
                    <article key={site.id} className={styles.siteRow} data-list-lift="card">
                      <div className={styles.siteTop}>
                        <span className={styles.siteIcon}>
                          <Globe2 size={24} />
                        </span>
                        <div>
                          <h3>{site.name}</h3>
                          <p>
                            {site.origin
                              ? new URL(site.origin).hostname
                              : "站点入口暂不可用"}
                          </p>
                        </div>
                        <span
                          className={
                            site.enabled
                              ? styles.siteStatus
                              : styles.mutedStatus
                          }
                        >
                          {site.enabled ? "已授权登录" : "站点已停用"}
                        </span>
                      </div>
                      <dl className={styles.siteDates}>
                        <div>
                          <dt>最近登录</dt>
                          <dd>{date(site.lastLoginAt)}</dd>
                        </div>
                        <div>
                          <dt>首次记录</dt>
                          <dd>{date(site.firstLoginAt)}</dd>
                        </div>
                      </dl>
                      <details className={styles.chapters}>
                        <summary>查看共享资料范围</summary>
                        <ul>
                          {site.scopes.map((scope) => (
                            <li key={scope}>
                              <span>
                                <ShieldCheck size={14} />
                                {scopeNames[scope] ?? scope}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </details>
                      {site.origin && site.enabled && (
                        <a
                          href={site.origin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.textLink}
                        >
                          前往子站
                          <ArrowUpRight size={15} />
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
              <aside className={styles.siteNote}>
                <ShieldCheck size={18} />
                <div>
                  <strong>授权记录与子站数据分开管理</strong>
                  <p>
                    这里展示已成功完成的 Wise ID
                    登录，不代表当前在线。持仓、交易等资料，请前往对应子站查看。
                  </p>
                  <p>
                    如需退出子站，请前往该站操作。主站退出登录不会自动退出所有子站。
                  </p>
                </div>
              </aside>
            </>
          )}
        </div>
      </section>}
    </div>
  );
}
