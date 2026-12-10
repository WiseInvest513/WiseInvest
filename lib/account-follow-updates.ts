import { collectRecentArticleUpdates } from "./account-article-updates";
import { articleCategoryIcons } from "./article-icons";
import { getArticleIdByPath, getArticleRoute } from "./article-routes";
import { getArticleTaxonomy, primaryArticleDomains } from "./article-taxonomy";
import { getAllArticles, type AnyArticle } from "./articles";

export type AccountFollowTopic = { id: string; title: string; href: string; icon?: string };
export type AccountFollowUpdate = {
  topicId: string;
  title: string;
  href: string;
  date: string;
  kind: "published" | "updated";
};

export type AccountFollowSnapshot = {
  followedTopicIds: string[];
  updates: AccountFollowUpdate[];
};

export const accountFollowTopics: readonly AccountFollowTopic[] = primaryArticleDomains.map(
  ({ id, title, entryPath, iconKey }) => ({ id, title, href: entryPath, icon: articleCategoryIcons[iconKey as keyof typeof articleCategoryIcons] }),
);

const topicIds = new Set(accountFollowTopics.map(topic => topic.id));
const updatesLimit = 3;

export function isAccountFollowTopic(topicId: unknown): topicId is string {
  return typeof topicId === "string" && topicIds.has(topicId);
}

export function buildAccountFollowUpdates(
  articles: readonly AnyArticle[],
  followedTopicIds: readonly string[],
  now: Date,
): AccountFollowUpdate[] {
  const followed = new Set(followedTopicIds.filter(isAccountFollowTopic));
  if (!followed.size) return [];

  const updates: AccountFollowUpdate[] = [];
  for (const { article, date, kind } of collectRecentArticleUpdates(articles, now)) {
    const topicId = getArticleTaxonomy(article.id)?.domainId;
    if (!topicId || !followed.has(topicId)) continue;
    const href = getArticleRoute(article);
    if (getArticleIdByPath(href) !== article.id) continue;
    updates.push({ topicId, title: article.title, href, date, kind });
    if (updates.length === updatesLimit) break;
  }
  return updates;
}

export function getAccountFollowSnapshot(followedTopicIds: string[]): AccountFollowSnapshot {
  const current = followedTopicIds.filter(isAccountFollowTopic);
  return {
    followedTopicIds: current,
    updates: current.length ? buildAccountFollowUpdates(getAllArticles(), current, new Date()) : [],
  };
}
