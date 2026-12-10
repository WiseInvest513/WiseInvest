import type { ReadingRecord, ReadingSeries, SavedContent } from "./account-reading";
import type { LearningInsightArticle, LearningInsightCategory } from "./account-learning-insights";

export type FavoriteKind = "article" | "series" | "category";
export type FavoriteFilter = "all" | FavoriteKind;
export type FavoriteCounts = Record<FavoriteKind, number>;
export type InterestArticle = LearningInsightArticle & { cover?: string };
export type InterestDomain = {
  id: string; title: string; href: string;
  readCount: number; favoriteCount: number; score: number;
};
export type InterestSummary = {
  state: "empty" | "small" | "mixed" | "focused";
  primaryDomainId: string | null;
  explanation: string;
  windowStart: string; windowEnd: string;
  readCount: number; favoriteCount: number; signalCount: number;
  deduplicatedFavorites: number; unclassifiedFavorites: number;
  distribution: FavoriteCounts;
  domains: InterestDomain[];
};
export type InterestCatalog = {
  articles: readonly InterestArticle[];
  categories: readonly LearningInsightCategory[];
  series: readonly ReadingSeries[];
};
export type InterestInput = InterestCatalog & {
  records: readonly Pick<ReadingRecord, "articleId" | "completedAt" | "lastReadAt">[];
  favorites: readonly SavedContent[];
  now?: Date;
};

/** Query/hash variants are the same saved item. Real legacy aliases are canonicalized on the server. */
export function savedContentPath(href: string): string | null {
  try {
    const url = new URL(href, "https://www.wise-invest.org");
    if (!["www.wise-invest.org", "wise-invest.org"].includes(url.hostname) ||
      !["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    return url.pathname.replace(/\/$/, "");
  } catch { return null; }
}

export function favoriteKind(item: Pick<SavedContent, "contentType" | "href">): FavoriteKind {
  if (item.contentType === "ARTICLE_CATEGORY") return "category";
  if (item.contentType === "ARTICLE_SERIES" || savedContentPath(item.href)?.startsWith("/articles/series/")) return "series";
  return "article";
}

export function distinctFavorites(favorites: readonly SavedContent[]) {
  const unique = new Map<string, SavedContent>();
  for (const item of favorites) {
    if (!["ARTICLE", "ARTICLE_SERIES", "ARTICLE_CATEGORY"].includes(item.contentType)) continue;
    if (!item.favoritedAt || !Number.isFinite(Date.parse(item.favoritedAt))) continue;
    const path = savedContentPath(item.href);
    const key = path ? `${favoriteKind(item)}:${path}` : `unresolved:${item.id}`;
    const previous = unique.get(key);
    if (!previous || item.favoritedAt > (previous.favoritedAt ?? "")) unique.set(key, item);
  }
  return [...unique.values()];
}

/** Read = 3, saved = 1. These are explainable content signals, never a risk/wealth profile. */
export function summarizeAccountInterests(input: InterestInput): InterestSummary {
  const now = input.now ?? new Date();
  const end = now.getTime();
  const start = end - 30 * 24 * 60 * 60 * 1000;
  const recent = (value: string | null) => {
    const time = value ? Date.parse(value) : NaN;
    return Number.isFinite(time) && time >= start && time <= end;
  };
  const articles = new Map(input.articles.filter(item => /^\/articles\/[^/]+\/[^/]+$/.test(item.href)).map(item => [item.id, item]));
  const articlesByPath = new Map([...articles.values()].map(item => [savedContentPath(item.href), item]));
  const domains = new Map<string, InterestDomain>(input.categories.map(category => [category.id, {
    id: category.id, title: category.title, href: category.href, readCount: 0, favoriteCount: 0, score: 0,
  }]));
  const categoryDomains = new Map<string, string>();
  for (const category of input.categories) {
    categoryDomains.set(category.href, category.id);
    for (const topic of category.topics) categoryDomains.set(topic.href, category.id);
  }
  const seriesByPath = new Map(input.series.map(series => [savedContentPath(series.href), series]));
  const latest = new Map<string, InterestInput["records"][number]>();
  for (const record of input.records) {
    if (!articles.has(record.articleId) || !Number.isFinite(Date.parse(record.lastReadAt))) continue;
    const previous = latest.get(record.articleId);
    if (!previous || record.lastReadAt > previous.lastReadAt) latest.set(record.articleId, record);
  }
  const readIds = new Set<string>();
  for (const record of latest.values()) {
    const domain = domains.get(articles.get(record.articleId)?.domainId ?? "");
    if (!domain || !recent(record.completedAt)) continue;
    readIds.add(record.articleId);
    domain.readCount++;
    domain.score += 3;
  }
  const distribution: FavoriteCounts = { article: 0, series: 0, category: 0 };
  let favoriteCount = 0, deduplicatedFavorites = 0, unclassifiedFavorites = 0;
  for (const favorite of distinctFavorites(input.favorites)) {
    const kind = favoriteKind(favorite);
    distribution[kind]++;
    if (!recent(favorite.favoritedAt)) continue;
    const path = savedContentPath(favorite.href);
    let domainId: string | undefined;
    if (kind === "article") {
      const article = path ? articlesByPath.get(path) : undefined;
      if (article && readIds.has(article.id)) { deduplicatedFavorites++; continue; }
      domainId = article?.domainId;
    } else if (kind === "category") {
      domainId = path ? categoryDomains.get(path) : undefined;
    } else {
      const series = path ? seriesByPath.get(path) : undefined;
      const chapterDomains = new Map<string, number>();
      for (const id of new Set(series?.chapters.map(chapter => chapter.id))) {
        const idDomain = articles.get(id)?.domainId;
        if (idDomain && domains.has(idDomain)) chapterDomains.set(idDomain, (chapterDomains.get(idDomain) ?? 0) + 1);
      }
      const ordered = [...chapterDomains].sort((a, b) => b[1] - a[1]);
      // A cross-topic series is still just ONE save; a tied scope is not assigned to either theme.
      if (ordered.length && (ordered.length === 1 || ordered[0][1] > ordered[1][1])) domainId = ordered[0][0];
      else if (ordered.length) {
        domainId = "mixed-series";
        if (!domains.has(domainId)) domains.set(domainId, { id: domainId, title: "跨主题系列", href: "/articles/series", readCount: 0, favoriteCount: 0, score: 0 });
      }
    }
    const domain = domains.get(domainId ?? "");
    if (!domain) { unclassifiedFavorites++; continue; }
    domain.favoriteCount++;
    domain.score++;
    favoriteCount++;
  }
  const ranked = [...domains.values()].filter(domain => domain.score > 0).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  const signalCount = readIds.size + favoriteCount;
  const totalScore = ranked.reduce((sum, domain) => sum + domain.score, 0);
  const lead = ranked[0];
  const focused = lead && lead.id !== "mixed-series" && lead.score / totalScore >= .55 && lead.score - (ranked[1]?.score ?? 0) >= 2;
  const state = signalCount === 0 ? "empty" : signalCount < 3 ? "small" : focused ? "focused" : "mixed";
  const explanation = state === "empty" ? "最近 30 天还没有足够的已读或收藏记录，可以先选择想学习的主题。"
    : state === "small" ? "记录还比较少，暂不判断偏好。先按你现在想解决的问题继续学习。"
      : state === "mixed" ? "最近关注的主题比较分散或接近，暂不归为单一偏好。"
        : `最近的已读与收藏更集中在${lead.title}，可以从相关教程继续。`;
  return { state, primaryDomainId: state === "focused" ? lead.id : null, explanation,
    windowStart: new Date(start).toISOString(), windowEnd: now.toISOString(),
    readCount: readIds.size, favoriteCount, signalCount, deduplicatedFavorites, unclassifiedFavorites, distribution, domains: ranked };
}

export type InterestRecommendation = Pick<InterestArticle, "id" | "title" | "href" | "cover"> & { kind?: "platform" };
export type InterestRecommendations = {
  etf: { learn: InterestRecommendation[]; account: InterestRecommendation[] };
  usStocks: { learn: InterestRecommendation[]; compare: InterestRecommendation[]; conditional: InterestRecommendation[] };
  crypto: { learn: InterestRecommendation[]; compare: InterestRecommendation[]; products: InterestRecommendation[] };
  general: InterestRecommendation[];
};

const cryptoProductExamples = [
  { slug: "binance", title: "币安 Binance", mainArticleId: "biance-guide" },
  { slug: "okx", title: "OKX 欧易", mainArticleId: "okx-guide" },
  { slug: "bitget", title: "Bitget 交易所", mainArticleId: "bitget-exchange" },
] as const;

/** Only return tutorials that are actually present in the published index; never invent fallback URLs. */
export function buildInterestRecommendations(summary: InterestSummary, catalog: InterestCatalog): InterestRecommendations {
  const articles = new Map(catalog.articles.filter(article => /^\/articles\/[^/]+\/[^/]+$/.test(article.href)).map(article => [article.id, article]));
  const select = (ids: readonly string[]) => [...new Set(ids)].flatMap(id => {
    const article = articles.get(id);
    return article ? [{ id: article.id, title: article.title, href: article.href, cover: article.cover }] : [];
  });
  const preferred = catalog.categories.find(category => category.id === summary.primaryDomainId);
  const introductions: Record<string, string> = { etf: "etf-how-it-works", "us-stocks": "us-stock-first-order", crypto: "crypto-first-steps" };
  return {
    etf: { learn: select(["etf-how-it-works", "qqq-buying-walkthrough"]), account: select(["galaxy-etf-guide"]) },
    usStocks: { learn: select(["us-stock-first-order", "us-stock-start"]), compare: select(["bbae-schwab-ibkr-comparison"]), conditional: select(["IBKR"]) },
    crypto: {
      learn: select(["crypto-account-security", "crypto-transfer-basics", "how-to-buy-bitcoin"]),
      compare: select(["crypto-buying-platforms"]),
      // A product hub requires a published primary tutorial to render.
      products: cryptoProductExamples.flatMap(({ slug, title, mainArticleId }): InterestRecommendation[] =>
        articles.has(mainArticleId) ? [{ id: slug, title, href: `/platforms/${slug}`, kind: "platform" }] : []),
    },
    general: preferred ? select(preferred.topics.flatMap(topic => topic.entryArticleIds)).slice(0, 3)
      : catalog.categories.flatMap(category => select([introductions[category.id], ...category.topics.flatMap(topic => topic.entryArticleIds)].filter(Boolean)).slice(0, 1)).slice(0, 3),
  };
}
