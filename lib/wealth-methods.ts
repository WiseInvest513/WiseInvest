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
const inkArticle = getArticleRoute({ id: "kraken-ink-points" });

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
    id: "kraken-ink-points", topic: "points", publishedOn: "2026-12-24", term: "long",
    title: "Kraken 海妖 · INK 积分", cardTitle: "海妖 · INK 积分", channel: "kraken",
    image: registrationChannels.kraken.iconSrc, mode: "每日签到",
    condition: "在 Kraken Pro 查看免费签到，领分无需下单",
    reward: "Ink Points", rewardNote: "积分兑换规则尚未公布",
    description: "打开 Kraken Pro 的 Rewards，查看今天能否免费领取 Ink Points。符合条件的交易和持仓也能积累积分，API 交易不计分。",
    keywords: "海妖积分 海妖签到 海妖INK KrakenINK Kraken Pro $INK Ink Points 每日免费积分 Boosts 交易 持仓",
    href: inkArticle + "#h-11", projectHref: "https://inkonchain.com/2027preview",
  },
  {
    id: "xstocks-xpoints", topic: "points", publishedOn: "2026-12-24", term: "long",
    title: "xStocks · xPoints 积分", cardTitle: "xStocks 积分",
    image: "/images/wealth/xstocks.svg", mode: "链上参与",
    condition: "连接自托管钱包，持有合资格的 xStocks，需投入资金",
    reward: "xPoints", rewardNote: "积分无现金价值",
    description: "xPoints 按钱包记录。先核对支持的网络和资产，再比较持有、借贷和提供流动性的成本。xPoints 与交易所账户积分分开累计。",
    keywords: "xStocks积分 xPoints 代币化美股 RWA DeFi LP 借贷 流动性 钱包",
    href: inkArticle + "#h-6", projectHref: "https://defi.xstocks.fi/points?ref=2FMP93I7",
  },
  {
    id: "superteam-earn", publishedOn: "2026-12-14", topic: "participate", title: "在 Superteam Earn 找 Web3 悬赏",
    cardTitle: "Superteam Earn", term: "project", mode: "提交作品",
    condition: "按要求提交写作、设计或开发作品，获选后领取赏金", reward: "按项目公示", rewardNote: "提交作品不保证获奖",
    description: "按写作、设计或开发技能挑任务。先看交付要求、获奖名额和截止日，再估算值得投入多少时间。",
    keywords: "Solana 赏金 接单 自由职业 任务 bounty bounties 内容创作",
    image: "/images/wealth/superteam-earn.png", href: "https://superteam.fun/earn/", source: "打开 Superteam Earn 任务列表",
  },
  {
    id: "ethereum-grants", publishedOn: "2026-12-14", topic: "build", title: "为自己的项目申请以太坊生态资助",
    cardTitle: "以太坊 · 生态资助", term: "project", mode: "申请资助",
    condition: "提交原型、预算和里程碑，获批后按计划推进", reward: "由评审决定", rewardNote: "按获批计划执行",
    description: "从资助目录筛选支持你所做项目的计划，再按要求准备原型、预算和里程碑。是否获批取决于评审。",
    keywords: "创业 以太坊 Ethereum 开源 grant grants 基金会 项目资助 公共物品 开发",
    image: "/images/wealth/eth-purple.svg", href: "https://ethereum.org/zh/community/grants/", source: "浏览以太坊资助目录",
  },
  {
    id: "ethereum-contributing", publishedOn: "2026-12-14", topic: "participate", title: "从翻译和文档开始参与以太坊社区",
    cardTitle: "以太坊 · 社区贡献", term: "long", mode: "持续贡献",
    condition: "选择熟悉的语言和术语，提交译法或使用示例", reward: "积累公开作品", rewardNote: "无固定报酬",
    description: "在 ETHGlossary 审校以太坊术语，提交译法或社区用例。贡献记录可供后续翻译参考，没有固定报酬。",
    keywords: "翻译 以太坊 Ethereum 开源 贡献 文档 社区",
    image: "/images/wealth/eth-rainbow.svg", href: "https://glossary.ethereum.org/", source: "进入 ETHGlossary",
  },
];

// Only the explicitly selected invitation belongs in the directory. It has no published
// closing date. Preserve the policy-specific guide even when the directory changes.
function krakenOffer(policy: ReturnType<typeof latestStartedChannelPolicy>): WealthItem | undefined {
  const channel = registrationChannels.kraken;
  if (!policy || policy.endsOn) return;
  const { benefits } = policy;
  const reward = benefits.items.find(item => item.label === "邀请奖励");
  if (!benefits.summaryText || !reward?.value || !benefits.detailsHref) return;
  return {
    id: policy.id, channel: "kraken", topic: channel.kind, title: channel.name + " · 注册礼",
    cardTitle: "海妖 · 注册礼", image: channel.iconSrc, href: benefits.detailsHref,
    channelOffer: { vipHref: getProductVipApplyHref(channel.name) },
    term: "short", mode: "渠道邀请", description: benefits.summaryText, condition: reward.condition,
    reward: reward.value, rewardNote: "Wise 渠道奖励", keywords: "注册 入金 交易 会员 VIP " + reward.label,
  };
}

export function getWealthDirectoryItems(now: number): WealthItem[] {
  const offer = krakenOffer(latestStartedChannelPolicy(registrationChannels.kraken.name, channelBenefitDate(new Date(now))));
  return offer && wealthFeaturedIds.includes(offer.id) ? [...wealthMethods, offer] : wealthMethods;
}

// Keep previously shared project URLs stable after a featured pair rotates.
const invitationIds = new Set(["kraken-channel-2026-12"]);
export const wealthProjects = [...wealthMethods, ...channelBenefitPolicies[registrationChannels.kraken.name]
  .filter(policy => invitationIds.has(policy.id))
  .flatMap(policy => krakenOffer(policy) ?? [])];

export function getWealthProject(id: string) {
  return wealthProjects.find(entry => entry.id === id);
}

// Search the same public catalog as the page. A specific task opens its filtered results.
export function getWealthSearchLinks(query: string) {
  const term = query.trim();
  const specific = /空投|积分|签到|xstocks|xpoints|ink\s*points|airdrop|短期|长期|短线|长线|累计交易|入金留存|活动|返现|开户礼|奖励|入金券|现金券|悬赏|接单|项目|资助|交易赛|交易量|成交量|刷量|抽奖|grant|bounty/i.test(term);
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
