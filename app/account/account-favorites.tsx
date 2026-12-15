"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bookmark, BookOpen, ChartPie, ChevronLeft, ChevronRight, Compass, FolderOpen, Layers, Search, Trash2, X } from "lucide-react";
import { FAVORITES_PAGE_SIZE, type ReadingSeries, type SavedContent } from "@/lib/account-reading";
import type { LearningInsightArticle, LearningInsightCategory } from "@/lib/account-learning-insights";
import { distinctFavorites, favoriteKind, type FavoriteFilter, type FavoriteCounts, type InterestSummary } from "@/lib/account-interest-recommendations";
import { articleCategoryIcons } from "@/lib/article-icons";
import { LearningRecommendations, useAccountInterests } from "./account-learning-recommendations";
import { favoriteRecommendationsTitleId, type AccountPreviewData } from "./account-model";
import styles from "./account-favorites.module.css";

const types = [
  { id: "article", label: "文章", Icon: BookOpen },
  { id: "series", label: "系列", Icon: Layers },
  { id: "category", label: "分类", Icon: FolderOpen },
] as const;
const dateFormatter = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", year: "numeric" });
const percentFormatter = new Intl.NumberFormat("zh-CN", { style: "percent", maximumFractionDigits: 1 });
const date = (value: string | null) => value && Number.isFinite(Date.parse(value))
  ? dateFormatter.format(new Date(value)) : "日期未知";
const categoryArtwork: Record<string, string> = { etf: articleCategoryIcons.index, "us-stocks": articleCategoryIcons.domestic, crypto: articleCategoryIcons.crypto, "cross-border": articleCategoryIcons.bank, ai: articleCategoryIcons.ai };

async function readJson(url: string, signal: AbortSignal) {
  const response = await fetch(url, { cache: "no-store", signal });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(response.status === 401 ? "登录已失效，请重新登录。" : data.message || "暂时无法加载，请重试。");
  return data;
}

function FavoriteDistribution({ counts, active, onSelect }: { counts: FavoriteCounts; active: FavoriteFilter; onSelect: (type: FavoriteFilter) => void }) {
  const total = counts.article + counts.series + counts.category;
  const activeType = types.find(type => type.id === active);
  let offset = 0;
  return <section className={`${styles.panel} ${styles.distributionPanel}`} aria-labelledby="favorite-distribution-title">
    <h2 id="favorite-distribution-title" className={styles.panelTitle}><ChartPie size={17} aria-hidden="true" />收藏分布</h2>
    <div className={styles.distribution}>
      <div className={styles.ring}>
        <svg viewBox="0 0 110 110" role="group" aria-label="按收藏类型筛选">
          <circle cx="55" cy="55" r="43" fill="none" stroke="var(--sample-line)" strokeWidth="11" />
          {types.map(type => {
            const share = total ? counts[type.id] / total * 100 : 0;
            const start = offset; offset += share;
            if (!share) return null;
            return <circle key={type.id} className={styles.arc} data-kind={type.id} data-muted={active !== "all" && active !== type.id}
              cx="55" cy="55" r="43" fill="none" strokeWidth="11" pathLength="100"
              strokeDasharray={`${Math.max(.2, share - (share < 100 ? 1.3 : 0))} 100`} strokeDashoffset={-start} transform="rotate(-90 55 55)"
              role="button" tabIndex={0} aria-label={`筛选${type.label}收藏，${counts[type.id]} 项`} aria-pressed={active === type.id}
              onClick={() => onSelect(type.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(type.id); } }} />;
          })}
        </svg>
        <button className={styles.ringCenter} type="button" onClick={() => onSelect("all")} aria-label={`显示全部 ${total} 项收藏`}>
          <strong>{total}</strong><span>项收藏</span>
        </button>
      </div>
      <div className={styles.legend}>
        {types.map(({ id, label, Icon }) => <button key={id} type="button" data-kind={id} aria-label={`${label} ${counts[id]} 项`} aria-pressed={active === id} onClick={() => onSelect(id)}>
          <span className={styles.legendIcon}><Icon size={16} aria-hidden="true" /></span><span>{label}</span>
          <span className={styles.legendValues}><strong>{counts[id]} 项</strong><small>{percentFormatter.format(total ? counts[id] / total : 0)}</small></span>
        </button>)}
      </div>
    </div>
    <div className={styles.distributionSummary}>
      {activeType ? <><p>当前筛选<strong>{activeType.label}</strong></p><button type="button" onClick={() => onSelect("all")}>查看全部</button></>
        : <p>点击圆环或类型筛选收藏。</p>}
    </div>
    <p className={styles.footnote}>分布按全部收藏计算，检索和分页不会改变占比。</p>
  </section>;
}

function ReadingPreferences({ summary }: { summary: InterestSummary }) {
  const totalScore = summary.domains.reduce((total, domain) => total + domain.score, 0);
  const leading = summary.domains[0];
  const headline = {
    empty: "从感兴趣的主题开始",
    small: "继续积累学习记录",
    mixed: "近期关注多个学习主题",
    focused: leading ? `近期主要关注 ${leading.title}` : "近期学习主题更集中",
  }[summary.state];
  const takeaways = leading
    ? `${leading.title}占本期关注度的 ${percentFormatter.format(leading.score / totalScore)}，来自 ${leading.readCount} 篇已读和 ${leading.favoriteCount} 项收藏。`
    : "读完文章或收藏感兴趣的内容后，这里会汇总你的学习主题。";
  return <section className={`${styles.panel} ${styles.analysis}`} aria-labelledby="reading-preferences-title">
    <div className={styles.analysisHeading}>
      <h2 id="reading-preferences-title" className={styles.panelTitle}><span className={styles.headingIcon}><Compass size={21} aria-hidden="true" /></span>阅读与收藏偏好</h2>
      <span className={styles.period}>最近 30 天 <span>{date(summary.windowStart)} — {date(summary.windowEnd)}</span></span>
    </div>
    <div className={styles.analysisGrid}>
      <div className={styles.findings}>
        <dl className={styles.counts}>
          <div data-kind="article"><dt><BookOpen size={15} aria-hidden="true" />已读文章</dt><dd><strong>{summary.readCount}</strong> 篇</dd></div>
          <div data-kind="series"><dt><Bookmark size={15} aria-hidden="true" />计入收藏</dt><dd><strong>{summary.favoriteCount}</strong> 项</dd></div>
          <div data-kind="category"><dt><Layers size={15} aria-hidden="true" />涉及主题</dt><dd><strong>{summary.domains.length}</strong> 个</dd></div>
        </dl>
        <div className={styles.findingText} role="status">
          <h3>{headline}</h3>
          <p>{takeaways}</p>
          {summary.state === "mixed" ? <p>近 30 天的记录分布较散，可以从下方选一个主题继续。</p>
            : summary.state === "small" ? <p>目前有 {summary.signalCount} 项有效记录，累积到 3 项后再判断偏好。</p> : null}
        </div>
        <a className={styles.findingLink} href="#favorite-recommendations-title">选一个主题接着学 <ArrowRight size={15} aria-hidden="true" /></a>
      </div>
      <div className={styles.topicAnalysis}>
        <h3>主题关注度</h3>
        {leading ? <ul className={styles.preferenceList}>
          {summary.domains.map(domain => {
            const artwork = categoryArtwork[domain.id];
            const share = percentFormatter.format(domain.score / totalScore);
            return <li key={domain.id} data-domain={domain.id}>
              <div className={styles.topicHeading}>
                <Link href={domain.href}>
                  <span className={styles.topicIcon}>{artwork ? <Image src={artwork} width={22} height={22} alt="" /> : <Layers size={15} aria-hidden="true" />}</span>
                  {domain.title}
                </Link>
                <span className={styles.topicCount}>已读 {domain.readCount} · 收藏 {domain.favoriteCount}</span>
                <strong>{share}</strong>
              </div>
              <progress value={domain.score} max={totalScore} aria-label={`${domain.title}占本期关注度的 ${share}`} />
            </li>;
          })}
        </ul> : <p className={styles.analysisEmpty}>本期暂无主题记录。</p>}
      </div>
    </div>
    <details className={styles.method}><summary>如何得到这个结果</summary>
      <p>近 30 天每篇已读计 3 分，每项新增收藏计 1 分。同一篇文章既已读又收藏时，只计已读。系列、分类各算一项收藏。每个主题的占比是该主题得分除以所有主题的总分。</p>
      <p>至少有 3 项有效记录、领先主题占比达到 55%，且得分领先第二名至少 2 分时，才给出集中偏好。这些数据用于推荐学习内容。</p>
      {summary.deduplicatedFavorites > 0 && <p>其中 {summary.deduplicatedFavorites} 项文章收藏与近期已读重复，已按已读计算。</p>}
      {summary.unclassifiedFavorites > 0 && <p>另有 {summary.unclassifiedFavorites} 项近期收藏暂无法归入当前主题，未用于偏好判断。</p>}
    </details>
  </section>;
}

export function AccountFavorites({ catalog, articleIndex, categories, preview }: {
  catalog: ReadingSeries[]; articleIndex: LearningInsightArticle[]; categories: LearningInsightCategory[]; preview?: AccountPreviewData;
}) {
  const [previewItems, setPreviewItems] = useState(preview?.favorites ?? []);
  const [favorites, setFavorites] = useState<SavedContent[]>([]);
  const [type, setType] = useState<FavoriteFilter>("all");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [removed, setRemoved] = useState<SavedContent | null>(null);
  const [notice, setNotice] = useState("");
  const { summary, recommendations, error: insightError } = useAccountInterests({
    catalog, articleIndex, categories, preview, previewFavorites: previewItems, reload,
  });
  const recommendationFocused = useRef(false);
  useEffect(() => {
    if (recommendationFocused.current || loading || (!summary && !insightError)) return;
    if (new URLSearchParams(window.location.search).get("focus") !== "recommendations") return;
    const title = document.getElementById(favoriteRecommendationsTitleId);
    if (!title) return;
    recommendationFocused.current = true;
    title.scrollIntoView({ block: "start" });
    title.focus({ preventScroll: true });
  }, [loading, summary, insightError]);
  const previewMatches = useMemo(() => preview ? distinctFavorites(previewItems).filter(item =>
    (type === "all" || favoriteKind(item) === type) && item.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  ).sort((a, b) => (sort === "oldest" ? 1 : -1) * (a.favoritedAt ?? "").localeCompare(b.favoritedAt ?? "") || a.id.localeCompare(b.id)) : null, [preview, previewItems, search, sort, type]);
  const count = previewMatches?.length ?? total;
  const pages = Math.max(1, Math.ceil(count / FAVORITES_PAGE_SIZE));
  const activePage = Math.min(page, pages);
  const visible = previewMatches ? previewMatches.slice((activePage - 1) * FAVORITES_PAGE_SIZE, activePage * FAVORITES_PAGE_SIZE) : favorites;

  useEffect(() => { const timer = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 250); return () => clearTimeout(timer); }, [query]);
  useEffect(() => {
    if (preview) return;
    const controller = new AbortController();
    setLoading(true); setError("");
    const params = new URLSearchParams({ view: "favorites", type, page: String(page), q: search, sort });
    readJson(`/api/account/content-library?${params}`, controller.signal).then(data => {
      if (controller.signal.aborted) return;
      setFavorites(data.favorites); setTotal(data.total);
      if (page > Math.max(1, Math.ceil(data.total / FAVORITES_PAGE_SIZE))) setPage(Math.max(1, Math.ceil(data.total / FAVORITES_PAGE_SIZE)));
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [preview, type, page, search, sort, reload]);
  useEffect(() => {
    const refresh = () => setReload(value => value + 1);
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  function selectType(value: FavoriteFilter) { setType(value); setPage(1); }
  async function changeFavorite(item: SavedContent, add: boolean) {
    if (busy) return;
    if (preview) { setPreviewItems(current => add ? [item, ...current.filter(entry => entry.id !== item.id)] : current.filter(entry => entry.id !== item.id)); setRemoved(add ? null : item); setNotice(add ? "已恢复收藏" : "已取消收藏"); return; }
    setBusy(item.id); setNotice("");
    try {
      const response = await fetch("/api/content/activity", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventType: add ? "FAVORITE_ADD" : "FAVORITE_REMOVE", href: item.href, title: item.title, summary: item.summary }) });
      const data = await response.json();
      if (!response.ok || !data.ok || data.preview || data.favorited !== add) throw new Error(data.message || "收藏未修改成功，请重试。");
      setRemoved(add ? null : item); setNotice(add ? "已恢复收藏" : "已取消收藏"); setReload(value => value + 1);
    } catch (error) { setNotice(error instanceof Error ? error.message : "收藏未修改成功，请重试。"); }
    finally { setBusy(null); }
  }
  function cover(item: SavedContent) {
    if (item.cover) return item.cover;
    if (favoriteKind(item) === "category") {
      const domain = categories.find(category => category.id === item.category || category.topics.some(topic => topic.id === item.category));
      return domain ? categoryArtwork[domain.id] : undefined;
    }
    return undefined;
  }
  return <div className={styles.favorites}>
    {notice && <div className={styles.notice} role="status"><span>{notice}</span>{removed && <button disabled={Boolean(busy)} onClick={() => changeFavorite(removed, true)}>撤销取消收藏</button>}<button aria-label="关闭收藏提示" onClick={() => { setNotice(""); setRemoved(null); }}><X size={15} /></button></div>}
    {insightError ? <section className={styles.panel} role="alert"><p>{insightError}</p><button className={styles.retry} onClick={() => setReload(value => value + 1)}>重新加载概览</button></section>
      : summary ? <ReadingPreferences summary={summary} />
        : <section className={styles.panel}><p role="status">正在加载阅读与收藏偏好…</p></section>}
    <div className={styles.grid}>
      <section className={styles.panel} aria-labelledby="saved-content-title">
        <h2 className={styles.panelTitle} id="saved-content-title"><Bookmark size={17} aria-hidden="true" />收藏内容</h2>
        <div className={styles.filters} role="group" aria-label="收藏类型">
          <button type="button" aria-pressed={type === "all"} onClick={() => selectType("all")}>全部</button>
          {types.map(({ id, label, Icon }) => <button type="button" key={id} data-kind={id} aria-pressed={type === id} onClick={() => selectType(id)}><Icon size={14} aria-hidden="true" />{label}</button>)}
        </div>
        <div className={styles.toolbar}>
          <label className={styles.search}><Search size={16} aria-hidden="true" /><input type="search" aria-label="搜索收藏" placeholder="搜索文章、系列或分类" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <select aria-label="收藏排序" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="newest">最近收藏</option><option value="oldest">最早收藏</option></select>
        </div>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? <p className={styles.empty} role="status">正在加载收藏…</p> : error ? <div className={styles.empty} role="alert"><p>{error}</p><button onClick={() => setReload(value => value + 1)}>重新加载</button><Link href="/login?callbackUrl=%2Faccount%3Ftab%3Dfavorites">重新登录</Link></div>
            : !visible.length ? <div className={styles.empty}><BookOpen size={24} aria-hidden="true" /><h3>{search || type !== "all" ? "没有匹配的收藏" : "还没有收藏内容"}</h3><p>在文章、系列或分类页点击收藏，下次可以从这里继续。</p>{search || type !== "all" ? <button onClick={() => { setQuery(""); selectType("all"); }}>查看全部收藏</button> : <Link href="/articles">浏览文章中心 <ArrowRight size={14} /></Link>}</div>
              : <div className={styles.savedList}>{visible.map(item => {
                const kind = favoriteKind(item); const artwork = cover(item); const typeInfo = types.find(type => type.id === kind)!;
                return <article className={styles.savedRow} key={item.id} data-favorite-kind={kind}>
                  <Link className={styles.savedLink} href={item.href} data-list-lift="row">
                    {artwork ? <Image className={styles.cover} data-kind={kind} src={artwork} width={112} height={63} sizes="(max-width: 600px) 80px, 112px" alt="" /> : <span className={styles.coverFallback}><typeInfo.Icon size={24} aria-hidden="true" /></span>}
                    <div className={styles.savedCopy}><h3>{item.title}</h3>{item.summary && <p>{item.summary}</p>}<span className={styles.byline}><span className={styles.badge} data-kind={kind}>{typeInfo.label}</span><span>收藏于 {date(item.favoritedAt)}</span></span></div>
                  </Link>
                  <button className={styles.remove} aria-label={`取消收藏：${item.title}`} disabled={Boolean(busy)} onClick={() => changeFavorite(item, false)}><Trash2 size={15} aria-hidden="true" /></button>
                </article>;
              })}</div>}
        </div>
        {!error && !loading && count > 0 && <div className={styles.pagination}><span>共 {count} 项</span><div><button aria-label="上一页收藏" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}><ChevronLeft size={16} /></button><span>{activePage} / {pages}</span><button aria-label="下一页收藏" disabled={activePage === pages} onClick={() => setPage(activePage + 1)}><ChevronRight size={16} /></button></div></div>}
      </section>
      {summary ? <FavoriteDistribution counts={summary.distribution} active={type} onSelect={selectType} /> : null}
    </div>
    <LearningRecommendations summary={summary} recommendations={recommendations} titleId={favoriteRecommendationsTitleId} />
  </div>;
}
