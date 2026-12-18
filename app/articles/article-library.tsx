"use client";
import { ContentPlans } from "./content-plans";
import { getPublicPlans } from "@/lib/content-plans";

import { useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, Layers2, MessagesSquare, NotebookPen, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { LearningLinks } from "@/components/learning-links";
import { useLearningLinks } from "@/components/use-learning-links";
import type { LearningLink } from "@/lib/learning-links";
import type { ArticleListItem } from "@/lib/articles";
import { categories, subcategories } from "@/lib/articles-data";
import { getArticleRoute } from "@/lib/article-routes";
import { articleDomains, getTaxonomyNode, getDomainForNode, getDomainTopics, getCategoryHref, getCategoryRelatedArticles, getArticleTaxonomy } from "@/lib/article-taxonomy";
import { articleCategoryIcons } from "@/lib/article-icons";
import { getCategoryGuide } from "@/lib/article-category-guides";
import { articleLibraryIcons as libraryArtwork } from "@/lib/article-icons";
import { getSeriesArticleHref, getSeriesReadingState } from "@/lib/article-series";
import { articleSeries, getRecommendedArticles, searchArticleSeries, type ArticleSeries } from "@/lib/article-library";
import { filterArticleLibrary, getSeriesAvailability, type ArticleLibraryFilters, type ArticleLibrarySort } from "@/lib/article-library-filters";
import { getTopicLearning } from "@/lib/topic-learning";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { ArticleCard } from "@/components/article-card";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { ArticleLibraryGlyph } from "./article-library-glyph";
import { getArticlePreviewTone } from "./article-preview-palette";
import { SavedContentFavoriteButton } from "./saved-content-favorite-button";
import styles from "./article-library.module.css";

export type ArticleLibraryView = "recommended" | "series" | "all";

const learningIcons = [SlidersHorizontal, CheckCircle2, RefreshCw];
const indexLearningPath = articleSeries.find(series => series.id === "nasdaq-investing");
const featuredPathIds = ["nasdaq-investing", "us-stock-zero-to-one", "crypto-basics"];
const featuredPathDomains: Record<string, string> = {
  "nasdaq-investing": "etf",
  "us-stock-zero-to-one": "us-stocks",
  "crypto-basics": "crypto",
};
const categoryNames = Object.fromEntries(categories.map(category => [category.id, category.name]));
const libraryIntroductions = {
  recommended: "查阅 ETF、美股、加密资产、跨境投资和 AI 工具的研究与教程。可以按主题查找，也可以跟着系列顺序学习。",
  series: "从 ETF 与指数投资、美股账户准备、加密入门，到跨境资金与 AI 工具，将已发表文章按学习目标组织成系列。系列有自己的阶段和阅读顺序，可以跨分类复用同一篇教程。",
  all: "查阅 ETF、美股、加密、跨境投资和 AI 工具五个板块的全部文章，并按关键词、分类与阅读时长筛选。限时福利、网站指南和延伸阅读作为辅助资料保留。",
};

interface ArticleLibraryProps {
  articles: ArticleListItem[];
  view: ArticleLibraryView;
  categoryId?: string;
  taxonomyId?: string;
  subcategoryId?: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  showSearch?: boolean;
  filterTopic?: string;
  sortOrder?: ArticleLibrarySort;
  onFiltersChange?: (next: ArticleLibraryFilters) => void;
}

function articleHref(article: Pick<ArticleListItem, "id" | "categoryId">) {
  return getArticleRoute(article);
}

function SeriesTile({ series, availability, priority }: {
  series: ArticleSeries;
  availability: ReturnType<typeof getSeriesAvailability>;
  priority: boolean;
}) {
  const { readableCount, chapterCount, hasExisting } = availability;
  const existingOnly = hasExisting && chapterCount === 0;
  const plannedCount = getPublicPlans({ seriesId: series.id }).length;
  const meta = [series.stages?.length ? `${series.stages.length} 个阶段` : "", readableCount ? `${readableCount} 篇可读` : "暂未发布", plannedCount ? `${plannedCount} 项待补充` : ""].filter(Boolean).join(" · ");
  const domainId = featuredPathDomains[series.id];
  const domain = domainId ? getTaxonomyNode(domainId) : undefined;
  const status = existingOnly ? "综合教程已可读" : series.kind === "path" ? "学习路线" : readableCount ? "持续更新" : "筹备中";
  const label = domain?.title ?? (series.kind === "topic" ? "专题" : "系列教程");
  return (
    <Link href={`/articles/series/${series.id}`} className={styles.seriesTile} data-series={series.id} data-kind={series.kind} data-sample-tone={getArticlePreviewTone(domainId)} aria-label={`进入${series.title}`}>
      <span className={styles.featuredRouteHeading}>
        <ArticleLibraryGlyph src={series.artwork} />
        <span>{label}</span>
        <span className={styles.seriesStatus} data-published={readableCount > 0}>{status}</span>
      </span>
      <span className={styles.seriesVisual}>
        <Image src={series.cardArtwork ?? series.artwork} alt="" fill priority={priority} sizes="(min-width: 1700px) 410px, (min-width: 1280px) 350px, (min-width: 768px) 400px, calc(100vw - 44px)" className={styles.seriesArtwork} />
      </span>
      <span className={styles.seriesCopy}>
        <span className={styles.seriesTitle}>{series.title}</span>
        <span className={styles.seriesDescription}>{series.description}</span>
      </span>
      <span className={styles.seriesFooter}>
        <span className={styles.seriesMeta}><Layers2 size={13} aria-hidden="true" />{meta}</span>
        <span className={styles.seriesAction}>{existingOnly ? "查看教程" : readableCount ? "开始阅读" : "查看规划"}<ArrowUpRight aria-hidden="true" size={17} strokeWidth={1.5} /></span>
      </span>
    </Link>
  );
}

export function SearchableArticleLibrary(props: ArticleLibraryProps) {
  return <ArticleLibrary {...props} {...useLearningLinks(props.searchQuery)} />;
}

export function ArticleLibrary({ articles, view, categoryId, taxonomyId, subcategoryId, searchQuery, onSearchChange, showSearch = true, filterTopic = "", sortOrder = "", onFiltersChange, links = [], pending = false }: ArticleLibraryProps & { links?: LearningLink[]; pending?: boolean }) {
  const searchInput = useRef<HTMLInputElement | null>(null);
  const taxonomyNode = getTaxonomyNode(taxonomyId);
  const taxonomyDomain = taxonomyNode ? getDomainForNode(taxonomyNode.id) : undefined;
  const category = taxonomyNode ? { id: taxonomyNode.id, name: taxonomyNode.title } : categories.find(item => item.id === categoryId);
  const related = taxonomyNode ? getCategoryRelatedArticles(articles, taxonomyNode.id).filter(article => !subcategoryId || article.subcategoryId === subcategoryId) : [];
  const subcategory = subcategories.find(item => item.id === subcategoryId && (taxonomyNode || item.categoryId === categoryId));
  const query = searchQuery.trim().toLowerCase();
  const isSearching = query.length > 0;
  const topicLearning = !isSearching && !subcategoryId && !filterTopic && !sortOrder
    ? getTopicLearning(taxonomyNode?.id)
    : undefined;
  const isHome = view === "recommended" && !category && !isSearching;
  const guide = !taxonomyNode && !isSearching ? getCategoryGuide(categoryId, subcategory?.id) : undefined;
  const headingArtwork = !isSearching && !category ? libraryArtwork[view] : undefined;
  const headingGlyph = isSearching ? libraryArtwork.all : headingArtwork;
  const availableIds = useMemo(() => new Set(articles.map(article => article.id)), [articles]);
  const series = useMemo(() => {
    const matches = isSearching ? searchArticleSeries(query) : articleSeries;
    const topicArticles = new Set(filterArticleLibrary(articles, { topic: filterTopic }).map(article => article.id));
    return [...matches].filter(item => !isSearching || !filterTopic || getSeriesAvailability(item, topicArticles).readableCount > 0)
      .sort((a, b) => Number(b.kind === "path") - Number(a.kind === "path"));
  }, [articles, isSearching, query, filterTopic]);
  const readableSeries = series.filter(item => getSeriesAvailability(item, availableIds).readableCount > 0);
  const plannedSeries = series.filter(item => getSeriesAvailability(item, availableIds).readableCount === 0);
  const featuredSeries = featuredPathIds.flatMap(id => {
    const item = readableSeries.find(series => series.id === id);
    return item ? [item] : [];
  });
  const recommended = useMemo(() => getRecommendedArticles(articles), [articles]);
  const latest = useMemo(() => filterArticleLibrary(articles, { sort: "newest" }).slice(0, 4), [articles]);
  const indexReading = (categoryId === "index" || taxonomyNode?.id === "etf") && !isSearching && indexLearningPath
    ? getSeriesReadingState(indexLearningPath, articles) : undefined;
  const hasCategory = Boolean(category);
  const results = useMemo(() => filterArticleLibrary(articles, {
    query, topic: isSearching || !hasCategory ? filterTopic : "", categoryId, taxonomyId, subcategoryId,
    linkedArticleIds: links.flatMap(link => link.articleId ? [link.articleId] : []),
    sort: sortOrder || (view === "all" && !hasCategory && !isSearching ? "newest" : ""), categoryNames,
    defaultOrder: (categoryId === "index" || taxonomyNode?.id === "etf") ? indexLearningPath?.chapters.flatMap(chapter => chapter.articleId ? [chapter.articleId] : [])
      : (categoryId === "crypto" || taxonomyId === "crypto") ? ["crypto-first-steps", "crypto-buying-platforms", "crypto-c2c-funding", "crypto-spot-futures", "crypto-transfer-basics", "biance-guide", "okx-guide"] : undefined,
  }), [articles, categoryId, hasCategory, taxonomyId, taxonomyNode?.id, subcategoryId, query, isSearching, filterTopic, sortOrder, view, links]);
  const title = isSearching ? "搜索结果" : category ? subcategory?.name ?? category.name : view === "series" ? "系列内容" : view === "all" ? "全部文章" : "文章中心";
  const relatedLinks = isSearching && !filterTopic ? links.filter(link => link.kind !== "guide") : [];
  const searchSummary = [
    results.length > 0 && `${results.length} 篇文章`,
    series.length > 0 && `${series.length} 个系列`,
    relatedLinks.some(link => link.kind === "question") && "相关问答",
    relatedLinks.some(link => link.kind === "story") && "市场手记",
    relatedLinks.some(link => link.kind === "day") && "市场日历",
  ].filter(Boolean).join("、");
  const description = isHome ? "找到你需要的内容，也可以从一个系列开始。"
    : isSearching ? (searchSummary ? "找到 " + searchSummary : pending ? "正在查找相关内容…" : "试试股票代码、公司名或指标名称。")
    : view === "series" && !category ? "教程与专题集中阅读，按自己的问题选择内容。"
    : `${results.length} 篇文章，按自己的需要选择阅读。`;
  const showSeries = isHome || (view === "series" && !category) || (isSearching && series.length > 0);
  const showIntroductionVip = view === "all" && !category && !isSearching;
  const showArticles = isHome || isSearching || view !== "series" || Boolean(category);
  const showFilters = showArticles && !isHome;
  const showTopicFilter = showFilters && (isSearching || !category);
  const hasFilters = Boolean((showTopicFilter && filterTopic) || sortOrder || isSearching);
  const clearSearch = () => {
    onSearchChange("");
    searchInput.current?.focus({ preventScroll: true });
  };
  const clearFilters = () => {
    onFiltersChange?.({ topic: "", sort: "" });
    onSearchChange("");
  };
  const introduction = (
    <p className={styles.categoryDescription} data-library-introduction>
      <span className={styles.introEmoji} aria-hidden="true">📚</span>
      <span>{libraryIntroductions[view]}</span>
    </p>
  );

  return (
    <div className={styles.library} data-library-home={isHome || undefined}>
      {taxonomyNode && !isSearching && <nav aria-label="分类路径" className={styles.taxonomyBreadcrumb}>
        <Link href="/articles">文章中心</Link><span aria-hidden="true">/</span>
        {taxonomyDomain && taxonomyDomain.id !== taxonomyNode.id ? <><Link href={getCategoryHref(taxonomyDomain.id)}>{taxonomyDomain.title}</Link><span aria-hidden="true">/</span></> : null}
        <span>{taxonomyNode.title}</span>
        {topicLearning && <Link href={topicLearning.href} className={styles.topicLearningLink} prefetch={false}>
          {topicLearning.label}<ArrowRight size={14} aria-hidden="true" />
        </Link>}
      </nav>}
      <header className={`${styles.pageHeader} ${!isHome && (guide || headingGlyph || (taxonomyNode && !isSearching)) ? styles.categoryHeader : ""}`} data-library-search={isSearching || undefined}>
        {isHome ? <h1 className="sr-only">{title}</h1> : taxonomyNode && !isSearching ? <div className={styles.categoryIntro}>
          <div className={styles.categoryIdentity} data-sample-tone={getArticlePreviewTone(taxonomyDomain?.id)}>
            {taxonomyDomain && <ArticleLibraryGlyph src={articleCategoryIcons[taxonomyDomain.iconKey as keyof typeof articleCategoryIcons]} size="page" />}
            <div>
              <p className={styles.categoryEyebrow}>{taxonomyDomain?.id === taxonomyNode.id ? "领域分类" : taxonomyDomain?.title}</p>
              <div className={styles.categoryTitleRow}>
                <h1 className={styles.categoryTitle}>{taxonomyNode.title}</h1>
                {(!("standalonePage" in taxonomyNode) || taxonomyNode.standalonePage) && (
                  <SavedContentFavoriteButton key={taxonomyNode.entryPath} href={taxonomyNode.entryPath} title={taxonomyNode.title} summary={taxonomyNode.description}
                    label="分类" className={styles.categoryFavorite} errorClassName={styles.categoryFavoriteError} />
                )}
              </div>
              <p className={styles.categoryTagline}>{results.length} 篇文章 · 按问题查找，也可以从系列开始学习</p>
            </div>
          </div>
          <div className={styles.libraryIntroduction} data-with-vip>
            <p className={styles.categoryDescription}><span className={styles.introEmoji} aria-hidden="true">📚</span><span>{taxonomyNode.description}</span></p>
            <VipBenefitsCard compact source="category" className={styles.introductionVip} />
          </div>
        </div> : guide ? <div className={styles.categoryIntro}>
          <div className={styles.categoryIdentity} data-sample-tone={getArticlePreviewTone(categoryId)}>
            <ArticleLibraryGlyph src={guide.artwork} size="page" />
            <div>
              <p className={styles.categoryEyebrow}>{guide.group} <span aria-hidden="true">/</span> {guide.label}</p>
              <h1 className={styles.categoryTitle}>{title}</h1>
              <p className={styles.categoryTagline}>{guide.tagline}</p>
            </div>
          </div>
          <p className={styles.categoryDescription}>
            <span className={styles.introEmoji} aria-hidden="true">📚</span>
            <span>{guide.description}</span>
          </p>
        </div> : <div className={headingGlyph ? styles.categoryIntro : undefined}>
          <div className={headingGlyph ? styles.libraryIdentity : undefined} data-sample-tone="blue">
            {headingGlyph && <ArticleLibraryGlyph src={headingGlyph} size="page" />}
            <div>
              <h1 className={styles.pageTitle}>{title}</h1>
              <p className={styles.pageDescription} aria-live="polite">{description}</p>
            </div>
          </div>
          {headingArtwork && <div className={styles.libraryIntroduction} data-with-vip={showIntroductionVip || undefined}>
            {introduction}
            {showIntroductionVip && <VipBenefitsCard compact source="articles" className={styles.introductionVip} />}
          </div>}
        </div>}
        {isHome && <nav className={styles.hubLinks} aria-label="问答与手记">
          <Link href="/questions" prefetch={false} data-list-lift="tile"><MessagesSquare size={17} aria-hidden />问答中心</Link>
          <Link href="/daily" prefetch={false} data-list-lift="tile"><NotebookPen size={17} aria-hidden />市场手记</Link>
        </nav>}
        {showSearch && <div className={styles.search} role="search">
          <Search size={17} strokeWidth={1.5} aria-hidden="true" />
          <input ref={searchInput} type="search" value={searchQuery} onChange={event => onSearchChange(event.target.value)} aria-label="搜索文章、产品或系列" placeholder="搜索文章、产品或系列…" />
          {searchQuery && <button type="button" onClick={clearSearch} aria-label="清除搜索"><X size={15} /></button>}
        </div>}
      </header>

      {isHome && introduction}
      <LearningLinks links={relatedLinks} />
      {!isSearching && (isHome || taxonomyDomain?.id === "us-stocks") && (
        <nav className={styles.mobileMarketLinks} data-hub={isHome || undefined} aria-label={isHome ? "文章中心常用入口" : "问答与市场动态"}>
          {isHome && <Link href="/anthology" prefetch={false} className={styles.mobileAnthology}><BookOpen size={16} aria-hidden />大师智慧库</Link>}
          <Link href="/questions" prefetch={false}><MessagesSquare size={16} aria-hidden />问答中心</Link>
          <Link href="/market-calendar" prefetch={false}><CalendarDays size={16} aria-hidden />市场日历</Link>
          <Link href="/daily" prefetch={false}><NotebookPen size={16} aria-hidden />市场手记</Link>
        </nav>
      )}

      {guide && categoryId !== "offers" && <div className={styles.categoryLearningLayout}><section className={styles.categoryLearning} aria-labelledby="category-learning-heading">
        <h2 id="category-learning-heading">{results.length > 0 ? "在这里，你可以学会" : "计划整理的学习方向"}</h2>
        <ul className={styles.categoryOutcomes}>
          {guide.outcomes.map(([heading, detail], index) => {
            const Icon = learningIcons[index];
            return <li key={heading}><Icon size={19} strokeWidth={1.6} aria-hidden="true" /><div><h3>{heading}</h3><p>{detail}</p></div></li>;
          })}
        </ul>
      </section><VipBenefitsCard compact source="category" className={styles.categoryVip} /></div>}

      {!taxonomyNode && !guide && !showSeries && !isSearching && !showIntroductionVip && <div className={styles.vipRow}><VipBenefitsCard compact source="category" /></div>}

      {indexReading && indexLearningPath && indexReading.publishedCount > 0 && (
        <section className={styles.indexLearning} aria-labelledby="index-learning-heading">
          <div className={styles.indexLearningHeader}>
            <div>
              <p className={styles.indexLearningEyebrow}>推荐学习顺序 · {indexReading.stages.length} 个阶段 · {indexReading.publishedCount} 篇文章</p>
              <h2 id="index-learning-heading">第一次来，沿着这条路线学</h2>
            </div>
            <div className={styles.indexLearningActions}>
              {indexReading.first?.articleId && <Link href={getSeriesArticleHref(indexLearningPath.id, { id: indexReading.first.articleId, categoryId: "index" })}>从第一课开始 <ArrowRight size={15} aria-hidden="true" /></Link>}
              <Link href="/book/nasdaq">阅读蓝皮书 <BookOpen size={15} aria-hidden="true" /></Link>
            </div>
          </div>
          <ol className={styles.indexLearningSteps}>
            {indexReading.stages.map((stage, index) => (
              <li key={stage.id}>
                <Link href={`${indexReading.overviewHref}#stage-${stage.id}`} data-list-lift="tile">
                  <span className={styles.indexStepNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span><strong>{stage.title}</strong><small>{stage.chapters.filter(chapter => chapter.href).length} 篇文章 · 查看本阶段</small></span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
          <Link href={indexReading.overviewHref} className={styles.indexLearningOverview}>查看完整学习路线与每课目标 <ArrowRight size={14} aria-hidden="true" /></Link>
        </section>
      )}

      {showFilters && <section className={styles.filterBar} aria-label="筛选文章">
        <div className={styles.filterControls}>
          {showTopicFilter && <label className={styles.filterField}>
            <span>主题</span>
            <select aria-label="按主题筛选" value={getTaxonomyNode(filterTopic)?.id ?? filterTopic} onChange={event => onFiltersChange?.({ topic: event.target.value, sort: sortOrder })}>
              <option value="">全部主题</option>
              {articleDomains.map(domain => <optgroup key={domain.id} label={domain.title}><option value={domain.id}>{domain.title} · 全部</option>{getDomainTopics(domain.id).map(topic => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</optgroup>)}
              {filterTopic && !getTaxonomyNode(filterTopic) && <option value={filterTopic}>{categories.find(item => item.id === filterTopic)?.name ?? filterTopic}（原分类）</option>}
            </select>
          </label>}
          <label className={styles.filterField}>
            <span>排序</span>
            <select aria-label="文章排序" value={sortOrder} onChange={event => onFiltersChange?.({ topic: filterTopic, sort: event.target.value as ArticleLibrarySort })}>
              <option value="">{(categoryId === "offers" && !isSearching) || filterTopic === "offers" ? "最近发布（默认）" : (categoryId === "index" || taxonomyNode?.id === "etf") && !isSearching ? "学习顺序" : (categoryId === "crypto" || taxonomyNode?.id === "crypto") && !isSearching ? "推荐顺序" : "默认顺序"}</option>
              <option value="newest">最近发布</option>
              <option value="shortest">阅读时间从短到长</option>
              <option value="longest">阅读时间从长到短</option>
            </select>
          </label>
        </div>
        <div className={styles.filterSummary}>
          <span role="status">{results.length} 篇文章{isSearching && series.length > 0 ? ` · ${series.length} 个系列` : ""}</span>
          {hasFilters && <button type="button" onClick={clearFilters}><X size={13} aria-hidden="true" />清除筛选</button>}
        </div>
      </section>}

      {showSeries && (
        <section className={styles.seriesSection} aria-labelledby="article-series-heading">
          <div className={styles.sectionHeading}>
            <div>
              <h2 id="article-series-heading" className={styles.illustratedHeading} data-sample-tone="blue"><ArticleLibraryGlyph src={libraryArtwork.series} />{isHome ? "精选学习路线" : isSearching ? "相关系列" : "可读系列"}</h2>
              {!isSearching && <p>{isHome ? "从投资基础、指数投资或美股账户准备开始。" : "已发布的教程与专题，可以直接开始阅读。"}</p>}
            </div>
            <div className={styles.sectionHeadingActions}>
              {!isSearching && !isHome && <VipBenefitsCard compact source="series-index" />}
              {isHome && <Link href="/articles?view=series" className={styles.quietLink}>全部系列 <ArrowRight size={16} strokeWidth={1.4} aria-hidden="true" /></Link>}
            </div>
          </div>
          <div className={styles.seriesGrid}>
            {(isHome ? featuredSeries : readableSeries).map((item, index) => <SeriesTile key={item.id} series={item} priority={index === 0} availability={getSeriesAvailability(item, availableIds)} />)}
          </div>
          {!isHome && plannedSeries.length > 0 && <details className={styles.plannedSeries} open={isSearching || undefined}>
            <summary>筹备中 <span>{plannedSeries.length} 个系列 · 查看内容规划</span></summary>
            <div className={styles.plannedList}>{plannedSeries.map(item => <Link key={item.id} href={`/articles/series/${item.id}`} data-series={item.id} data-list-lift="row">
              <span><strong>{item.title}</strong><small>{item.description}</small></span>
              <span>{item.chapters.length} 个章节规划<ArrowUpRight size={15} aria-hidden="true" /></span>
            </Link>)}</div>
          </details>}
          {isSearching && series.length === 0 && <p className={styles.empty}>没有找到匹配的系列。</p>}
        </section>
      )}

      {showArticles && !(isSearching && !results.length && (pending || relatedLinks.length)) && (
        <section className={styles.articlesSection} aria-label={isHome ? "推荐阅读" : "文章列表"}>
          {isHome ? (
            <>
              <div className={styles.sectionHeading}>
                <h2 className={styles.illustratedHeading} data-sample-tone="red"><ArticleLibraryGlyph src={libraryArtwork.recommended} />推荐阅读</h2>
                <Link href="/articles?view=all" className={styles.quietLink}>查看全部文章 <ArrowRight size={16} strokeWidth={1.4} aria-hidden="true" /></Link>
              </div>
              <div className={styles.recommendations}>
                {recommended.map(article => {
                  const taxonomy = getArticleTaxonomy(article.id);
                  const domain = taxonomy?.domain;
                  const iconKey = article.categoryId in articleCategoryIcons ? article.categoryId : domain?.iconKey;
                  const artwork = iconKey ? articleCategoryIcons[iconKey as keyof typeof articleCategoryIcons] : libraryArtwork.recommended;
                  return (
                    <ProtectedContentLink
                      key={article.id}
                      href={articleHref(article)}
                      className={styles.articleRow}
                      data-sample-tone={getArticlePreviewTone(domain?.id)}
                      data-list-lift="row"
                    >
                      <ArticleLibraryGlyph src={artwork} />
                      <div className={styles.articleRowCopy}>
                        <span className={styles.articleCategory}>{taxonomy?.topic.title ?? domain?.title}</span>
                        <h3>{article.displayTitle}</h3>
                        <p>{article.displaySummary}</p>
                      </div>
                      <ArrowRight size={18} strokeWidth={1.3} aria-hidden="true" />
                    </ProtectedContentLink>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {guide && <div className={styles.categoryArticleHeading}><h2><BookOpen size={19} strokeWidth={1.6} aria-hidden="true" />{categoryId === "offers" ? "活动文章" : categoryId === "simcard" ? "全部教程" : "分类文章"} <span>({results.length})</span></h2><span>{results.length > 0 ? categoryId === "offers" ? "按发布时间从新到旧 · 查看文内活动期限" : (categoryId === "index" || taxonomyId === "investing-etfs") ? "按学习顺序排列 · 也可按问题查阅" : "了解主题 · 阅读文章 · 深入学习" : "内容筹备中"}</span></div>}
              {taxonomyNode && taxonomyDomain && !isSearching && getDomainTopics(taxonomyDomain.id).length > 0 && <nav className={styles.subcategories} aria-label={`${taxonomyDomain.title}主题`}>
                <Link href={getCategoryHref(taxonomyDomain.id)} aria-current={taxonomyNode.id === taxonomyDomain.id ? "page" : undefined}>全部</Link>
                {getDomainTopics(taxonomyDomain.id).map(topic => <Link key={topic.id} href={getCategoryHref(topic.id)} aria-current={taxonomyNode.id === topic.id ? "page" : undefined}>{topic.title}</Link>)}
              </nav>}
              {category && !taxonomyNode && !isSearching && subcategories.some(item => item.categoryId === categoryId) && (
                <nav className={styles.subcategories} aria-label={`${category.name}分类`}>
                  <Link href={`/articles/${categoryId}`} aria-current={!subcategory ? "page" : undefined}>全部</Link>
                  {subcategories.filter(item => item.categoryId === categoryId).map(item => <Link key={item.id} href={`/articles/${categoryId}?subcategory=${item.id}`} aria-current={subcategory?.id === item.id ? "page" : undefined}>{item.name}</Link>)}
                </nav>
              )}
              {isSearching && results.length > 0 && <div className={styles.sectionHeading}><h2 className={styles.illustratedHeading} data-sample-tone="green"><ArticleLibraryGlyph src={libraryArtwork.recommended} />相关文章</h2></div>}
              {results.length > 0 ? (
                <div className={styles.articleGrid}>{results.map((article, index) => <ArticleCard key={article.id} article={article} priority={index < 2} variant="compact" />)}</div>
              ) : (
                <div className={styles.empty}>
                  <p>{hasFilters ? "没有符合当前条件的文章，可以更换主题或清除筛选。" : guide ? "内容筹备中，暂时没有已发布文章。" : "这个分类暂时还没有文章。"}</p>
                  {hasFilters ? <button type="button" onClick={clearFilters}>清除筛选</button> : <Link href="/articles">返回推荐阅读 <ArrowRight size={15} /></Link>}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {taxonomyNode && !isSearching && related.length > 0 && <section className={styles.articlesSection} aria-label="相关分类内容"><div className={styles.sectionHeading}><div><h2>从相关主题继续了解</h2><p>这些文章的主分类在其他主题，供交叉查阅。</p></div></div><div className={styles.articleGrid}>{related.map(article => <ArticleCard key={article.id} article={article} variant="compact" />)}</div></section>}

      {taxonomyNode && !isSearching && <ContentPlans scope={taxonomyDomain?.id === taxonomyNode.id ? { domainId: taxonomyNode.id } : { topicId: taxonomyNode.id }} articles={articles} />}

      {isHome && latest.length > 0 && <section className={styles.articlesSection} aria-labelledby="latest-articles-heading" data-home-latest>
        <div className={styles.sectionHeading}>
          <div><h2 id="latest-articles-heading" className={styles.illustratedHeading} data-sample-tone="green"><ArticleLibraryGlyph src={libraryArtwork.all} />最近发布</h2><p>按文章发布日期排列。</p></div>
          <Link href="/articles?view=all&sort=newest" className={styles.quietLink}>全部文章 <ArrowRight size={16} strokeWidth={1.4} aria-hidden="true" /></Link>
        </div>
        <div className={styles.articleGrid}>{latest.map(article => <ArticleCard key={article.id} article={article} variant="compact" />)}</div>
      </section>}
    </div>
  );
}
