import { getReadingCatalog } from "@/lib/account-reading-server";
import { getArticleListCover } from "@/lib/article-covers";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import { getArticleTaxonomyFields, getDomainTopics, primaryArticleDomains } from "@/lib/article-taxonomy";
import type { ReadingRecord, SavedContent } from "@/lib/account-reading";
import type { AccountPreviewData } from "./account-model";

export function getAccountDashboardCatalog() {
  const articles = getAllArticles();
  const catalog = getReadingCatalog(articles);
  const articleIndex = articles.map(article => ({
    id: article.id,
    title: article.title,
    href: getArticleRoute(article),
    ...getArticleTaxonomyFields(article.id),
  }));
  const categories = primaryArticleDomains.map(domain => ({
    id: domain.id,
    title: domain.title,
    description: domain.description,
    href: domain.entryPath,
    topics: getDomainTopics(domain.id).map(topic => ({
      id: topic.id,
      title: topic.title,
      description: topic.description,
      href: topic.entryPath,
      entryArticleIds: topic.entryArticleIds,
    })),
  }));
  return { catalog, articleIndex, categories };
}

export function getAccountPreviewData({
  catalog, articleIndex, categories,
}: ReturnType<typeof getAccountDashboardCatalog>): AccountPreviewData {
  const exampleDate = "2026-12-10T12:00:00Z";
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;
  const now = Date.now();
  const beijingMidnight = Math.floor((now + 8 * hour) / day) * day - 8 * hour;
  const examples = ["etf", "crypto", "cross-border"].flatMap((domainId, index) => {
    const ids = new Set(articleIndex.filter(item => item.domainId === domainId).map(item => item.id));
    const series = catalog.find(item => item.chapters.filter(chapter => ids.has(chapter.id)).length >= 3);
    if (!series) return [];
    const chapters = series.chapters.filter(chapter => ids.has(chapter.id)).slice(0, [6, 5, 4][index]);
    return chapters.map((chapter, position): ReadingRecord => {
      const chaptersAfter = chapters.length - position - 1;
      const time = index === 0 && chaptersAfter < 3
        ? beijingMidnight + Math.floor((now - beijingMidnight) * (3 - chaptersAfter) / 4)
        : beijingMidnight - (index * 12 + (chaptersAfter + 1) * 2) * hour;
      const lastReadAt = new Date(time).toISOString();
      return {
        articleId: chapter.id, seriesId: series.id,
        href: chapter.id === "etf-understand-returns" ? chapter.href + "#h-2" : chapter.href,
        lastReadAt, completedAt: position === chapters.length - 1 ? null : lastReadAt,
      };
    });
  });
  const records = [...new Map(examples.map(record => [record.articleId, record])).values()]
    .sort((first, second) => second.lastReadAt.localeCompare(first.lastReadAt));
  const article = articleIndex.find(item => item.id === records[0]?.articleId);
  const series = catalog.find(item => item.id === records[0]?.seriesId);
  const category = categories[0]?.topics[0] ?? categories[0];
  const favorites: SavedContent[] = [];
  if (article) favorites.push({
    id: "preview-article", href: article.href, title: article.title, summary: null, contentType: "ARTICLE",
    category: article.domainId ?? "", cover: getArticleListCover(article.id), favoritedAt: exampleDate, lastViewedAt: exampleDate,
  });
  if (series) favorites.push({
    id: "preview-series", href: series.href, title: series.title, summary: series.description ?? null, contentType: "ARTICLE_SERIES",
    category: "series", cover: series.cover, favoritedAt: exampleDate, lastViewedAt: null,
  });
  if (category) favorites.push({
    id: "preview-category", href: category.href, title: category.title, summary: category.description, contentType: "ARTICLE_CATEGORY",
    category: category.id, favoritedAt: exampleDate, lastViewedAt: null,
  });
  return {
    records, favorites,
    sites: [{
      id: "preview-site", name: "WiseTicks", origin: "https://www.wise-etf.com", enabled: true,
      firstLoginAt: "2026-11-20T08:00:00Z", lastLoginAt: exampleDate, scopes: ["openid", "profile"],
    }],
  };
}
