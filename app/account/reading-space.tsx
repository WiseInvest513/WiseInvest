"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  Link2,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import {
  buildReadingSeries,
  FAVORITES_PAGE_SIZE,
  type ConnectedSite,
  type ReadingRecord,
  type ReadingSeries,
  type SavedContent,
  type SeriesVisit,
} from "@/lib/account-reading";
import styles from "./reading-space.module.css";

type Tab = "favorites" | "progress" | "sites";
const tabs = [
  { id: "favorites", label: "我的收藏", icon: Bookmark },
  { id: "progress", label: "阅读进度", icon: BookOpen },
  { id: "sites", label: "子站授权", icon: Link2 },
] as const;
const categoryNames: Record<string, string> = {
  bank: "银行开户",
  broker: "证券账户",
  crypto: "加密资产",
  index: "指数投资",
  strategy: "投资学习",
  offers: "限时福利",
  vcard: "支付卡",
  domestic: "境内投资",
  simcard: "通讯",
  ai: "AI 工具",
  series: "系列教程",
};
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

export function ReadingSpace({
  catalog,
  articleIndex,
}: {
  catalog: ReadingSeries[];
  articleIndex: { id: string; title: string; href: string }[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const tab: Tab =
    params?.get("tab") === "progress"
      ? "progress"
      : params?.get("tab") === "sites"
        ? "sites"
        : "favorites";
  const [favorites, setFavorites] = useState<SavedContent[]>([]);
  const [favoriteCount, setFavoriteCount] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [favoriteError, setFavoriteError] = useState("");
  const [loadingFavorites, setLoadingFavorites] = useState(true);
  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [visits, setVisits] = useState<SeriesVisit[]>([]);
  const [sites, setSites] = useState<ConnectedSite[]>([]);
  const [progressError, setProgressError] = useState("");
  const [siteError, setSiteError] = useState("");
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [loadingSites, setLoadingSites] = useState(true);
  const [reloadFavorites, setReloadFavorites] = useState(0);
  const [reloadProgress, setReloadProgress] = useState(0);
  const [reloadSites, setReloadSites] = useState(0);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [removed, setRemoved] = useState<SavedContent | null>(null);
  const series = useMemo(
    () => buildReadingSeries(catalog, records, visits),
    [catalog, records, visits],
  );
  const completed = series.filter((s) => s.complete).length;
  const visibleSeries = series.filter(
    (s) => filter === "all" || (filter === "done" ? s.complete : !s.complete),
  );
  const latest = records[0];
  const latestArticle =
    latest && articleIndex.find((a) => a.id === latest.articleId);
  const pages = Math.max(1, Math.ceil(total / FAVORITES_PAGE_SIZE));

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    const controller = new AbortController();
    setLoadingFavorites(true);
    setFavoriteError("");
    const searchParams = new URLSearchParams({
      view: "favorites",
      page: String(page),
      q: search,
      sort,
    });
    readJson(`/api/account/content-library?${searchParams}`, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setFavorites(data.favorites);
        setTotal(data.total);
        setFavoriteCount(data.count);
        if (page > Math.max(1, Math.ceil(data.total / FAVORITES_PAGE_SIZE)))
          setPage(Math.max(1, Math.ceil(data.total / FAVORITES_PAGE_SIZE)));
      })
      .catch((error) => {
        if (!controller.signal.aborted) setFavoriteError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingFavorites(false);
      });
    return () => controller.abort();
  }, [page, search, sort, reloadFavorites]);
  useEffect(() => {
    const controller = new AbortController();
    setLoadingProgress(true);
    setProgressError("");
    readJson("/api/account/reading-progress", controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setRecords(data.records);
          setVisits(data.visits ?? []);
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setProgressError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingProgress(false);
      });
    return () => controller.abort();
  }, [reloadProgress]);
  useEffect(() => {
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
  }, [reloadSites]);
  useEffect(() => {
    const refresh = () => {
      setReloadProgress((n) => n + 1);
      setReloadFavorites((n) => n + 1);
      setReloadSites((n) => n + 1);
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  function selectTab(next: Tab) {
    const p = new URLSearchParams(params ?? undefined);
    p.set("tab", next);
    router.replace(`/account?${p}`, { scroll: false });
  }
  async function favoriteAction(item: SavedContent, add: boolean) {
    if (busy) return;
    setBusy(item.id);
    setNotice("");
    try {
      const response = await fetch("/api/content/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: add ? "FAVORITE_ADD" : "FAVORITE_REMOVE",
          href: item.href,
          title: item.title,
          summary: item.summary,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok)
        throw new Error(data.message || "收藏未修改成功，请重试。");
      setRemoved(add ? null : item);
      setNotice(add ? "已恢复收藏" : "已取消收藏");
      setReloadFavorites((n) => n + 1);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "操作失败，请重试。");
    } finally {
      setBusy(null);
    }
  }
  async function toggleComplete(
    chapter: { id: string; href: string },
    complete: boolean,
  ) {
    if (busy) return;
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
  const counts = {
    favorites: favoriteCount,
    progress: loadingProgress || progressError ? null : series.length,
    sites: loadingSites || siteError ? null : sites.length,
  };
  return (
    <div className={styles.workspace}>
      <section className={styles.resume} aria-label="继续阅读">
        <BookOpen size={23} strokeWidth={1.5} />
        <div>
          <strong>
            {latestArticle ? "继续上次阅读" : "下一次阅读，从这里开始"}
          </strong>
          <p>
            {latestArticle?.title ??
              "在文章中收藏内容、标记已读，建立自己的学习记录。"}
          </p>
        </div>
        <Link
          className={styles.primaryButton}
          href={latestArticle ? latest.href : "/articles"}
        >
          {latestArticle ? "继续阅读" : "浏览文章"}
          <ArrowRight size={16} />
        </Link>
      </section>
      <section className={styles.panel}>
        <div role="tablist" aria-label="阅读空间" className={styles.tabs}>
          {tabs.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              className={tab === id ? styles.activeTab : ""}
              onClick={() => selectTab(id)}
              onKeyDown={(event) => {
                const next =
                  event.key === "ArrowRight"
                    ? (index + 1) % tabs.length
                    : event.key === "ArrowLeft"
                      ? (index + tabs.length - 1) % tabs.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? tabs.length - 1
                          : null;
                if (next !== null) {
                  event.preventDefault();
                  selectTab(tabs[next].id);
                  document.getElementById(`tab-${tabs[next].id}`)?.focus();
                }
              }}
            >
              <Icon size={18} />
              <span>{label}</span>
              <small>{counts[id] ?? "—"}</small>
            </button>
          ))}
        </div>
        {notice && (
          <div className={styles.notice} role="status">
            {notice}
            {removed && (
              <button
                disabled={Boolean(busy)}
                onClick={() => favoriteAction(removed, true)}
              >
                撤销取消收藏
              </button>
            )}
            <button
              aria-label="关闭提示"
              onClick={() => {
                setNotice("");
                setRemoved(null);
              }}
            >
              关闭
            </button>
          </div>
        )}
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className={styles.panelBody}
          tabIndex={0}
        >
          {tab === "favorites" && (
            <>
              <div className={styles.toolbar}>
                <label className={styles.search}>
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜索收藏的标题"
                    aria-label="搜索收藏的标题"
                    type="search"
                  />
                </label>
                <select
                  aria-label="收藏排序"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="newest">最近收藏</option>
                  <option value="oldest">最早收藏</option>
                </select>
              </div>
              {loadingFavorites ? (
                <div className={styles.loading} role="status">
                  正在加载收藏…
                </div>
              ) : favoriteError ? (
                <LoadError
                  message={favoriteError}
                  retry={() => setReloadFavorites((n) => n + 1)}
                />
              ) : !favorites.length ? (
                <Empty
                  icon={Bookmark}
                  title={
                    search ? "没有找到匹配的收藏" : "把值得再读的文章留在这里"
                  }
                >
                  <p>
                    {search
                      ? "换个关键词试试，或清空搜索查看全部收藏。"
                      : "阅读文章时点击「收藏」，下次就能从这里快速找到。"}
                  </p>
                  {search ? (
                    <button
                      className={styles.outlineButton}
                      onClick={() => setQuery("")}
                    >
                      清空搜索
                    </button>
                  ) : (
                    <Link href="/articles" className={styles.outlineButton}>
                      去找一篇好文章
                      <ArrowRight size={15} />
                    </Link>
                  )}
                </Empty>
              ) : (
                <>
                  <div className={styles.savedList}>
                    {favorites.map((item, index) => (
                      <article key={item.id} className={styles.savedRow}>
                        <Link href={item.href} className={styles.savedLink}>
                          {item.cover ? (
                            <Image
                              className={styles.cover}
                              src={item.cover}
                              width={152}
                              height={81}
                              alt=""
                              sizes="(max-width: 560px) 88px, 152px"
                              priority={index === 0}
                            />
                          ) : (
                            <span className={styles.coverFallback}>
                              <BookOpen size={25} />
                            </span>
                          )}
                          <div className={styles.savedCopy}>
                            <h2>{item.title}</h2>
                            <p>{item.summary}</p>
                            <span>
                              {categoryNames[item.category] ??
                                (item.contentType === "ARTICLE"
                                  ? "学习文章"
                                  : "学习路线")}
                              <i>·</i>收藏于 {date(item.favoritedAt)}
                            </span>
                          </div>
                        </Link>
                        <button
                          className={styles.remove}
                          disabled={Boolean(busy)}
                          aria-label={`取消收藏：${item.title}`}
                          onClick={() => favoriteAction(item, false)}
                        >
                          <Trash2 size={16} />
                          <span>移除</span>
                        </button>
                      </article>
                    ))}
                  </div>
                  <div className={styles.pagination}>
                    <span>共 {total} 条收藏</span>
                    <div>
                      <button
                        aria-label="上一页收藏"
                        disabled={page === 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span>
                        {page} / {pages}
                      </span>
                      <button
                        aria-label="下一页收藏"
                        disabled={page >= pages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
          {tab === "progress" && (
            <>
              <div className={styles.sectionIntro}>
                <h2>我的系列阅读</h2>
                <p>
                  读完后点击「标记为已读」。打开过的文章会保留阅读位置，不自动算作完成。
                </p>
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
              {loadingProgress ? (
                <div className={styles.loading} role="status">
                  正在加载阅读进度…
                </div>
              ) : progressError ? (
                <LoadError
                  message={progressError}
                  retry={() => setReloadProgress((n) => n + 1)}
                />
              ) : !visibleSeries.length ? (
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
                    <article key={s.id} className={styles.seriesRow}>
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
                          {s.done} / {s.total} 篇 · {s.percent}%
                        </span>
                      </div>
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
              {!loadingProgress && !progressError && records.length > 0 && (
                <section className={styles.recent}>
                  <h3>
                    <Clock3 size={16} />
                    最近读过
                  </h3>
                  {records.slice(0, 6).map((record) => {
                    const article = articleIndex.find(
                      (a) => a.id === record.articleId,
                    );
                    return article ? (
                      <Link key={record.articleId} href={record.href}>
                        <span>{article.title}</span>
                        <small>
                          {record.completedAt ? "已读完" : "继续阅读"}
                          <ArrowRight size={13} />
                        </small>
                      </Link>
                    ) : null;
                  })}
                </section>
              )}
            </>
          )}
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
                    <article key={site.id} className={styles.siteRow}>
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
      </section>
      {tab === "favorites" && series.length > 0 && !progressError && (
        <section className={styles.quickProgress}>
          <h2>
            <BookOpen size={17} />
            我的系列阅读
            <button onClick={() => selectTab("progress")}>
              查看全部
              <ArrowRight size={14} />
            </button>
          </h2>
          {series.slice(0, 2).map((s) => (
            <Link key={s.id} href={s.complete ? s.href : s.resumeHref}>
              <span>{s.title}</span>
              <small>
                {s.complete ? "已经阅读完毕" : `${s.done} / ${s.total} 篇已读`}
              </small>
              <ArrowRight size={14} />
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
