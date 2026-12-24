export const wealthTopics = [
  { id: "exchange", sector: "加密", name: "交易所活动", description: "交易赛的报名资格、合格成交量和手续费", keywords: "交易所短期活动 短期活动 交易所奖励" },
  { id: "broker", sector: "券商", name: "券商奖励", description: "核对开户返现、入金门槛与资金留存期", keywords: "券商返现 券商开户奖励 券商入金 券商活动 入金奖励 开户礼 入金返现 入资 港美股 港股券商" },
  { id: "points", sector: "加密", name: "空投与积分", description: "查找免费签到和链上积分项目，比较参与成本与奖励条件", keywords: "空投 积分 airdrop 积分计划" },
  { id: "participate", sector: "Web3", name: "Web3 参与", description: "从内容悬赏、翻译和社区任务开始参与项目", keywords: "Web3 项目 Web3项目 参与项目 项目参与 参与 Web3 项目 Web3赚钱" },
  { id: "build", sector: "Web3", name: "项目建设", description: "寻找适合自己项目的 Web3 开发资助", keywords: "Web3 项目 Web3项目 建设项目 Web3 建设 开发者 grant grants 以太坊 Ethereum" },
] as const;

export const wealthTerms = { short: "短期", long: "长期", project: "项目制" } as const;
export type WealthTerm = keyof typeof wealthTerms;

export type WealthSection = "methods" | "mindset";
export type WealthTopic = (typeof wealthTopics)[number]["id"];
export type WealthItem = {
  id: string;
  topic: WealthTopic | "mindset";
  title: string;
  description: string;
  keywords: string;
  image: string;
  href: string;
  source?: string;
  projectHref?: string;
  publishedOn?: string;
  term?: WealthTerm;
  mode?: string;
  cardTitle?: string;
  artwork?: string;
  startsOn?: string;
  channel?: string;
  condition?: string;
  reward?: string;
  rewardNote?: string;
  start?: number;
  end?: number;
  deadline?: string;
  channelOffer?: { vipHref?: string };
};

export function wealthHref(item: WealthItem) {
  return item.topic === "mindset" ? item.href : "/wealth/" + item.id;
}

// One editorial pair per issue. Never promote a different offer just because it expires next.
export const wealthFeaturedIds: readonly [string, string] = ["chief-2026-12", "kraken-channel-2026-12"];

export function wealthFeatures(items: WealthItem[], now: number): WealthItem[] {
  const [lead, secondary] = wealthFeaturedIds.map(id => items.find(item => item.id === id));
  const available = (item: WealthItem) => {
    const status = wealthStatus(item, now);
    return status === "active" || (item.channelOffer && status === "guide");
  };
  return lead && secondary && lead !== secondary && available(lead) && available(secondary)
    ? [lead, secondary] : [];
}

export function wealthShareText(item: WealthItem, now: number) {
  const status = wealthStatus(item, now);
  const time = item.deadline
    ? [status === "ended" ? "本期已结束" : status === "upcoming" ? "即将开始" : "活动进行中",
      "开始时间　" + item.startsOn, "截止时间　" + item.deadline + "（北京时间）"]
    : [item.channelOffer ? "渠道注册礼 · 请先核对邀请关系和账户资格" : "项目指南 · " + item.mode];
  return [item.title, ...time, item.description].join("\n");
}

function normalize(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/[\s,，]/g, "");
}

export function matchesWealthItem(item: WealthItem, query: string) {
  const topic = wealthTopics.find(entry => entry.id === item.topic);
  const tags = topic ? topic.name + " " + topic.keywords + " 财富方式 赚钱方法 怎么赚钱 如何赚钱" : "财富思维 赚钱思维";
  const text = normalize([item.title, item.cardTitle, item.description, item.keywords, item.source, item.deadline, tags,
    item.condition, item.reward, item.rewardNote, item.mode, item.term && wealthTerms[item.term], item.term === "long" ? "长线" : item.term === "short" ? "短线" : "", topic?.sector].join(" "));
  // Separate the task from the platform even when written together, e.g. 复星返现.
  const parts = query.normalize("NFKC").split(/\s+|(空投与积分|空投|积分|签到|Web3|加密|券商|短期|长期|短线|长线|项目制|开户|入金|返现|奖励|刷交易量|交易量|成交量|交易赛|抽奖|悬赏|项目|资助|活动)/i);
  return parts.filter(Boolean).every(term => text.includes(normalize(term)));
}

export function wealthStatus(item: WealthItem, now: number) {
  if (item.start !== undefined && now < item.start) return "upcoming";
  if (item.end !== undefined && now > item.end) return "ended";
  return item.end === undefined ? "guide" : "active";
}

export function selectWealthItems(items: WealthItem[], topic: string, query: string, now: number, term = "") {
  const results = items.filter(item => (!topic || topic === item.topic) && (!term || item.term === term) && matchesWealthItem(item, query))
    .sort((a, b) => {
      const rank = { active: 0, guide: 1, upcoming: 2, ended: 3 };
      const status = wealthStatus(a, now);
      const order = rank[status] - rank[wealthStatus(b, now)];
      if (order) return order;
      if (status === "upcoming") return (a.start ?? 0) - (b.start ?? 0);
      return ((a.end ?? 0) - (b.end ?? 0)) * (status === "ended" ? -1 : 1);
    });
  if (topic || term || query.trim()) return results;
  const featured = wealthFeatures(results, now);
  return featured.length ? [...featured, ...results.filter(item => !featured.includes(item))] : results;
}
