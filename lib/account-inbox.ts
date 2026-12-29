import { changelogEntries, getChangelogPath } from "./changelog";
import { collectRecentArticleUpdates } from "./account-article-updates";
import { inboxTopics, isAccountFollowTopic } from "./account-follow-updates";
import { getArticleRoute, getArticleStorageKey } from "./article-routes";
import { getArticleSeriesMemberships } from "./article-series";
import { getArticleTaxonomy } from "./article-taxonomy";
import type { AnyArticle } from "./articles";
import { channelBenefitDate } from "./registration-benefits";
import { mindsetIds } from "./wealth-catalog";
import { wealthHref, wealthStatus } from "./wealth";
import { wealthMethods } from "./wealth-methods";

export type InboxMessage = {
  key: string; title: string; href: string; date: string; source: string;
  kind: "新发布" | "有更新" | "新活动" | "新指南" | "重要版本"; read: boolean;
};
export type InboxSnapshot = {
  followedTopicIds: string[]; messages: InboxMessage[]; muted: boolean; unread: number;
};
type Favorite = { contentKey: string; favoritedAt: Date | null };

// New releases go above this immutable marker. If it is absent, fail closed:
// no historical release, including the feature rollout, is ever broadcast.
const rollout = "2026-12-29-version-inbox";

function releaseNotices(read: Set<string>, now: Date): InboxMessage[] {
  const boundary = changelogEntries.findIndex(item => item.slug === rollout);
  const notices = new Map<string, InboxMessage>();
  for (const item of changelogEntries.slice(0, Math.max(0, boundary))) {
    const notice = item.notice;
    if (notice?.important !== true || !["invest", "ticks"].includes(notice.site) ||
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(notice.publishedAt) ||
        !/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(item.slug) || !item.slug.startsWith(item.date + "-")) continue;
    const published = new Date(notice.publishedAt);
    const age = now.getTime() - published.getTime();
    if (!Number.isFinite(age) || age < 0 || age >= 30 * 86400000 ||
        channelBenefitDate(published) !== item.date || item.date < "2026-12-29") continue;
    const key = "release:" + notice.site + ":" + item.slug;
    if (notices.has(key)) continue;
    notices.set(key, {
      key, title: item.title, date: item.date, href: getChangelogPath(item.slug),
      source: notice.site === "ticks" ? "WiseTicks" : "Wise Invest",
      kind: "重要版本", read: read.has(key),
    });
  }
  return Array.from(notices.values());
}

// Build once per item even when a category, a series and a follow all match.
// Keep private state (read receipts and subscriptions) out of public content.
export function getInbox(
  articles: readonly AnyArticle[], topics: string[], favorites: Favorite[], read: Set<string>,
  muted: boolean, now: Date,
): InboxSnapshot {
  const followedTopicIds = topics.filter(isAccountFollowTopic);
  const saved = new Map(favorites.flatMap(f => f.favoritedAt ? [[f.contentKey, channelBenefitDate(f.favoritedAt)] as const] : []));
  const messages = releaseNotices(read, now);
  for (const { article, kind, date } of collectRecentArticleUpdates(articles, now)) {
    const taxonomy = getArticleTaxonomy(article.id);
    const follow = inboxTopics.find(t => followedTopicIds.includes(t.id) &&
      (t.id === taxonomy?.domainId || (t.id === "wealth-mindset" && mindsetIds.includes(article.id))));
    const savedBefore = (key: string) => saved.has(key) && saved.get(key)! <= date;
    let source = follow?.title;
    if (!source && taxonomy) {
      if (savedBefore(taxonomy.topicId)) source = taxonomy.topic.title;
      else if (savedBefore(taxonomy.domainId)) source = taxonomy.domain.title;
    }
    if (!source && kind === "updated" && savedBefore(getArticleStorageKey(article))) source = "收藏文章";
    if (!source && saved.size) {
      source = getArticleSeriesMemberships(article.id).find(s => savedBefore("/articles/series/" + s.id))?.title;
    }
    if (!source) continue;
    const key = "article:" + article.id + ":" + date;
    messages.push({ key, date, title: article.title, href: getArticleRoute(article), source,
      kind: kind === "published" ? "新发布" : "有更新", read: read.has(key) });
  }
  for (const item of wealthMethods) {
    const topic = inboxTopics.find(t => t.id === "wealth-" + item.topic);
    if (!topic || !followedTopicIds.includes(topic.id)) continue;
    if (item.publishedOn && !item.end) {
      const key = "guide:" + item.id + ":" + item.publishedOn;
      const today = channelBenefitDate(now);
      const age = Date.parse(today) - Date.parse(item.publishedOn);
      if (age >= 0 && age <= 30 * 86400000) {
        messages.push({ key, date: item.publishedOn, href: wealthHref(item), title: item.title,
          source: topic.title, kind: "新指南", read: read.has(key) });
      }
      continue;
    }
    if (!item.start || wealthStatus(item, now.getTime()) !== "active") continue;
    const key = "wealth:" + item.id;
    messages.push({ key, date: channelBenefitDate(new Date(item.start)), href: wealthHref(item),
      title: item.title, source: topic.title, kind: "新活动", read: read.has(key) });
  }
  messages.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
  return { followedTopicIds, messages, muted, unread: muted ? 0 : messages.filter(m => !m.read).length };
}
