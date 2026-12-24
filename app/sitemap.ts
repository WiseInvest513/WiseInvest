import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/config";
import { authors, directoryHref, documentHref, entries } from "@/lib/anthology/catalog";
import { perkSections } from "./perk/data";
import { tools } from "@/lib/data";
import { getToolRoute } from "@/lib/tool-routes";
import { articleSeries } from "@/lib/article-library";
import { roadmaps } from "@/lib/roadmaps-data";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import { articleDomains, articleTopics, getTaxonomyCounts } from "@/lib/article-taxonomy";
import { requiresLoginForContent } from "@/lib/content-access";
import { articleTags, articleHasTag, getArticleTagHref } from "@/lib/article-learning-catalog";
import { platforms, getPlatformHref } from "@/lib/platforms";
import { platformCollections } from "@/lib/platform-collections";
import { questionTopics } from "@/lib/question-topics";
import { topicLearningPages } from "@/lib/topic-learning";
import { wealthProjects } from "@/lib/wealth-methods";
import { wealthHref } from "@/lib/wealth";
import { wealthSections } from "@/lib/wealth-seo";
import { getMarketCalendar, getMarketCalendarWeekPath, getMarketDayPath, marketDays, MARKET_CALENDAR_PATH, MARKET_DAILY_PATH } from "@/lib/market-calendar";
import { getDailyStories, marketStories } from "@/lib/market-notes";
import { CHANGELOG_PATH, changelogEntries, getChangelogPath } from "@/lib/changelog";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.baseUrl;

  // 静态页面
  const staticPages = [
    { url: baseUrl, priority: 1.0, changeFrequency: "daily" as const },
    { url: siteConfig.url(MARKET_CALENDAR_PATH) },
    { url: siteConfig.url(MARKET_DAILY_PATH), lastModified: marketStories[0]?.latest.recordedAt },
    { url: `${baseUrl}/articles`, priority: 0.9, changeFrequency: "weekly" as const },
    { url: siteConfig.url("/articles/categories"), priority: 0.85, changeFrequency: "weekly" as const },
    ...topicLearningPages.map(({ href }) => ({ url: siteConfig.url(href) })),
    { url: `${baseUrl}/start`, priority: 0.95, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/get`, priority: 0.92, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/platforms`, priority: 0.9, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/platforms/questions`, priority: 0.8, changeFrequency: "weekly" as const },
    { url: siteConfig.url("/questions") },
    { url: siteConfig.url("/mcp"), priority: 0.8, changeFrequency: "monthly" as const },
    ...questionTopics.map(({ slug }) => ({ url: siteConfig.url(`/questions/${slug}`) })),
    { url: `${baseUrl}/tools`, priority: 0.9, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/tweets`, priority: 0.8, changeFrequency: "daily" as const },
    { url: `${baseUrl}/anthology`, priority: 0.8, changeFrequency: "weekly" as const },
    ...authors.map(({ id }) => ({ url: siteConfig.url(directoryHref({ person: id })) })),
    // Next 15 writes <loc> verbatim. Only include actual text pages, never
    // reader filters, passage anchors, PDFs or a second URL for a whole volume.
    ...entries.filter(item => !item.path.endsWith(".pdf")).flatMap(item =>
      (item.years ?? [undefined]).map(year => ({
        url: siteConfig.url(documentHref(item, year)).replaceAll("&", "&amp;"),
      }))
    ),
    { url: siteConfig.url("/witness") },
    { url: siteConfig.url("/website") },
    { url: `${baseUrl}/book/nasdaq`, priority: 0.88, changeFrequency: "monthly" as const },
    { url: `${baseUrl}/roadmap`, priority: 0.7, changeFrequency: "weekly" as const },
    { url: siteConfig.url("/roadmap/fund-flow"), priority: 0.7, changeFrequency: "monthly" as const },
    { url: `${baseUrl}/resources`, priority: 0.7, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/practice/dca-investment`, priority: 0.86, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/practice/binance-dca`, priority: 0.76, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/ipo`, priority: 0.75, changeFrequency: "weekly" as const },
    { url: `${baseUrl}/aboutme`, priority: 0.6, changeFrequency: "monthly" as const },
    { url: `${baseUrl}/perk`, priority: 0.6, changeFrequency: "monthly" as const },
    ...perkSections.map(({ slug }) => ({ url: siteConfig.url(`/perk/${slug}`) })),
    { url: siteConfig.url("/guide/exchange-referral") },
    { url: siteConfig.url("/vip") },
    ...wealthProjects.map(item => ({ url: siteConfig.url(wealthHref(item)), priority: 0.65, changeFrequency: "weekly" as const })),
    ...Object.values(wealthSections).map(({ path, priority, changeFrequency }) => ({
      url: siteConfig.url(path), priority, changeFrequency,
    })),
    { url: `${baseUrl}/card`, priority: 0.6, changeFrequency: "monthly" as const },
  ];

  // The external launcher stays accessible, but has no independent tool content.
  const toolPages = tools
    .filter((t) => t.status === "Available" && t.id !== "values-corrector")
    .map((tool) => ({
      url: `${baseUrl}${getToolRoute(tool.id)}`,
      priority: tool.id === "dca-zone" ? 0.9 : 0.7,
      changeFrequency: tool.id === "dca-zone" ? "daily" as const : "monthly" as const,
    }));

  // Roadmap 详情页
  const roadmapPages = roadmaps
    .filter((r) => !requiresLoginForContent(`/roadmap/${r.id}`))
    .map((r) => ({
      url: `${baseUrl}/roadmap/${r.id}`,
      priority: 0.6,
      changeFrequency: "monthly" as const,
    }));

  const allArticles = getAllArticles();
  const articlePages = allArticles
    .map((article) => ({
      url: `${baseUrl}${getArticleRoute(article)}`,
      lastModified: article.date ? new Date(article.updated || article.date) : undefined,
      priority: requiresLoginForContent(getArticleRoute(article)) ? 0.72 : 0.82,
      changeFrequency: "monthly" as const,
    }));

  const counts = getTaxonomyCounts(allArticles);
  const articleCategoryPages = [
    ...articleDomains,
    ...articleTopics.filter(topic => topic.standalonePage),
  ].flatMap(node => {
    return node.entryPath && counts[node.id] > 0
      ? [{ url: siteConfig.url(node.entryPath), priority: 0.8, changeFrequency: "weekly" as const }]
      : [];
  });
  // Domain tags share category landings; keep their category metadata only once.
  const categoryUrls = new Set(articleCategoryPages.map(page => page.url));
  const tagPages = articleTags
    .filter(tag => allArticles.filter(article => articleHasTag(article.id, tag.id)).length >= 3)
    .map(tag => ({ url: siteConfig.url(getArticleTagHref(tag.id)), priority: 0.55, changeFrequency: "weekly" as const }))
    .filter(page => !categoryUrls.has(page.url));

  // Series overview pages (unique indexable landings)
  const seriesPages = articleSeries.map((series) => ({
    url: `${baseUrl}/articles/series/${series.id}`,
    priority: 0.8,
    changeFrequency: "weekly" as const,
  }));

  return [
    ...staticPages,
    { url: siteConfig.url(CHANGELOG_PATH) },
    ...changelogEntries.map(entry => ({ url: siteConfig.url(getChangelogPath(entry.slug)) })),
    ...getMarketCalendar().weeks.map(({ start }) => ({
      url: siteConfig.url(getMarketCalendarWeekPath(start)),
    })),
    ...marketDays.map(date => ({ url: siteConfig.url(getMarketDayPath(date)), lastModified: getDailyStories(date)[0]?.latest.recordedAt })),
    ...marketStories.map(({ href, latest }) => ({ url: siteConfig.url(href), lastModified: latest.recordedAt })),
    ...[...platformCollections, ...platforms].map(({ slug }) => ({ url: siteConfig.url(getPlatformHref(slug)), priority: 0.85, changeFrequency: "weekly" as const })),
    ...toolPages,
    ...roadmapPages,
    ...articleCategoryPages,
    ...tagPages,
    ...seriesPages,
    ...articlePages,
  ];
}
