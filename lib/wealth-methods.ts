import { articleCategoryIcons } from "./article-icons";
import { getArticleRoute } from "./article-routes";
import { platforms } from "./platforms";
import { channelBenefitPolicies } from "./registration-benefits";
import { registrationChannels } from "./registration-channels";
import { matchesWealthItem, wealthTopics, type WealthItem } from "./wealth";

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
    const feature = policy.wealth?.feature;
    const tier = feature && policy.wealth?.tiers[feature.tier];
    return [{
      feature: feature && tier ? { ...feature, value: tier.value } : undefined,
      channel: key, condition: policy.wealth?.condition ?? benefits.items[0]?.condition,
      reward: policy.wealth?.reward ?? benefits.items[0]?.value, rewardNote: policy.wealth?.rewardNote ?? benefits.items[0]?.label,
      id: policy.id, topic: channel.kind, title: channel.name + " · " + benefits.title,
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
    channel: "kraken", condition: "报名后合格成交额满 1 万美元", reward: "个人最高 700 USDG", rewardNote: "第 21–50 名各 35 USDG",
    description: "报名后合格期货成交额满 1 万美元才有排名资格。总奖池 10,000 USDG，个人按最终名次分奖，交易可能亏损。",
    keywords: "交易量 成交量 刷量 刷交易量 交易大赛 Kraken Pro USDG 手续费 排名 周杰伦",
    image: registrationChannels.kraken.iconSrc, href: kraken + "#h-3",
    // https://www.kraken.com/legal/vipsuite-10kusdg-futures-trading-competition-12-26-terms
    ...windowInShanghai("2026-12-03T19:00:00", "2026-12-18T07:59:59"),
  },
  {
    id: "kraken-prop-2026-12", topic: "exchange", title: "Kraken 海妖 · Prop 节日抽奖",
    channel: "kraken", condition: "有免费通道，无需购买考核", reward: "$100 – $20,000", rewardNote: "100 个名额，仅中奖者可得",
    description: "符合地区和年龄要求可免费参加。总奖池 5 万美元，共抽 100 人，每人最多中一份，未中奖没有奖金。",
    keywords: "考试号 节日抽奖 海妖抽奖 免费参与",
    image: registrationChannels.kraken.iconSrc, href: kraken + "#h-2",
    // https://www.kraken.com/legal/pro-prop-eval-sweepstakes-12-26-terms
    ...windowInShanghai("2026-12-02T08:00:00", "2026-12-16T07:59:59"),
  },
  ...channelEvents,
  {
    id: "superteam-earn", publishedOn: "2026-12-14", topic: "participate", title: "在 Superteam Earn 找 Web3 悬赏",
    condition: "写作、设计或开发交付", reward: "按项目公示", rewardNote: "提交作品不保证获奖",
    description: "按写作、设计或开发技能挑任务。先看交付要求、获奖名额和截止日，再估算值得投入多少时间。",
    keywords: "Solana 赏金 接单 自由职业 任务 bounty bounties 内容创作",
    image: articleCategoryIcons.onchain, href: "https://superteam.fun/earn/", source: "Superteam Earn",
  },
  {
    id: "ethereum-grants", publishedOn: "2026-12-14", topic: "build", title: "为自己的项目申请以太坊生态资助",
    condition: "准备原型、预算与里程碑", reward: "由评审决定", rewardNote: "按获批计划执行",
    description: "从资助目录筛选支持你所做项目的计划，再按要求准备原型、预算和里程碑。是否获批取决于评审。",
    keywords: "创业 以太坊 Ethereum 开源 grant grants 基金会 项目资助 公共物品 开发",
    image: articleCategoryIcons.crypto, href: "https://ethereum.org/zh/community/grants/", source: "Ethereum.org",
  },
  {
    id: "ethereum-contributing", publishedOn: "2026-12-14", topic: "participate", title: "从翻译和文档开始参与以太坊社区",
    condition: "按社区流程提交翻译", reward: "积累公开作品", rewardNote: "无固定报酬",
    description: "选一段熟悉的内容试译，按社区流程提交和修改。可以积累公开作品，参与贡献本身没有报酬保证。",
    keywords: "翻译 以太坊 Ethereum 开源 贡献 文档 社区",
    image: articleCategoryIcons.web, href: "https://ethereum.org/zh/contributing/", source: "Ethereum.org",
  },
];

// Search the same public catalog as the page. A specific task opens its filtered results.
export function getWealthSearchLinks(query: string) {
  const term = query.trim();
  const specific = /活动|返现|开户礼|奖励|入金券|现金券|悬赏|接单|项目|资助|交易赛|交易量|成交量|刷量|抽奖|grant|bounty/i.test(term);
  const matches = specific ? wealthMethods.filter(item => matchesWealthItem(item, term)) : [];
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
