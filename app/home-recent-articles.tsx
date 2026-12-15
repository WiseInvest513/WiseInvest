import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Layers3, Newspaper } from "lucide-react";
import { ARTICLE_COVER_HEIGHT, ARTICLE_COVER_WIDTH, getArticleListCover } from "@/lib/article-covers";
import { filterArticleLibrary, getSeriesAvailability } from "@/lib/article-library-filters";
import { articleUrlRegistry, getArticleRoute } from "@/lib/article-routes";
import { getArticleSeries, getSeriesOverviewHref } from "@/lib/article-series";
import type { AnyArticle } from "@/lib/articles";
import { overseasLearningHref } from "@/lib/topic-learning";
import { getArticlePreviewTone } from "./articles/article-preview-palette";
import { HomeFeaturedCarousel } from "./home-featured-carousel";
import styles from "./home-recent-articles.module.css";

const featuredArticleIds = ["bitget-exchange", "okx-guide", "biance-guide", "IBKR", "BBAE"] as const;
const featuredSeries = [
  { id: "nasdaq-investing", title: "纳指与标普" },
  { id: "us-stock-zero-to-one", title: "美股从 0 到 1" },
  { id: "crypto-basics", title: "加密从 0 到 1" },
] as const;

export function HomeRecentArticles({ articles }: { articles: readonly AnyArticle[] }) {
  const recent = filterArticleLibrary(articles, { sort: "newest" }).slice(0, 3);
  const featured = featuredArticleIds.flatMap(id => {
    const article = articles.find(item => item.id === id);
    const cover = getArticleListCover(id);
    if (!article || !cover || !articleUrlRegistry[id]) return [];

    return [{ id, href: getArticleRoute(article), cover, title: article.title, summary: article.summary }];
  });

  return (
    <div className={styles.editorial}>
      {featured.length > 0 && <HomeFeaturedCarousel slides={featured} />}

      {recent.length > 0 && (
        <section className={styles.recentSection} aria-labelledby="home-latest">
          <header className={styles.sectionHeader}>
            <h2 id="home-latest"><span data-site-tile="" data-sample-tone="blue"><Newspaper aria-hidden="true" /></span>最新文章</h2>
          </header>
          <ul className={styles.recent}>
            {recent.map(article => (
              <li key={article.id}>
                <Link href={getArticleRoute(article)} prefetch={false} className={styles.articleRow} data-list-lift="row">
                  <span data-site-tile="" data-sample-tone={getArticlePreviewTone(article.domainId)} data-lift-icon=""><Newspaper aria-hidden="true" /></span>
                  <strong>{article.title}</strong>
                  {article.date && <time dateTime={article.date}>{article.date}</time>}
                  <ChevronRight size={15} aria-hidden="true" className={styles.articleArrow} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function HomeLearningSeries({ articles }: { articles: readonly AnyArticle[] }) {
  const publishedIds = new Set(articles.map(article => article.id));
  const series = featuredSeries.flatMap(({ id, title }) => {
    const item = getArticleSeries(id);
    if (!item?.cardArtwork) return [];
    const { readableCount } = getSeriesAvailability(item, publishedIds);
    return readableCount ? [{ id, title, artwork: item.cardArtwork, readableCount, stageCount: item.stages?.length }] : [];
  });
  if (series.length === 0) return null;

  return (
    <section className={styles.seriesSection} aria-labelledby="home-series">
      <header className={styles.sectionHeader}>
        <h2 id="home-series"><span data-site-tile="" data-sample-tone="blue"><Layers3 aria-hidden="true" /></span>学习系列</h2>
        <div className={styles.seriesHeaderLinks}>
          <Link href={overseasLearningHref} prefetch={false} className={styles.moreLink}>出海准备 <ArrowRight size={15} aria-hidden="true" /></Link>
          <Link href="/articles?view=series" prefetch={false} className={styles.moreLink}>全部系列 <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </header>
      <ul className={styles.series}>
        {series.map(item => (
          <li key={item.id}>
            <Link className={styles.seriesCard} href={getSeriesOverviewHref(item.id)} prefetch={false} data-list-lift="card">
              <Image
                src={item.artwork}
                alt=""
                width={ARTICLE_COVER_WIDTH}
                height={ARTICLE_COVER_HEIGHT}
                sizes="(max-width: 600px) 31vw, (max-width: 760px) 190px, (max-width: 1000px) 18vw, 260px"
                fetchPriority="low"
                className={styles.seriesCover}
              />
              <div className={styles.seriesInfo}>
                <div>
                  <h3>{item.title}</h3>
                  <small>{item.stageCount ? `${item.stageCount} 个阶段 · ` : ""}{item.readableCount} 篇文章</small>
                </div>
                <ArrowRight size={15} aria-hidden="true" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
