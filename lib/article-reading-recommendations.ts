import type { ArticleListItem } from "./articles";
import { articleSeries } from "./article-library";
import { getArticleSeries, getPrimaryArticleSeries, getSeriesArticleHref, getSeriesReadingState } from "./article-series";
import { getArticleRoute } from "./article-routes";
import { getArticleLearningProfile, getArticleTags, getArticleTagSimilarity, getArticleTagHref } from "./article-learning-catalog";

export type ReadingRecommendation = Pick<ArticleListItem, "id" | "categoryId" | "title" | "summary" | "readTime"> & {
  href: string;
  label: string;
  reason: string;
  question: string;
  solution: string;
};

const introductions: Record<string, string> = {
  broker: "继续了解账户选择、开户准备与资金入账。",
  bank: "串起账户准备、跨境收付款与后续使用。",
  crypto: "按自己的需要继续了解注册、账户安全与平台使用。",
  vcard: "继续比较开卡条件、充值方式与支付场景。",
  onchain: "进一步了解产品结构、资金路径与使用条件。",
  predict: "补充交易机制、账户准备与风险认识。",
  index: "把指数概念、购买方式和长期持有串起来看。",
  simcard: "继续了解境外手机号的开通、使用与维护。",
  ai: "接着了解工具选择、账号准备与实际使用。",
  outside: "补齐海外账号、通信与常用工具的准备。",
};

const connections: Record<string, { id: string; label: string; reason: string }[]> = {
  "ucard-subscribe-chatgpt": [
    { id: "chatgpt-how-to-subscribe", label: "建议下一步 · 官网结账", reason: "卡片准备好后，核对官网付款入口和账单资料。" },
    { id: "chatgpt-which-card", label: "先选好卡", reason: "按申请资格和支付用途选择开卡教程。" },
    { id: "ucard-comparison", label: "算清成本", reason: "把开卡、充值和消费费用放在一起比较。" },
  ],
  "chatgpt-how-to-subscribe": [
    { id: "chatgpt-which-card", label: "核对支付准备", reason: "付款之前检查卡片与资格。" },
    { id: "ucard-comparison", label: "费用比较", reason: "比较订阅所用卡片的实际费用。" },
    { id: "claude-how-to-subscribe", label: "其他 AI 订阅", reason: "需要 Claude 时，再了解其套餐与结账步骤。" },
  ],
  "chatgpt-which-card": [
    { id: "chatgpt-how-to-subscribe", label: "建议下一步 · 官网结账", reason: "选定并备好卡片后，再进入官网订阅。" },
    { id: "ucard-comparison", label: "费用比较", reason: "把长期使用成本一起算清。" },
  ],
  "crypto-first-steps": [
    { id: "how-to-buy-bitcoin", label: "接着操作 · 购买比特币", reason: "理解资产与账户后，对照注册到买入的图解。" },
    { id: "crypto-market-basics", label: "理解价格", reason: "分开认识单价、市值和可成交数量。" },
    { id: "crypto-transfer-basics", label: "转账准备", reason: "已有资产时，学习核对网络、地址与到账。" },
  ],
  "december-2026-account-rewards": [
    { id: "zhifu", label: "开户教程 · 致富", reason: "先看清条件，再阅读长期操作教程。" },
    { id: "futu-broker", label: "开户教程 · 复星", reason: "按账户用途核对申请准备。" },
    { id: "kraken-guide", label: "使用教程 · Kraken", reason: "按实际需要了解认证和资金通道。" },
  ],
  "kraken-december-2026": [
    { id: "kraken-guide", label: "开户与出入金 · Kraken 实拍教程", reason: "从实名认证和资金入口开始，按需要对照稳定币充值或本人银行提现的步骤。" },
  ],
  "bank-account-preparation": [
    { id: "bank-fx-transfer-cost", label: "下一课 · 算清汇款成本", reason: "把账户费用继续拆成汇率、汇出费和途中扣费，用同一笔预算比较。" },
    { id: "hk-bank-comparison", label: "选择账户 · 香港银行", reason: "明确用途和材料后，再比较具体银行的开户方式与服务。" },
  ],
  "bank-fx-transfer-cost": [
    { id: "bank-broker-funding-details", label: "准备入金 · 资料核对", reason: "算清成本后，继续匹配币种、通道、收款主体与附言。" },
  ],
  "bank-broker-funding-details": [
    { id: "ifas-fuxing", label: "配套图解 · 复星入金", reason: "符合账户条件时，对照众安或 iFAST 入金复星的实际步骤。" },
    { id: "us-stock-money-status", label: "查到账 · 资金状态", reason: "区分银行汇出、券商入账、交易可用与可提取，保留对应记录。" },
  ],
  "hk-bank-comparison": [
    { id: "bank-account-preparation", label: "开户准备 · 主体与材料", reason: "选定银行前，核对签约主体、真实申请材料与账户启用条件。" },
    { id: "bank-fx-transfer-cost", label: "费用比较 · 整笔成本", reason: "不只比较月费，把换汇、汇款与净到账放在同一预算下计算。" },
  ],
  "qqq-buying-walkthrough": [
    { id: "us-stock-first-order", label: "下单细节 · 第一笔订单", reason: "继续核对报价、限价、有效期与实际成交记录。" },
    { id: "index-qa-2", label: "买入以后 · 持有检查", reason: "完成购买后，检查投入节奏、资金安排与回撤应对。" },
  ],
  "nasdaq-investment-guide": [
    { id: "qqq-buying-walkthrough", label: "接着操作 · 纳指买入图解", reason: "选好购买路径后，用真实界面串起开户、入金、下单与费用。" },
  ],
  "crypto-buying-platforms": [
    { id: "crypto-account-security", label: "下一课 · 账户安全", reason: "在入金之前，先准备登录保护、备用验证与换机恢复。" },
    { id: "biance-guide", label: "配套图解 · 币安", reason: "符合本人服务资格后，再查阅注册与账户操作图。" },
  ],
  "crypto-c2c-funding": [
    { id: "crypto-first-spot-trade", label: "下一课 · 现货买卖", reason: "用连续的假设账户走完买入、部分成交、撤单与卖出。" },
    { id: "crypto-c2c-freeze", label: "遇到限制 · 冻卡核对", reason: "区分银行或支付账户限制与交易所订单问题，找到对应处理入口。" },
    { id: "crypto-transfer-basics", label: "准备转出 · 到账核对", reason: "需要链上转出时，核对网络、最低金额、手续费和接收条件。" },
  ],
  "crypto-spot-futures": [
    { id: "crypto-first-spot-trade", label: "回到主线 · 现货实操", reason: "分清产品之后，用普通现货订单核对实际成交和余额。" },
    { id: "crypto-first-steps", label: "回看基础 · 资产与账户", reason: "把余额、资产数量和控制权限重新对应起来。" },
  ],
  "crypto-transfer-basics": [
    { id: "crypto-explorer-reading", label: "下一课 · 链上查账", reason: "从交易哈希查状态、接收方、代币与费用，再核对平台记账。" },
    { id: "crypto-buying-platforms", label: "回看入口选择", reason: "按实际资金来源和保管需求重新检查平台与钱包。" },
    { id: "bitget-exchange", label: "配套图解 · 跨平台转入", reason: "用已有平台图解对照充币、提币和到账记录的位置。" },
  ],
  "crypto-market-basics": [
    { id: "crypto-stablecoin-basics", label: "下一课 · 稳定币", reason: "继续区分稳定币的锚定目标、市场价格与赎回条件。" },
  ],
  "crypto-stablecoin-basics": [
    { id: "crypto-buying-platforms", label: "下一课 · 购买入口", reason: "认清要取得的资产，再按资金和资格选择入口。" },
  ],
  "crypto-explorer-reading": [
    { id: "crypto-wallet-first-use", label: "下一课 · 钱包使用", reason: "理解链上记录之后，学习钱包备份、恢复和收发币。" },
  ],
  "crypto-practice-check": [
    { id: "crypto-cost-and-profit", label: "回看 · 盈亏计算", reason: "可用余额与利润混淆时，回到成交金额和费用逐笔核对。" },
    { id: "crypto-wallet-permissions", label: "回看 · 权限判断", reason: "再区分连接、授权和签名改变了哪些权限。" },
  ],
  "crypto-account-security": [
    { id: "crypto-c2c-funding", label: "下一课 · 入金核对", reason: "做好账户与恢复准备后，再学习付款、收币和可用余额。" },
  ],
  "crypto-first-spot-trade": [
    { id: "crypto-cost-and-profit", label: "下一课 · 算清盈亏", reason: "把成交记录里的数量、价格和费用转换成可复算的成本。" },
    { id: "crypto-spot-futures", label: "按需专题 · 产品区别", reason: "遇到保证金或杠杆字段时，先确认是否进入了另一类产品。" },
  ],
  "crypto-cost-and-profit": [
    { id: "crypto-selling-and-cashout", label: "下一课 · 卖币回款", reason: "将 USDT 账面收益与最终法币收款接起来核对。" },
  ],
  "crypto-selling-and-cashout": [
    { id: "kraken-guide", label: "银行出金 · Kraken 图解", reason: "准备把加密资产换成法币并转至本人银行时，对照注册、入金和众安／iFAST 提现步骤。" },
    { id: "crypto-transfer-basics", label: "下一课 · 链上转账", reason: "需要移动资产时，学习网络、地址和发送到接收的三段记录。" },
    { id: "crypto-c2c-freeze", label: "遇到限制 · 账户排查", reason: "法币账户异常时，分清银行限制与平台订单争议。" },
  ],
  "crypto-wallet-first-use": [
    { id: "crypto-wallet-permissions", label: "下一课 · 钱包权限", reason: "收发币之后，再分清连接网站、授权与签名各自改变什么。" },
  ],
  "crypto-wallet-permissions": [
    { id: "crypto-practice-check", label: "下一课 · 综合练习", reason: "用新的算账和权限场景检查能否独立核对结果。" },
    { id: "crypto-wallet-first-use", label: "回看 · 钱包恢复", reason: "重新检查哪些凭证能控制账户，以及备份覆盖哪些地址。" },
  ],
  "us-stock-account-basics": [
    { id: "us-stock-first-order", label: "下一课 · 第一笔订单", reason: "看懂资金后，继续核对报价、订单条件与成交状态。" },
    { id: "us-stock-money-status", label: "资金问题 · 到账与结算", reason: "区分账户记账、可交易与可提取，查清资金停在哪一步。" },
  ],
  "us-stock-first-order": [
    { id: "us-stock-money-status", label: "下一课 · 资金状态", reason: "把成交后的结算与银行回款接起来看。" },
    { id: "us-stock-account-basics", label: "下单准备 · 购买力", reason: "出现资金不足或借款提示时，回到账户和币种明细。" },
  ],
  "us-stock-money-status": [
    { id: "us-guide", label: "回到全流程", reason: "把资金状态与开户、入金、下单及退出连接起来。" },
    { id: "us-stock-account-basics", label: "配套基础 · 账户余额", reason: "分清账上资产、实际现金与可交易额度。" },
  ],
  "us-guide": [
    { id: "us-stock-platform-comparison", label: "先选路线 · 平台比较", reason: "比较证券账户、人民币基金和链上产品的资产权利与资金要求。" },
    { id: "bit-account-guide", label: "配套操作 · BIT 开户与入金", reason: "按图查看证券开户、银行电汇与稳定币划转的入口。" },
    { id: "BBAE", label: "配套操作 · 美资券商", reason: "继续核对 BBAE 的开户材料、同名入金和渠道奖励条件。" },
    { id: "ifas-fuxing", label: "配套操作 · 港资券商入金", reason: "查看众安与 iFAST 资金转入复星的具体图解。" },
  ],
  "us-stock-platform-comparison": [{ id: "us-guide", label: "配套实操 · 美股投资", reason: "选定账户后，把银行入金、首笔订单与卖出出金接起来。" }],
  "bit-account-guide": [{ id: "bit-comparison", label: "接着读 · BIT 系列第二篇", reason: "比较不同券商的费用、资金路径与适用场景。" }],
  "bit-comparison": [{ id: "bit-account-guide", label: "配套教程 · BIT 开户", reason: "选好平台后，按图了解开户、认证和入金步骤。" }],
  "futu-broker": [{ id: "ifas-fuxing", label: "配套教程 · 复星入金", reason: "接着查阅众安与 iFAST 转账到复星的步骤。" }],
  "ifas-fuxing": [{ id: "futu-broker", label: "开户准备", reason: "尚未开通证券账户时，先核对开户材料与条件。" }],
  "biance-guide": [{ id: "binance-referral", label: "遇到问题 · 邀请码补填", reason: "已有账户但忘记邀请码时，先核对补填条件。" }],
  "binance-referral": [{ id: "biance-guide", label: "配套教程 · 币安使用", reason: "继续了解认证、入金和基础功能。" }],
  "bitget-exchange": [{ id: "bitget-referral", label: "遇到问题 · 邀请关系", reason: "已有账户时，了解补填与换绑的适用条件。" }],
  "gate-exchange-guide": [
    { id: "crypto-explorer-reading", label: "遇到问题 · 充值没到账", reason: "链上已经成功时，再用 TxID 和接收端记录定位到账环节。" },
    { id: "crypto-first-spot-trade", label: "继续练习 · 现货订单", reason: "用独立示例理解限价、市价、部分成交和撤单。" },
    { id: "Gate-vcard", label: "另一用途 · Gate Card", reason: "计划用卡付款时，再单独核对卡片申请与消费资格。" },
  ],
  "bitget-referral": [{ id: "bitget-exchange", label: "配套教程 · Bitget 使用", reason: "继续了解开户注册、入金与平台基础功能。" }],
  "kraken-guide": [
    { id: "bank-fx-transfer-cost", label: "转账前 · 比较成本", reason: "把兑换价差、提现费和收款扣费放在同一笔转账里核对。" },
    { id: "crypto-transfer-basics", label: "加密入金 · 核对到账", reason: "从其他平台转入前，核对两端网络、地址与实际到账记录。" },
  ],
};

/** Recommend public metadata only; links still go through normal access checks. */
// Editorial bridges where a shared keyword alone is not a useful learning sequence.
const learningConnections: Record<string, string[]> = {
  "nvidia-business-earnings": ["gpu-asic-industry", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "broadcom-business-earnings": ["gpu-asic-industry", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "micron-business-earnings": ["memory-hbm-dram-nand", "sk-hynix-history", "quarterly-company-checklist"],
  "microsoft-ai-earnings": ["cloud-capex-supplier-revenue", "ai-capex-chain-map", "quarterly-company-checklist"],
  "amazon-business-earnings": ["cloud-capex-supplier-revenue", "us-earnings-reading", "microsoft-ai-earnings"],
  "alphabet-business-earnings": ["meta-business-earnings", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "meta-business-earnings": ["alphabet-business-earnings", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "apple-business-earnings": ["us-earnings-reading", "earnings-expectations-guide", "quarterly-company-checklist"],
  "adobe-business-earnings": ["microsoft-ai-earnings", "earnings-expectations-guide", "quarterly-company-checklist"],
  "costco-business-earnings": ["us-earnings-reading", "buffett-florida-1998-speech", "quarterly-company-checklist"],
  "tesla-business-earnings": ["us-earnings-reading", "earnings-expectations-guide", "quarterly-company-checklist"],
  "sk-hynix-history": ["memory-hbm-dram-nand", "micron-business-earnings", "ai-capex-chain-map"],
  "memory-hbm-dram-nand": ["micron-business-earnings", "sk-hynix-history", "ai-capex-chain-map"],
  "gpu-asic-industry": ["nvidia-business-earnings", "broadcom-business-earnings", "cloud-capex-supplier-revenue"],
  "cloud-capex-supplier-revenue": ["microsoft-ai-earnings", "nvidia-business-earnings", "ai-capex-chain-map"],
  "ai-capex-chain-map": ["cloud-capex-supplier-revenue", "gpu-asic-industry", "memory-hbm-dram-nand"],
  "nasdaq-fund-company-earnings": ["us-earnings-reading", "microsoft-ai-earnings", "nvidia-business-earnings"],
  "quarterly-company-checklist": ["earnings-expectations-guide", "us-earnings-reading", "nasdaq-fund-company-earnings"],
  "earnings-expectations-guide": ["quarterly-company-checklist", "us-earnings-reading", "microsoft-ai-earnings"],
  "space-industry-top10-2026": ["spacex-how-to-buy", "us-earnings-reading", "quarterly-company-checklist"],
  "buffett-florida-1998-speech": ["costco-business-earnings", "us-earnings-reading", "quarterly-company-checklist"],
  "naval-leverage": ["buffett-florida-1998-speech", "easyclaw-ai-research-system"],
  "easyclaw-ai-research-system": ["quarterly-company-checklist", "us-earnings-reading", "immersive-translate-guide"],
  "predict": ["crypto-wallet-first-use", "crypto-transfer-basics", "crypto-cost-and-profit"],
};

export function getArticleReadingRecommendations(
  current: Pick<ArticleListItem, "id" | "categoryId" | "subcategoryId">,
  articles: readonly ArticleListItem[],
  seriesId?: string,
  routeId?: string,
) {
  const byId = new Map(articles.filter(article => article.categoryId).map(article => [article.id, article]));
  const result: ReadingRecommendation[] = [];
  const seen = new Set([current.id]);
  const add = (id: string | undefined, label: string, reason: string, href?: string) => {
    if (!id || seen.has(id) || result.length >= 3) return;
    const article = byId.get(id);
    const profile = getArticleLearningProfile(id);
    if (!article || !profile || article.categoryId === "offers") return;
    seen.add(id);
    const { title, summary, readTime, categoryId } = article;
    result.push({ id, title, summary, readTime, categoryId, label, reason, question: profile.question, solution: profile.solution,
      href: href ?? getArticleRoute({ id, categoryId }) });
  };
  const series = getArticleSeries(seriesId, current.id) ?? (seriesId ? undefined : getPrimaryArticleSeries(current.id));
  if (series) {
    const reading = getSeriesReadingState(series, [...articles], current.id, routeId);
    if (reading.next) {
      const unit = series.kind === "topic" ? "下一篇" : series.kind === "path" ? "下一课" : "下一篇";
      add(
        reading.next.articleId,
        `${unit} · ${reading.next.title}`,
        series.kind === "path"
          ? `沿「${series.title}」继续：${reading.next.title}。`
          : `接着阅读「${reading.next.title}」。`,
        reading.next.href,
      );
    }
  }
  for (const connection of Object.hasOwn(connections, current.id) ? connections[current.id] : []) {
    add(connection.id, connection.label, connection.reason);
  }
  if (series) {
    const previous = getSeriesReadingState(series, [...articles], current.id, routeId).previous;
    if (previous) add(previous.articleId, "回看准备", `回到「${previous.title}」，核对前置内容。`, previous.href);
  }
  for (const id of learningConnections[current.id] ?? []) {
    add(id, "相关问题", getArticleLearningProfile(id)?.solution ?? "");
  }
  const relatedSeries = articleSeries.filter(item => item.chapters.some(chapter => chapter.articleId === current.id));
  for (const related of relatedSeries) {
    const at = related.chapters.findIndex(chapter => chapter.articleId === current.id);
    const candidates = [...related.chapters.slice(at + 1), ...related.chapters.slice(0, at).reverse()];
    for (const chapter of candidates) {
      const article = chapter.articleId ? byId.get(chapter.articleId) : undefined;
      if (!article) continue;
      add(article.id, related.kind === "path" ? "同路线延伸" : "同系列阅读", related.title,
        getSeriesArticleHref(related.id, article, related.id === series?.id ? routeId : undefined));
    }
  }
  const sameTopic = [...byId.values()].map(article => ({ article, score: getArticleTagSimilarity(current.id, article.id) }))
    .filter(item => item.score >= 4)
    .sort((a, b) => b.score - a.score || a.article.id.localeCompare(b.article.id));
  for (const { article } of sameTopic) add(article.id, "相关问题", getArticleLearningProfile(article.id)?.solution ?? article.summary);
  const introduction = current.id === "us-guide"
    ? "选定自己的资金路线，再进入对应的账户与入金图解。"
    : Object.hasOwn(introductions, current.categoryId) ? introductions[current.categoryId] : "沿着当前主题，继续了解相关方法与使用场景。";
  return { introduction, articles: result };
}

export type ReadingNextStep = {
  completed: string;
  next: ReadingRecommendation | null;
  supporting: ReadingRecommendation[];
  topic?: { name: string; href: string };
  stuck: Pick<ReadingRecommendation, "id" | "title" | "href" | "label" | "reason"> | null;
  overviewHref?: string;
  overviewLabel?: string;
};

/** Fixed end-of-article task chain: what you finished, what to read next and why. */
export function getArticleReadingNextStep(
  current: Pick<ArticleListItem, "id" | "categoryId" | "subcategoryId" | "title">,
  articles: readonly ArticleListItem[],
  seriesId?: string,
  routeId?: string,
): ReadingNextStep {
  const recommendations = getArticleReadingRecommendations(current, articles, seriesId, routeId);
  const series = getArticleSeries(seriesId, current.id) ?? (seriesId ? undefined : getPrimaryArticleSeries(current.id));
  const reading = series ? getSeriesReadingState(series, [...articles], current.id, routeId) : undefined;

  let completed = `读完了「${current.title}」`;
  if (series && reading && reading.currentIndex >= 0) {
    const unit = series.kind === "topic" ? "篇" : "课";
    const chapter = reading.chapters[reading.currentIndex];
    completed = `完成第 ${reading.currentIndex + 1} ${unit}：${chapter.title}`;
  }

  const next = recommendations.articles[0] ?? null;
  const supporting = recommendations.articles.slice(1, 3);
  const tags = getArticleTags(current.id);
  const topicTag = [tags[3], tags[1]].find(tag => tag && articles.some(article => article.id !== current.id && getArticleTags(article.id).some(item => item.id === tag.id)));
  const topic = topicTag ? { name: topicTag.name, href: getArticleTagHref(topicTag.id) } : undefined;
  const stuckCandidate = recommendations.articles[1];
  const stuck = stuckCandidate
    ? {
        id: stuckCandidate.id,
        title: stuckCandidate.title,
        href: stuckCandidate.href,
        label: stuckCandidate.label,
        reason: stuckCandidate.reason,
      }
    : null;

  if (!series || !reading) {
    return { completed, next, stuck, supporting, topic };
  }

  return {
    completed,
    next,
    stuck,
    supporting,
    topic,
    overviewHref: reading.overviewHref,
    overviewLabel: series.kind === "path" ? "回路线目录" : "回系列概览",
  };
}
