import { platforms, type Platform } from "./platforms";

export type SearchGroup = "常用入口" | "产品专题" | "财富中心" | "新手问题" | "文章教程" | "福利产品" | "虚拟 U 卡" | "工具";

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

const defaultGroups: SearchGroup[] = ["常用入口", "产品专题", "财富中心", "新手问题", "文章教程", "福利产品", "虚拟 U 卡", "工具"];
const productGroups: SearchGroup[] = ["产品专题", "财富中心", "文章教程", "福利产品", "虚拟 U 卡", "新手问题", "工具", "常用入口"];
const genericAliases = new Set(["冷钱包", "钱包卡"]);
const previewLimits: Record<SearchGroup, number> = { "产品专题": 3, "财富中心": 2, "文章教程": 5, "福利产品": 2, "虚拟 U 卡": 2, "新手问题": 2, "工具": 3, "常用入口": 2 };
type SearchOptions = { preview?: boolean; expandedGroups?: SearchGroup[] };
const normalize = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Product names come from the same directory as the landing pages. Generic
// category aliases may help directory filtering, but must not identify a brand.
const identities = platforms.map(platform => ({
  platform,
  names: [...new Set([platform.slug.replace(/-/g, " "), platform.name, ...platform.aliases]
    .map(normalize).filter(name => !genericAliases.has(name)))],
}));

function namePattern(name: string) {
  return new RegExp(`(?<![a-z0-9])${escapePattern(name)}(?![a-z0-9])`, "g");
}

function containsName(text: string, name: string) {
  return namePattern(name).test(text);
}

export function matchSearchPlatforms(query: string): Platform[] {
  const text = normalize(query);
  if (!text) return [];
  const matches = identities.flatMap(({ platform, names }) => {
    // Wise Invest and its other sites are not the Wise transfer account.
    if (platform.slug === "wise" && /\bwise\s+(invest|vip|etf|ipo|chain|crypto|sim|witness|hold)\b/.test(text)) return [];
    return names.flatMap(name => [...text.matchAll(namePattern(name))].map(match => ({
      platform, start: match.index, end: match.index + name.length,
    })));
  });
  // A longer identity at the same position wins: "Bitget Wallet" is a card,
  // not the exchange. Separate mentions in a comparison still keep both.
  const specific = matches.filter(match => !matches.some(other =>
    other.platform.slug !== match.platform.slug && other.start <= match.start && other.end >= match.end
    && other.end - other.start > match.end - match.start));
  if (specific.length) return [...new Map(specific.map(match => [match.platform.slug, match.platform])).values()];
  // Support typing a brand prefix without turning arbitrary substrings such
  // as "investigate" into Gate or "otherwise" into Wise.
  if (!/^[a-z0-9]{3,}$/.test(text)) return [];
  return identities.filter(({ names }) => names.some(name => name.startsWith(text))).map(({ platform }) => platform);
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
  const names = identities.filter(({ platform }) => matched.some(item => item.slug === platform.slug)).flatMap(item => item.names);
  return [...new Set([text, ...tokens, ...tokens.flatMap(token => topicAliases[token] ?? []), ...names])];
}

export function getSearchResults<T extends SearchEntry>(items: T[], query: string, options: SearchOptions = {}) {
  const text = normalize(query);
  const matchedPlatforms = matchSearchPlatforms(text);
  const highlightTerms = expandSearchQuery(text, matchedPlatforms);
  const activeNames = identities.filter(({ platform }) => matchedPlatforms.some(item => item.slug === platform.slug)).flatMap(item => item.names);
  const articleIds = new Set(matchedPlatforms.flatMap(platform => [platform.mainArticleId,
    ...platform.sections.filter(section => !section.shared).flatMap(section => section.articleIds)]));
  const mainArticleIds = new Set(matchedPlatforms.map(platform => platform.mainArticleId));
  const actions = actionTerms.filter(terms => terms.some(term => text.includes(term)));
  const order = matchedPlatforms.length ? productGroups : defaultGroups;

  const ranked = items.flatMap(item => {
    if (!text) return [{ item, score: item.priority }];
    const label = normalize(item.label);
    const haystack = normalize(`${item.label} ${item.description} ${item.searchText}`);
    const matches = highlightTerms.filter(term => haystack.includes(term));
    const isProduct = matchedPlatforms.some(platform => platform.slug === item.platformSlug);
    const isMember = Boolean(item.articleId && articleIds.has(item.articleId));
    if (matchedPlatforms.length) {
      if (item.platformSlug && !isProduct) return [];
      if (!isProduct && !isMember && !activeNames.some(name => containsName(haystack, name))) return [];
    } else if (!matches.length) return [];

    const titleMatches = highlightTerms.filter(term => label.includes(term));
    const actionScore = actions.reduce((score, terms) => score + (terms.some(term => label.includes(term)) ? 90
      : terms.some(term => haystack.includes(term)) ? 15 : 0), 0);
    const mainBoost = !actions.length && item.articleId && mainArticleIds.has(item.articleId) ? 100 : 0;
    return [{ item, score: item.priority + titleMatches.length * 20 + matches.length * 8 + actionScore + mainBoost + (isMember ? 60 : 0) + (isProduct ? 1000 : 0) }];
  }).sort((a, b) => b.score - a.score);

  // The same flattened order powers both rendering and Enter, so the first
  // visible result is always the result opened from the input.
  const groups = order.map(group => {
    const allItems = ranked.filter(entry => entry.item.group === group).map(entry => entry.item);
    // A closed search is a short set of starting points, not the full catalog.
    const limit = !text ? (group === "常用入口" ? 6 : group === "新手问题" ? 3 : 0) : previewLimits[group];
    const showAll = options.preview === false || options.expandedGroups?.includes(group);
    return { group, totalCount: allItems.length, items: showAll ? allItems : allItems.slice(0, limit) };
  })
    .filter(group => group.items.length);
  const articleCount = ranked.filter(entry => entry.item.group === "文章教程").length;
  return { matchedPlatforms, highlightTerms, groups, articleCount, items: groups.flatMap(group => group.items) };
}
