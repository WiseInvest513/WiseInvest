// Ordered by subject priority for announcements of equal impact.
const indicators = [
  [/CPI|消费者价格指数|消费物价指数/i, "us-cpi"],
  [/PPI|生产者价格指数/i, "us-ppi"],
  [/PCE|个人消费支出物价/i, "us-pce"],
  [/联储.*会议纪要|FOMC.*(?:会议纪要|minutes)/i, "fomc-minutes"],
  [/联储.*(?:利率决议|议息)|FOMC.*(?:利率决议|议息|rate decision)/i, "fed-rates"],
  [/非农.*基准修正/, "us-payrolls-revision"],
  [/非农生产率/, "us-productivity"],
  [/非农|nonfarm payrolls/i, "us-nonfarm-payrolls"],
  [/GDP|国内生产总值/i, "us-gdp"],
  [/零售销售|retail sales/i, "us-retail-sales"],
  [/FOMC.*静默/i, "fed-blackout"],
  [/FOMC/i, "fomc-meeting"],
  [/褐皮书|beige book/i, "fed-beige-book"],
  [/杰克逊霍尔/i, "jackson-hole"],
  [/联储.*听证会/, "fed-testimony"],
  [/JOLTS|职位空缺/i, "jolts"],
  [/ISM.*制造业/i, "ism-manufacturing-pmi"],
  [/ISM.*服务业/i, "ism-services-pmi"],
  [/(?:Flash|标普全球|S&P Global).*PMI/i, "us-flash-pmi"],
  [/PMI/i, "us-pmi"],
  [/就业成本指数/, "us-employment-cost-index"],
  [/ADP.*就业/i, "adp-jobs"],
  [/失业金|失业救济/, "us-jobless-claims"],
  [/国债.*拍卖/, "us-treasury-auction"],
  [/密歇根.*消费者信心/, "michigan-consumer-sentiment"],
  [/消费者信心/, "us-consumer-confidence"],
  [/耐用品订单/, "us-durable-goods"],
  [/新屋开工|住房开工/, "us-housing-starts"],
  [/新屋销售/, "us-new-home-sales"],
  [/NAHB/i, "nahb-housing-index"],
  [/领先经济指数/, "us-leading-economic-index"],
  [/消费者预期调查/, "ny-fed-consumer-expectations"],
  [/纽约联储.*家庭支出/, "ny-fed-household-spending"],
  [/达拉斯联储.*制造业/, "dallas-fed-manufacturing"],
  [/工业产出/, "us-industrial-production"],
  [/财政预算/, "us-budget-statement"],
  [/商品贸易.*库存/, "us-goods-trade-inventories"],
  [/贸易帐|贸易收支/, "us-trade-balance"],
  [/提前收市/, "us-stock-market-early-close"],
  [/休市/, "us-market-holiday"],
];

const companies = {
  ORCL: "oracle", NVDA: "nvidia", AAPL: "apple", MSFT: "microsoft",
  GOOG: "alphabet", GOOGL: "alphabet", AMZN: "amazon", TSLA: "tesla",
  TSM: "tsmc", INTC: "intel", MU: "micron", AVGO: "broadcom",
  JBL: "jabil", ACN: "accenture", COST: "costco", AMAT: "applied-materials",
  V: "visa", NFLX: "netflix", DIS: "disney", BABA: "alibaba", WMT: "walmart",
  MMM: "3m", HD: "home-depot", BIDU: "baidu", JPM: "jpmorgan",
  甲骨文: "oracle", 英伟达: "nvidia", 苹果: "apple", 微软: "microsoft",
  亚马逊: "amazon", 特斯拉: "tesla", 台积电: "tsmc", 美光: "micron",
};

function earningsTopic(title) {
  const ticker = title.match(/[（(]\s*([A-Z]{1,6}(?:[.-][A-Z])?)\s*[）)]/i)?.[1].toUpperCase();
  const name = title.match(/^[A-Za-z][A-Za-z0-9'.-]*/)?.[0];
  const key = ticker ?? name?.toUpperCase() ?? Object.keys(companies).find(key => title.startsWith(key));
  if (!key) return null;
  const slug = companies[key] ?? key.toLowerCase().replaceAll("'", "").replace(/[.-]+/g, "-").replace(/-$/, "");
  return slug.length <= 24 ? slug + "-earnings" : null;
}

const impactRank = { high: 3, medium: 2, low: 1 };
const categoryTopics = { 美股财报: "company-earnings", 经济数据: "economic-data", 宏观: "macro-events" };

export function suggestMarketDayTopic(events) {
  const candidates = events.map(({ title, category, impact }) => {
    const rank = impactRank[impact] ?? 0;
    if (category === "美股财报") return { rank, topic: earningsTopic(title), priority: indicators.length };
    const priority = indicators.findIndex(([pattern]) => pattern.test(title));
    if (priority >= 0) return { rank, topic: indicators[priority][1], priority };
    const topic = /美联储|联储主席/.test(title) ? "fed-outlook" : null;
    return { rank, topic, priority: indicators.length + 1 };
  }).filter(item => item.topic);

  candidates.sort((a, b) => b.rank - a.rank || a.priority - b.priority);
  if (!candidates.length) {
    const lead = events.find(event => event.impact === "high") ?? events[0];
    return categoryTopics[lead?.category] ?? "market-events";
  }

  const first = candidates[0];
  const second = candidates.find(item => item.rank === first.rank && item.topic !== first.topic);
  if (!second) return first.topic;
  const left = second.topic.endsWith("-earnings") ? first.topic.replace(/-earnings$/, "") : first.topic;
  const right = left.startsWith("us-") ? second.topic.replace(/^us-/, "") : second.topic;
  const combined = left + "-" + right;
  return combined.length <= 60 ? combined : first.topic;
}
