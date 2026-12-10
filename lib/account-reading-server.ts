import { articleSeries } from "@/lib/article-library";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import {
  getSeriesReadingState,
  resolveArticleSeries,
} from "@/lib/article-series";
import { getArticleListCover } from "@/lib/article-covers";
import { articleCategoryIcons } from "@/lib/article-icons";
import { articleDomains, articleTopics, getDomainForNode, getTaxonomyNode } from "@/lib/article-taxonomy";
import { canonicalArticleHref, getArticlePaths, getArticleStorageKey } from "./article-routes";
import type { ReadingRecord, ReadingSeries, SeriesVisit } from "@/lib/account-reading";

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
        description: series.description,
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
  categoryId?: string,
) {
  if (categoryId) {
    const node = getTaxonomyNode(categoryId);
    const domain = getDomainForNode(categoryId);
    if (!node || !domain || ("standalonePage" in node && !node.standalonePage)) return null;
    return {
      href: node.entryPath,
      title: node.title,
      summary: node.description,
      cover: articleCategoryIcons[domain.iconKey as keyof typeof articleCategoryIcons],
      category: node.id,
    };
  }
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
    ...[...articleDomains, ...articleTopics.filter(topic => topic.standalonePage)]
      .filter(node => node.title.toLocaleLowerCase().includes(term))
      .map(node => node.id),
  ];
}

/** Real article opens, independent of manual completion actions. */
export function getReadingHistoryVisits(
  history: { href: string; lastViewedAt: Date | null }[],
  articles = getAllArticles(),
): SeriesVisit[] {
  const byPath = new Map(articles.map((article) => [getArticleRoute(article), article]));
  const byId = new Map<string, SeriesVisit>();
  for (const item of history) {
    if (!item.lastViewedAt || !Number.isFinite(item.lastViewedAt.getTime())) continue;
    let url: URL;
    try {
      url = new URL(item.href, "https://www.wise-invest.org");
    } catch {
      continue;
    }
    if (!["https://www.wise-invest.org", "https://wise-invest.org"].includes(url.origin) || url.username || url.password) continue;
    const article = byPath.get(canonicalArticleHref(url.pathname));
    if (!article) continue;
    const lastReadAt = item.lastViewedAt.toISOString();
    const previous = byId.get(article.id);
    if (previous && previous.lastReadAt >= lastReadAt) continue;
    const series = resolveArticleSeries(url.searchParams.get("series"), article.id);
    const reading = series
      ? getSeriesReadingState(series, articles, article.id, url.searchParams.get("route"), {
          fromSeries: url.searchParams.get("fromSeries"),
          fromStage: url.searchParams.get("fromStage"),
          fromRoute: url.searchParams.get("fromRoute"),
          stage: url.searchParams.get("stage"),
        })
      : null;
    const href = reading?.chapters.find((chapter) => chapter.articleId === article.id)?.href
      ?? reading?.existingHref
      ?? getArticleRoute(article);
    byId.set(article.id, {
      articleId: article.id,
      seriesId: series?.id ?? null,
      href: /^#h-\d+$/.test(url.hash) ? href + url.hash : href,
      lastReadAt,
    });
  }
  return [...byId.values()].sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt));
}

/** A newer recorded open can update the resume location without changing completion. */
export function mergeReadingHistory(
  records: ReadingRecord[],
  viewed: SeriesVisit[],
): ReadingRecord[] {
  const byId = new Map(records.map((record) => [record.articleId, { ...record, href: canonicalArticleHref(record.href) }]));
  for (const visit of viewed) {
    const previous = byId.get(visit.articleId);
    if (previous && previous.lastReadAt >= visit.lastReadAt) continue;
    // A VIEW can be delivered after the position write for the same open.
    const previousAnchor = previous?.href.match(/#h-\d+$/)?.[0];
    const position = previous && visit.href === visit.href.split(/[?#]/, 1)[0]
      ? previous
      : previousAnchor ? { ...visit, href: visit.href.split("#", 1)[0] + previousAnchor } : visit;
    byId.set(visit.articleId, {
      ...visit,
      seriesId: position.seriesId,
      href: position.href,
      completedAt: previous?.completedAt ?? null,
    });
  }
  return [...byId.values()].sort((a, b) =>
    b.lastReadAt.localeCompare(a.lastReadAt),
  );
}
