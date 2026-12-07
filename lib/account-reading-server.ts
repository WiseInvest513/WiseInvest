import { articleSeries } from "@/lib/article-library";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import {
  getPrimaryArticleSeries,
  getSeriesReadingState,
} from "@/lib/article-series";
import { getArticleListCover } from "@/lib/article-covers";
import { canonicalArticleHref, getArticlePaths, getArticleStorageKey } from "./article-routes";
import type { ReadingRecord, ReadingSeries } from "@/lib/account-reading";

export function getReadingCatalog(
  articles = getAllArticles(),
): ReadingSeries[] {
  return articleSeries
    .map((series) => {
      const reading = getSeriesReadingState(series, articles);
      const chapters = reading.chapters.flatMap((chapter) =>
        chapter.href && chapter.articleId
          ? [
              {
                id: chapter.articleId,
                title: chapter.title,
                href: chapter.href,
                stage:
                  series.stages?.find((stage) => stage.id === chapter.stageId)
                    ?.title ?? "",
              },
            ]
          : [],
      );
      if (
        series.existingArticleId &&
        reading.existingHref &&
        !chapters.some((c) => c.id === series.existingArticleId)
      ) {
        chapters.unshift({
          id: series.existingArticleId,
          title: series.existingArticleTitle ?? "综合教程",
          href: reading.existingHref,
          stage: "",
        });
      }
      return {
        id: series.id,
        title: series.title,
        href: reading.overviewHref,
        cover: series.cover ?? series.cardArtwork,
        planned: reading.chapters.filter((c) => !c.href).length,
        chapters: chapters.filter(
          (chapter, i) => chapters.findIndex((c) => c.id === chapter.id) === i,
        ),
      };
    })
    .filter((series) => series.chapters.length);
}

export function savedContentMetadata(
  href: string,
  articles = getAllArticles(),
) {
  const url = new URL(href, "https://www.wise-invest.org");
  if (
    !["www.wise-invest.org", "wise-invest.org"].includes(url.hostname) ||
    url.username ||
    url.password
  )
    return null;
  const seriesId = url.pathname.match(/^\/articles\/series\/([^/]+)$/)?.[1];
  const series = seriesId ? articleSeries.find((s) => s.id === seriesId) : null;
  if (series)
    return {
      title: series.title,
      summary: series.description,
      cover: series.cover ?? series.cardArtwork,
      category: "series",
    };
  const article = articles.find((a) => getArticleRoute(a) === canonicalArticleHref(url.pathname));
  if (!article) return null;
  const cover = getArticleListCover(article.id);
  return {
    href: canonicalArticleHref(href),
    title: article.title,
    summary: article.summary,
    cover,
    category: article.categoryId,
  };
}

export function matchingContentKeys(
  query: string,
  articles = getAllArticles(),
) {
  const term = query.toLocaleLowerCase();
  return [
    ...articles
      .filter((a) => a.title.toLocaleLowerCase().includes(term))
      .flatMap(article => [...getArticlePaths(article), getArticleStorageKey(article)]),
    ...articleSeries
      .filter((s) => s.title.toLocaleLowerCase().includes(term))
      .map((s) => `/articles/series/${s.id}`),
  ];
}

/** Preserve old browsing history as started, never as completed. */
export function mergeReadingHistory(
  records: ReadingRecord[],
  history: { href: string; lastViewedAt: Date | null }[],
): ReadingRecord[] {
  const byId = new Map(records.map((record) => [record.articleId, { ...record, href: canonicalArticleHref(record.href) }]));
  const articles = getAllArticles();
  for (const item of history) {
    if (!item.lastViewedAt) continue;
    let url: URL;
    try {
      url = new URL(item.href, "https://www.wise-invest.org");
    } catch {
      continue;
    }
    if (url.origin !== "https://www.wise-invest.org") continue;
    const article = articles.find((a) => getArticleRoute(a) === canonicalArticleHref(url.pathname));
    if (!article || byId.has(article.id)) continue;
    const series =
      articleSeries.find(
        (s) =>
          s.id === url.searchParams.get("series") &&
          (s.existingArticleId === article.id ||
            s.chapters.some((c) => c.articleId === article.id)),
      ) ?? getPrimaryArticleSeries(article.id);
    const href = series
      ? (getSeriesReadingState(series, articles, article.id).chapters.find(
          (c) => c.articleId === article.id,
        )?.href ?? getArticleRoute(article))
      : getArticleRoute(article);
    byId.set(article.id, {
      articleId: article.id,
      seriesId: series?.id ?? null,
      href,
      lastReadAt: item.lastViewedAt.toISOString(),
      completedAt: null,
    });
  }
  return [...byId.values()].sort((a, b) =>
    b.lastReadAt.localeCompare(a.lastReadAt),
  );
}
