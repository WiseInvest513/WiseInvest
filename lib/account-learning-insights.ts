import type { ReadingRecord, SeriesVisit } from "./account-reading";

export type LearningInsightArticle = {
  id: string;
  title: string;
  href: string;
  domainId?: string;
  topicId?: string;
};

export type LearningInsightTopic = {
  id: string;
  title: string;
  href: string;
  description: string;
  entryArticleIds: readonly string[];
};

export type LearningInsightCategory = {
  id: string;
  title: string;
  href: string;
  description: string;
  topics: readonly LearningInsightTopic[];
};

type ProgressRecord = Pick<ReadingRecord, "articleId" | "lastReadAt" | "completedAt">;
type VisitRecord = Pick<SeriesVisit, "articleId" | "lastReadAt">;
type LearningDistributionEntry = {
  id: string;
  categoryId: string;
  topicId?: string;
  title: string;
  completed: number;
  total: number;
};
const overseasTopicId = "cross-border-preparation";
const shanghaiDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function indexArticles(articles: readonly LearningInsightArticle[]) {
  return new Map(
    articles
      .filter((article) => /^\/articles\/[a-z0-9-]+\/[a-z0-9-]+$/.test(article.href))
      .map((article) => [article.id, article]),
  );
}

function visitHref(article: LearningInsightArticle, href: string) {
  return href.split(/[?#]/, 1)[0] === article.href ? href : article.href;
}

/** Counts recorded opens and current completions independently of each other. */
export function summarizeLearningDay(
  records: readonly ReadingRecord[],
  viewed: readonly SeriesVisit[],
  articles: readonly LearningInsightArticle[],
  now = new Date(),
) {
  const articlesById = indexArticles(articles);
  const latestRecords = new Map<string, { record: ReadingRecord; order: number }>();
  const byId = new Map<string, {
    article: LearningInsightArticle;
    href: string;
    viewedAt: string | null;
    completedAt: string | null;
    order: number;
  }>();
  const nowAt = now.getTime();
  const today = Number.isFinite(nowAt) ? shanghaiDay.format(nowAt) : "";

  for (const record of records) {
    if (!articlesById.has(record.articleId)) continue;
    const order = Date.parse(record.lastReadAt);
    if (!Number.isFinite(order) || order > nowAt) continue;
    const previous = latestRecords.get(record.articleId);
    if (!previous || order > previous.order) {
      latestRecords.set(record.articleId, { record, order });
    }
  }

  function addEvent(record: ReadingRecord | SeriesVisit, kind: "viewedAt" | "completedAt", timestamp: string | null) {
    if (!timestamp || !today) return;
    const order = Date.parse(timestamp);
    if (!Number.isFinite(order) || order > nowAt || shanghaiDay.format(order) !== today) return;
    const article = articlesById.get(record.articleId);
    if (!article) return;
    const item = byId.get(article.id) ?? {
      article,
      href: article.href,
      viewedAt: null,
      completedAt: null,
      order: -Infinity,
    };
    if (!item[kind] || order > Date.parse(item[kind])) item[kind] = timestamp;
    if (order > item.order) {
      item.href = visitHref(article, record.href);
      item.order = order;
    }
    byId.set(article.id, item);
  }

  for (const visit of viewed) addEvent(visit, "viewedAt", visit.lastReadAt);
  for (const { record } of latestRecords.values()) addEvent(record, "completedAt", record.completedAt);
  const items = [...byId.values()]
    .sort((a, b) => b.order - a.order || a.article.id.localeCompare(b.article.id))
    .map(({ order: _order, ...item }) => item);
  return {
    items,
    viewed: items.filter((item) => item.viewedAt !== null).length,
    completed: items.filter((item) => item.completedAt !== null).length,
  };
}

/**
 * Accept the current published article index and the visible directory assembled
 * by the account page. The client does not need the taxonomy registry or bodies.
 */
export function summarizeLearningInsights(
  records: readonly ProgressRecord[],
  categories: readonly LearningInsightCategory[],
  articles: readonly LearningInsightArticle[],
  visits: readonly VisitRecord[] = [],
) {
  const articlesById = indexArticles(articles);
  const available = [...articlesById.values()];
  const latestProgress = new Map<string, ProgressRecord>();
  const visitedAt = new Map<string, string>();

  for (const visit of [...records, ...visits]) {
    if (!articlesById.has(visit.articleId)) continue;
    const previous = visitedAt.get(visit.articleId);
    if (!previous || visit.lastReadAt > previous) {
      visitedAt.set(visit.articleId, visit.lastReadAt);
    }
  }

  for (const record of records) {
    if (!articlesById.has(record.articleId)) continue;
    const previous = latestProgress.get(record.articleId);
    if (!previous || record.lastReadAt > previous.lastReadAt) {
      latestProgress.set(record.articleId, record);
    }
  }

  const completedIds = new Set(
    [...latestProgress.values()]
      .filter((record) => record.completedAt)
      .map((record) => record.articleId),
  );

  function summarizeGroup(
    members: readonly LearningInsightArticle[],
    entryArticleIds: readonly string[],
  ) {
    const remainingById = new Map<string, LearningInsightArticle>();
    let visited = 0;
    let latestUnfinished: LearningInsightArticle | null = null;
    let latestVisit = "";

    for (const article of members) {
      const lastReadAt = visitedAt.get(article.id);
      if (lastReadAt !== undefined) visited++;
      if (completedIds.has(article.id)) continue;
      remainingById.set(article.id, article);
      if (lastReadAt && lastReadAt > latestVisit) {
        latestUnfinished = article;
        latestVisit = lastReadAt;
      }
    }

    const completed = members.length - remainingById.size;
    const firstEntryId = entryArticleIds.find((id) => remainingById.has(id));
    return {
      total: members.length,
      visited,
      completed,
      inProgress: visited - completed,
      remaining: remainingById.size,
      next:
        latestUnfinished ??
        (firstEntryId ? remainingById.get(firstEntryId) : undefined) ??
        remainingById.values().next().value ??
        null,
    };
  }

  const categoryProgress = categories.map(({ topics, ...category }) => {
    const members = available.filter((article) => article.domainId === category.id);
    return {
      ...category,
      ...summarizeGroup(members, topics.flatMap((topic) => topic.entryArticleIds)),
      topics: topics.map((topic) => ({
        ...topic,
        ...summarizeGroup(
          members.filter((article) => article.topicId === topic.id),
          topic.entryArticleIds,
        ),
      })),
    };
  });

  const distribution = categoryProgress.flatMap<LearningDistributionEntry>((category) => {
    const overseas = category.id === "cross-border"
      ? category.topics.find((topic) => topic.id === overseasTopicId && topic.total > 0)
      : undefined;
    const domain = {
      id: category.id,
      categoryId: category.id,
      title: category.title,
      completed: category.completed - (overseas?.completed ?? 0),
      total: category.total - (overseas?.total ?? 0),
    };
    return overseas
      ? [domain, {
          id: "overseas",
          categoryId: category.id,
          topicId: overseas.id,
          title: overseas.title,
          completed: overseas.completed,
          total: overseas.total,
        }]
      : [domain];
  });

  return {
    visited: visitedAt.size,
    completed: completedIds.size,
    inProgress: visitedAt.size - completedIds.size,
    categories: categoryProgress,
    distribution,
    topCategories: categoryProgress
      .filter((category) => category.completed > 0)
      .sort((a, b) => b.completed - a.completed || b.visited - a.visited),
  };
}
