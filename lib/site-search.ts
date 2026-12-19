import { containsName, matchPlatformNames, normalizeSearchTerm as normalize, platformNames } from "./platform-identities";
import { platforms, type Platform } from "./platforms";
import { guideIntent } from "./guide-intent";

export type SearchGroup = "常用入口" | "产品专题" | "财富中心" | "问答中心" | "市场动态" | "新手问题" | "文章教程" | "福利产品" | "虚拟 U 卡" | "工具";

export type SearchEntry = {
  id: string;
  label: string;
  description: string;
  searchText: string;
  group: SearchGroup;
  priority: number;
  platformSlug?: string;
  articleId?: string;
};

const defaultGroups: SearchGroup[] = ["常用入口", "问答中心", "市场动态", "产品专题", "财富中心", "新手问题", "文章教程", "福利产品", "虚拟 U 卡", "工具"];
const productGroups: SearchGroup[] = ["产品专题", "财富中心", "文章教程", "问答中心", "市场动态", "福利产品", "虚拟 U 卡", "新手问题", "工具", "常用入口"];
const previewLimits: Record<SearchGroup, number> = { "问答中心": 3, "市场动态": 2, "产品专题": 3, "财富中心": 2, "文章教程": 5, "福利产品": 2, "虚拟 U 卡": 2, "新手问题": 2, "工具": 3, "常用入口": 2 };
type SearchOptions = { preview?: boolean; expandedGroups?: SearchGroup[]; linkedIds?: readonly string[]; preferredGroup?: SearchGroup };
export function matchSearchPlatforms(query: string): Platform[] {
  return matchPlatformNames(platforms, query, true);
}

const topicAliases: Record<string, string[]> = {
  dca: ["定投"], 定投: ["dca"],
  纳指: ["nasdaq", "qqq", "纳斯达克", "蓝皮书"],
  nasdaq: ["纳指", "纳斯达克", "qqq", "蓝皮书"],
  标普: ["s&p 500", "sp500", "spy", "voo", "蓝皮书"],
};
const actionTerms = [
  ["补填", "补绑", "补邀请码", "老用户", "老账户"],
  ["注册", "开户", "开卡", "认证", "kyc"],
  ["入金", "充值", "deposit"],
  ["出金", "提现", "转出", "withdraw"],
  ["邀请码", "推荐码", "返佣", "福利", "referral"],
  ["手续费", "费率", "费用", "fee"],
  ["交易量", "刷量", "成交额", "交易赛", "交易大赛", "抽奖大赛"],
  ["对比", "比较", "区别", "vs"],
];

export function expandSearchQuery(query: string, matched = matchSearchPlatforms(query)): string[] {
  const text = normalize(query);
  if (!text) return [];
  const tokens = text.split(/\s+/);
  const names = matched.flatMap(platformNames);
  return [...new Set([text, ...tokens, ...tokens.flatMap(token => topicAliases[token] ?? []), ...names])];
}

export function getSearchResults<T extends SearchEntry>(items: T[], query: string, options: SearchOptions = {}) {
  const text = normalize(query);
  const matchedPlatforms = matchSearchPlatforms(text);
  const intent = guideIntent(text, matchedPlatforms);
  const highlightTerms = expandSearchQuery(text, matchedPlatforms);
  const activeNames = matchedPlatforms.flatMap(platformNames);
  const articleIds = new Set(matchedPlatforms.flatMap(platform => [platform.mainArticleId,
    ...platform.sections.filter(section => !section.shared).flatMap(section => section.articleIds)]));
  const mainArticleIds = new Set(matchedPlatforms.map(platform => platform.mainArticleId));
  const actions = actionTerms.filter(terms => terms.some(term => text.includes(term)));
  const { preferredGroup } = options;
  const order: SearchGroup[] = matchedPlatforms.length ? productGroups : preferredGroup
    ? [preferredGroup, ...defaultGroups.filter(group => group !== preferredGroup)] : defaultGroups;

  const ranked = items.flatMap(item => {
    if (!text) return [{ item, score: item.priority }];
    if (item.articleId && intent?.exclude?.includes(item.articleId)) return [];
    if (intent?.articleId && item.articleId === intent.articleId) return [{ item, score: item.priority }];
    const label = normalize(item.label);
    const haystack = normalize(`${item.label} ${item.description} ${item.searchText}`);
    const matches = highlightTerms.filter(term => haystack.includes(term));
    const isProduct = matchedPlatforms.some(platform => platform.slug === item.platformSlug);
    const isMember = Boolean(item.articleId && articleIds.has(item.articleId));
    const linked = options.linkedIds?.includes(item.articleId ?? item.id);
    if (matchedPlatforms.length) {
      if (item.platformSlug && !isProduct) return [];
      if (!linked && !isProduct && !isMember && !activeNames.some(name => containsName(haystack, name))) return [];
    } else if (!linked && !matches.length) return [];

    const titleMatches = highlightTerms.filter(term => label.includes(term));
    const actionScore = actions.reduce((score, terms) => score + (terms.some(term => label.includes(term)) ? 90
      : terms.some(term => haystack.includes(term)) ? 15 : 0), 0);
    const mainBoost = !actions.length && item.articleId && mainArticleIds.has(item.articleId) ? 100 : 0;
    return [{ item, score: item.priority + titleMatches.length * 20 + matches.length * 8 + actionScore + mainBoost + (linked ? 80 : 0) + (isMember ? 60 : 0) + (isProduct ? 1000 : 0) }];
  }).sort((a, b) => b.score - a.score);

  // The same flattened order powers both rendering and Enter, so the first
  // visible result is always the result opened from the input.
  const direct = intent?.articleId ? ranked.find(({ item }) => item.articleId === intent.articleId)?.item : undefined;
  const groups = order.map(group => {
    const allItems = ranked.filter(entry => entry.item !== direct && entry.item.group === group).map(entry => entry.item);
    // A closed search is a short set of starting points, not the full catalog.
    const limit = !text ? (group === "常用入口" ? 6 : group === "新手问题" ? 3 : 0) : previewLimits[group];
    const showAll = options.preview === false || options.expandedGroups?.includes(group);
    return { group, direct: false, totalCount: allItems.length, items: showAll ? allItems : allItems.slice(0, limit) };
  })
    .filter(group => group.items.length);
  if (direct) groups.unshift({ group: direct.group, direct: true, totalCount: 1, items: [direct] });
  const articleCount = ranked.filter(entry => entry.item.group === "文章教程").length;
  return { matchedPlatforms, highlightTerms, groups, articleCount, intent, items: groups.flatMap(group => group.items) };
}
