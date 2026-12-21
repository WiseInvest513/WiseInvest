import { getArticleRoute } from "./article-routes";
import { getProductVipApplyHref } from "./article-vip-invitation";
import { platforms } from "./platforms";
import { channelBenefitDate, channelBenefitPolicies, latestStartedChannelPolicy } from "./registration-benefits";
import { registrationChannels } from "./registration-channels";
import { matchesWealthItem, wealthFeaturedIds, wealthTopics, type WealthItem } from "./wealth";

// The end is inclusive. Use the platform's exact time when one is published.
function windowInShanghai(start: string, end: string) {
  return {
    startsOn: start.replace("T", " "),
    start: Date.parse(start + (start.includes("T") ? "" : "T00:00:00") + "+08:00"),
    end: Date.parse(end + (end.includes("T") ? "" : "T23:59:59") + ".999+08:00"),
    deadline: end.replace("T", " "),
  };
}

// Evergreen referrals have no registration deadline. Keep them in 福利中心.
const channelEvents = Object.entries(registrationChannels).flatMap(([key, channel]) =>
  (channelBenefitPolicies[channel.name] ?? []).flatMap<WealthItem>(policy => {
    const { endsOn, benefits } = policy;
    if (!endsOn || !benefits.detailsHref || !benefits.summaryText) return [];
    return [{
      term: policy.wealth?.term, mode: policy.wealth?.mode, artwork: policy.wealth?.artwork,
      channel: key, condition: policy.wealth?.condition ?? benefits.items[0]?.condition,
      reward: policy.wealth?.reward ?? benefits.items[0]?.value, rewardNote: policy.wealth?.rewardNote ?? benefits.items[0]?.label,
      id: policy.id, topic: channel.kind, title: channel.name + " · " + benefits.title,
      cardTitle: channel.name + " · " + benefits.title.replace(/^\d{1,2}\s*月/, ""),
      image: channel.iconSrc, href: benefits.detailsHref, description: benefits.summaryText,
      keywords: [key, ...(platforms.find(platform => platform.channelId === key)?.aliases ?? []), ...benefits.items.map(item => item.label)].join(" "),
      ...windowInShanghai(policy.startsOn, endsOn),
    }];
  })
);

const kraken = getArticleRoute({ id: "kraken-december-2026" });
export const wealthMethods: WealthItem[] = [
  {
    id: "kraken-apac-2026-12", topic: "exchange", title: "Kraken 海妖 · 亚太期货交易赛",
    channel: "kraken", cardTitle: "海妖 · 亚太期货赛", term: "short", mode: "累计交易",
    condition: "报名后合格成交满 1 万美元，按排名分奖，交易可能亏损",
    reward: "最高 700 USDG", rewardNote: "个人奖金",
    description: "报名后合格期货成交额满 1 万美元才有排名资格。总奖池 10,000 USDG，个人按最终名次分奖，交易可能亏损。",
    keywords: "交易量 成交量 刷量 刷交易量 交易大赛 Kraken Pro USDG 手续费 排名 周杰伦",
    image: "/kraken-logo.jpg", href: kraken + "#h-3",
    // https://www.kraken.com/legal/vipsuite-10kusdg-futures-trading-competition-12-26-terms
    ...windowInShanghai("2026-12-03T19:00:00", "2026-12-18T07:59:59"),
  },
  {
    id: "kraken-prop-2026-12", topic: "exchange", title: "Kraken 海妖 · Prop 节日抽奖",
    channel: "kraken", cardTitle: "海妖 · Prop 抽奖", term: "short", mode: "报名抽奖",
    condition: "符合资格可免费报名，共 100 个中奖名额",
    reward: "$100 – $20,000", rewardNote: "中奖金额",
    description: "符合地区和年龄要求可免费参加。总奖池 5 万美元，共抽 100 人，每人最多中一份，未中奖没有奖金。",
    keywords: "考试号 节日抽奖 海妖抽奖 免费参与",
    image: "/kraken-logo.jpg", href: kraken + "#h-2",
    // https://www.kraken.com/legal/pro-prop-eval-sweepstakes-12-26-terms
    ...windowInShanghai("2026-12-02T08:00:00", "2026-12-16T07:59:59"),
  },
  ...channelEvents,
  {
    id: "superteam-earn", publishedOn: "2026-12-14", topic: "participate", title: "在 Superteam Earn 找 Web3 悬赏",
    cardTitle: "Superteam Earn", term: "project", mode: "提交作品",
    condition: "按要求提交写作、设计或开发作品，获选后领取赏金", reward: "按项目公示", rewardNote: "提交作品不保证获奖",
    description: "按写作、设计或开发技能挑任务。先看交付要求、获奖名额和截止日，再估算值得投入多少时间。",
    keywords: "Solana 赏金 接单 自由职业 任务 bounty bounties 内容创作",
    image: "/images/wealth/superteam-earn.png", href: "https://superteam.fun/earn/", source: "Superteam Earn",
  },
  {
    id: "ethereum-grants", publishedOn: "2026-12-14", topic: "build", title: "为自己的项目申请以太坊生态资助",
    cardTitle: "以太坊 · 生态资助", term: "project", mode: "申请资助",
    condition: "提交原型、预算和里程碑，获批后按计划推进", reward: "由评审决定", rewardNote: "按获批计划执行",
    description: "从资助目录筛选支持你所做项目的计划，再按要求准备原型、预算和里程碑。是否获批取决于评审。",
    keywords: "创业 以太坊 Ethereum 开源 grant grants 基金会 项目资助 公共物品 开发",
    image: "/images/wealth/eth-purple.svg", href: "https://ethereum.org/zh/community/grants/", source: "Ethereum.org",
  },
  {
    id: "ethereum-contributing", publishedOn: "2026-12-14", topic: "participate", title: "从翻译和文档开始参与以太坊社区",
    cardTitle: "以太坊 · 社区贡献", term: "long", mode: "持续贡献",
    condition: "参与翻译与文档修订，保留公开记录，无固定报酬", reward: "积累公开作品", rewardNote: "无固定报酬",
    description: "选一段熟悉的内容试译，按社区流程提交和修改。可以积累公开作品，参与贡献本身没有报酬保证。",
    keywords: "翻译 以太坊 Ethereum 开源 贡献 文档 社区",
    image: "/images/wealth/eth-rainbow.svg", href: "https://ethereum.org/zh/contributing/", source: "Ethereum.org",
  },
];

// Only the explicitly selected invitation belongs in the directory. It has no published
// closing date, so link to the partner offer without creating a dated campaign or sitemap URL.
export function getWealthDirectoryItems(now: number): WealthItem[] {
  const channel = registrationChannels.kraken;
  const policy = latestStartedChannelPolicy(channel.name, channelBenefitDate(new Date(now)));
  if (!policy || policy.endsOn || !wealthFeaturedIds.includes(policy.id)) return wealthMethods;
  const { benefits } = policy;
  const reward = benefits.items.find(item => item.label === "邀请奖励");
  if (!benefits.summaryText || !reward?.value) return wealthMethods;
  return [...wealthMethods, {
    id: policy.id, channel: "kraken", topic: channel.kind, title: channel.name + " · 注册礼",
    cardTitle: "海妖 · 注册礼", image: channel.iconSrc, href: "/perk/crypto#product-kraken",
    channelOffer: { vipHref: getProductVipApplyHref(channel.name) },
    mode: "渠道邀请", description: benefits.summaryText, condition: reward.condition,
    reward: reward.value, rewardNote: "Wise 渠道奖励", keywords: "注册 入金 交易 会员 VIP " + reward.label,
  }];
}

// Search the same public catalog as the page. A specific task opens its filtered results.
export function getWealthSearchLinks(query: string) {
  const term = query.trim();
  const specific = /短线|长线|累计交易|入金留存|活动|返现|开户礼|奖励|入金券|现金券|悬赏|接单|项目|资助|交易赛|交易量|成交量|刷量|抽奖|grant|bounty/i.test(term);
  const matches = specific ? getWealthDirectoryItems(Date.now()).filter(item => matchesWealthItem(item, term)) : [];
  const topics = matches.length ? wealthTopics.filter(topic => matches.some(item => item.topic === topic.id)) : wealthTopics;
  return [
    { id: "wealth-center", group: "常用入口" as const, label: "财富中心", href: "/wealth", description: "财富方式 · 查找赚钱机会，核对参与成本", searchText: "怎么赚钱 如何赚钱 赚钱方法 赚钱方式 赚钱机会 赚钱策略 赚钱的方式" },
    { id: "wealth-mindset", group: "常用入口" as const, label: "财富思维", href: "/wealth/mindset", description: "从收入来源、复利与风险理解财富积累", searchText: "赚钱思维 财富观 赚钱逻辑 财富自由" },
    ...topics.map(topic => {
      const filtered = matches.length > 0 && term !== topic.name;
      const params = new URLSearchParams({ topic: topic.id });
      if (filtered) params.set("q", term);
      return {
        id: "wealth-" + topic.id, group: "财富中心" as const, label: topic.name, href: "/wealth?" + params,
        description: matches.length === 1 ? matches[0].title + " · 查看条件" : topic.description,
        searchText: filtered ? term : topic.keywords,
      };
    }),
  ].map(item => ({ ...item, priority: 88 }));
}
