type ArticleMetadata = {
  id: string;
  title: string;
  summary: string;
};

export type RecommendedArticle<T extends ArticleMetadata> = T & {
  displayTitle: string;
  displaySummary: string;
};

// Homepage copy is separate from the published article's identity and metadata.
const recommendations = [
  {
    id: "web-guide",
    displayTitle: "一篇带你玩转 Wise 旗下网站",
    displaySummary: "出海、投资与工具的使用入口，先从这里了解。",
  },
  {
    id: "VIP",
    displayTitle: "Wise VIP 体系介绍",
    displaySummary: "了解服务内容、研究工具与加入方式。",
  },
  {
    id: "predict",
    displayTitle: "预测市场 Predict 从 0 到 1 入门",
    displaySummary: "从基础概念开始，理解预测市场的使用方式。",
  },
  {
    id: "BBAE",
    displayTitle: "BBAE 必贝怎么开户入金？",
    displaySummary: "平台结构、同名入金与奖励条件怎么核对。",
  },
] as const;

export function getRecommendedArticles<T extends ArticleMetadata>(
  articles: T[]
): RecommendedArticle<T>[] {
  return recommendations.flatMap(({ id, displayTitle, displaySummary }) => {
    const article = articles.find((item) => item.id === id);
    return article ? [{ ...article, displayTitle, displaySummary }] : [];
  });
}

export interface ArticleSeriesChapter {
  /** Editorial navigation label; keep short and consistent within each stage, independent of the article headline. */
  title: string;
  articleId?: string;
  /** Planning identity only; never used as an article or progress key. */
  todoId?: string;
  stageId?: string;
  summary?: string;
}

export interface ArticleSeries {
  id: string;
  title: string;
  description: string;
  introduction?: string;
  kind?: "tutorial" | "topic" | "path";
  artwork: string;
  /** Wide artwork for series list cards; reading navigation keeps its small artwork. */
  cardArtwork?: string;
  cover?: string;
  status: "planned" | "updating";
  chapters: ArticleSeriesChapter[];
  existingArticleId?: string;
  /** Short label for a comprehensive guide, separate from its full article headline. */
  existingArticleTitle?: string;
  stages?: { id: string; title: string; description: string; resources?: { title: string; href: string }[] }[];
  mapRouteIds?: string[];
}

// Chapter links refer only to existing articles; unlinked chapters are planned.
export const articleSeries: ArticleSeries[] = [
  {
    id: "crypto-basics",
    title: "加密货币从 0 到 1：买币、交易与转账入门",
    description: "14 篇主线课覆盖资产与价格、稳定币、买卖算账、出金、链上查账和钱包保管，最后用综合练习复盘；合约和冻卡另设 2 篇按需专题。",
    introduction: "从 BTC、ETH 与稳定币开始，先读懂价格、市值、供给和赎回，再选购买入口、做好账户安全。用假设交易学会买入、撤单、卖出和算账，接着分清法币回款与链上转账，独立读懂交易哈希和到账记录，再学习钱包备份、恢复、Gas 与授权。14 篇主线课配有核对表和计算例子，最后用综合练习检查理解；2 篇专题按需查阅，认识价格波动、杠杆与账户限制。平台图解放在对应步骤，不需要投入真实资金才能学习。刚接触、想知道「加密货币怎么玩」的话，咱们先走选交易所、C2C 买 U 和现货这几步。要找官方 App、交易所注册或钱包卡，可转到「交易所与钱包支付工具」系列。",
    kind: "path",
    artwork: "/images/articles/category-icons/crypto-ivory.webp",
    cardArtwork: "/images/articles/covers/series-crypto-basics-title-v2.webp",
    cover: "/images/articles/covers/series-crypto-basics-title-v2.webp",
    status: "updating",
    stages: [
      { id: "start", title: "认识资产与账户准备", description: "分清币、价格与稳定币规则，确认购买入口，在入金前做好登录保护和恢复准备。", resources: [
        { title: "第一次注册币安：开户与实名实拍", href: "/articles/crypto/binance-register#h-1" },
        { title: "已经注册，想查询或补填邀请关系", href: "/articles/crypto/binance-referral-code-changes" },
      ] },
      { id: "trade", title: "入金、现货与算账", description: "从 C2C 收币到现货买卖，用连续例子核对挂单、撤单、成交成本和实际盈亏。", resources: [
        { title: "怎么买比特币：银行卡直购或使用已有 USDT", href: "/articles/crypto/buy-bitcoin" },
        { title: "币安赚币怎么用：申购、计息与赎回到账", href: "/articles/crypto/binance-simple-earn" },
      ] },
      { id: "exit", title: "卖出与法币回款", description: "区别稳定币余额、平台法币与银行收款，在投入前了解本人可用的退出路径。" },
      { id: "transfer", title: "转账与钱包保管", description: "读懂链上交易记录，核对实际收款，再学习钱包备份与恢复、Gas 和授权判断。" },
      { id: "practice", title: "综合练习与复盘", description: "用假设案例检查资金安排、部分卖出、净到账和权限判断，按错题回看具体课程。" },
      { id: "questions", title: "按需专题：合约与冻卡", description: "主线之外的机制与异常问题：认识杠杆强平，区分银行限制与平台订单争议。" },
    ],
    chapters: [
      { title: "认识币与账户", articleId: "crypto-first-steps", stageId: "start" },
      { title: "价格、市值与流动性", articleId: "crypto-market-basics", stageId: "start" },
      { title: "稳定币与美元区别", articleId: "crypto-stablecoin-basics", stageId: "start" },
      { title: "选择购买入口", articleId: "crypto-buying-platforms", stageId: "start" },
      { title: "账户安全与恢复", articleId: "crypto-account-security", stageId: "start" },
      { title: "C2C 入金流程", articleId: "crypto-c2c-funding", stageId: "trade" },
      { title: "第一笔现货买卖", articleId: "crypto-first-spot-trade", stageId: "trade" },
      { title: "成本与盈亏核算", articleId: "crypto-cost-and-profit", stageId: "trade" },
      { title: "卖币与法币出金", articleId: "crypto-selling-and-cashout", stageId: "exit" },
      { title: "转账与到账核对", articleId: "crypto-transfer-basics", stageId: "transfer" },
      { title: "链上交易查账", articleId: "crypto-explorer-reading", stageId: "transfer" },
      { title: "钱包创建与收发", articleId: "crypto-wallet-first-use", stageId: "transfer" },
      { title: "钱包授权与防骗", articleId: "crypto-wallet-permissions", stageId: "transfer" },
      { title: "综合练习与复盘", articleId: "crypto-practice-check", stageId: "practice" },
      { title: "现货与合约区别", articleId: "crypto-spot-futures", stageId: "questions", summary: "按需阅读：理解保证金、资金费与强平，不需要实际开通合约。" },
      { title: "C2C 冻卡怎么办", articleId: "crypto-c2c-freeze", stageId: "questions", summary: "按需阅读：区分银行卡限制、平台风控与订单争议，找到相应官方处理入口。" },
    ],
  },
  {
    id: "binance",
    title: "币安从入门到使用",
    description: "从币安开户、实名认证到第一次入金，按需查阅邀请码、现货与合约、赚币教程。",
    introduction: "币安怎么玩？第一次用币安，先看注册和实名认证。邀请码分「注册时怎么填」和「注册后怎么补」两篇。准备入金时，按资金在银行卡、外部钱包还是币安账户里选择对应步骤，再核对到账金额和手续费。交易前先分清现货与合约，使用赚币前先了解申购、计息和赎回。",
    artwork: "/images/articles/series/binance-wise-cover-v3.webp",
    cardArtwork: "/images/articles/series/binance-wise-cover-v3.webp",
    cover: "/images/articles/series/binance-wise-cover-v3.webp",
    status: "updating",
    chapters: [
      { title: "币安注册", articleId: "biance-guide", summary: "官方入口、实名认证与账户安全。" },
      { title: "币安第一次入金", articleId: "binance-first-deposit", summary: "怎么入金：钱在银行卡、外部钱包还是资金账户，第一次怎么进到币安。" },
      { title: "币安入金手续费", articleId: "binance-deposit-fee-breakdown", summary: "入金要花多少：用实付和实收算每枚 USDT 的成本，看费用扣在哪一步。" },
      { title: "C2C 买 USDT", articleId: "crypto-c2c-funding", summary: "用 C2C 买 U：挑订单、本人付款、等放币，再核对 USDT 到账。" },
      { title: "币安邀请码", articleId: "binance-referral-code", summary: "还没注册时，邀请码填在哪。" },
      { title: "币安邀请码补填", articleId: "binance-referral", summary: "注册后忘了填，怎么核资格和补绑。" },
      { title: "现货与合约区别", articleId: "crypto-spot-futures", summary: "保证金、资金费和强平，下单前先分清。" },
      { title: "币安赚币", articleId: "exchange-yield-mechanics", summary: "理财和赚币说的是同一件事：Simple Earn 申购、计息与赎回到账怎么核对。" },
    ],
  },
  {
    id: "overseas",
    title: "出海教程",
    description: "先理清邮箱、应用下载与手机号码，再分步准备 Google、Apple ID、境外手机号和旅行 eSIM。",
    introduction: "第一次接触海外服务，可以先从准备总览开始：Google 账号和 Gmail 用来做什么，Apple 账号怎样影响应用下载，什么时候才需要境外手机号。接着按需进入账号注册、收短信与保号、旅行上网的教程。已有的账号不用重开，手机卡也不用一次买齐。",
    kind: "tutorial",
    artwork: "/images/articles/covers/series-overseas-title-v2.webp",
    cardArtwork: "/images/articles/covers/series-overseas-title-v2.webp",
    status: "updating",
    stages: [
      { id: "start", title: "出海准备总览", description: "先认识账号、邮箱、应用商店与手机号码的分工，盘点自己已经具备的条件。" },
      { id: "accounts", title: "常用账号注册", description: "按需要准备自己掌握的 Google 与 Apple 账号，了解应用下载与账号恢复。" },
      { id: "mobile", title: "手机号与旅行上网", description: "先分清长期收短信和短期用流量，再选择 giffgaff、XeSIM 或 BeeSIM；工具卡和流量套餐分别购买、分别核对。" },
    ],
    chapters: [
      { title: "出海准备总览", articleId: "overseas-start", stageId: "start" },
      { title: "Google 注册", articleId: "google-id", stageId: "accounts" },
      { title: "Apple ID 注册", articleId: "AppleID", stageId: "accounts" },
      { title: "手机号与 eSIM 入门", articleId: "overseas-mobile-basics", stageId: "mobile" },
      { title: "giffgaff 激活与保号", articleId: "giffgaff-guide", stageId: "mobile" },
      { title: "XeSIM 工具卡", articleId: "xesim-guide", stageId: "mobile" },
      { title: "BeeSIM 工具卡与流量", articleId: "beesim-guide", stageId: "mobile" },
    ],
  },
  {
    id: "exchange-referral",
    title: "交易所邀请码补填指南",
    description: "还没注册时邀请码填在哪，注册后忘了怎么补，按平台分开看。",
    introduction: "邀请码分两件事：还没注册时，邀请码填在注册页的哪个位置；已经注册却忘了填，再核对补填资格、官方办理入口和绑定结果。币安把「怎么填」和「怎么补」拆成两篇，不要混成一篇。Bitget 另有补填与换绑说明。各平台规则独立核实，不能把一家的条件套到另一家。OKX、Bybit、Gate 的注册教程不代表已有补填流程。",
    kind: "topic",
    artwork: "/images/articles/covers/series-exchange-referral-title-v2.webp",
    cardArtwork: "/images/articles/covers/series-exchange-referral-title-v2.webp",
    status: "updating",
    chapters: [
      { title: "币安邀请码", articleId: "binance-referral-code", summary: "还没注册时，邀请码填在注册页的哪里，以及填写注意。" },
      { title: "币安邀请码补填", articleId: "binance-referral", summary: "注册后忘了填，怎样核资格、补绑和查结果。" },
      { title: "Bitget 补填与换绑", articleId: "bitget-referral", summary: "Bitget 漏填或换绑怎么处理，条件按账户核。" },
    ],
  },
  {
    id: "investment-foundations",
    title: "投资基础起步",
    description: "先认识常见资产，再理解指数与基金。",
    introduction: "从现有的资产基础文章开始，认识股票、债券、基金与指数，再了解场内外基金的区别。网站指南作为补充入口，不要求先开户或交易。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/domestic-ivory.webp",
    cardArtwork: "/images/articles/covers/series-investment-foundations-title-v2.webp",
    stages: [
      { id: "basics", title: "认识资产", description: "先把常见的投资名词弄清楚。" },
      { id: "funds", title: "理解基金", description: "了解不同购买方式对应的产品区别。" },
      { id: "resources", title: "找到后续资料", description: "按自己的目标继续查阅。" },
    ],
    chapters: [
      { title: "股票、债券、基金与指数", articleId: "indexStock", stageId: "basics" },
      { title: "场内外基金对比", articleId: "idifferentIndex", stageId: "funds" },
      { title: "Wise 网站导航", articleId: "web-guide", stageId: "resources" },
    ],
  },
  {
    id: "nasdaq-investing",
    title: "纳指与标普：从入门到长期持有",
    description: "先认识指数，再读懂产品与投入方式，最后进入支付宝、银河和港美券商的购买路径。",
    introduction: "基础部分认识 ETF 与指数；进阶部分集中比较场内外基金、产品、费用与投入方式；实操部分从购买渠道总览开始，接上支付宝买入、银河开户与费率，以及港资、美资券商的开户入金教程，最后检查持有安排。已有基础可以直接进入实操，按自己的条件选择一条路径，不需要开通所有账户。",
    kind: "path",
    status: "updating",
    artwork: "/images/articles/category-icons/index-ivory.webp",
    cardArtwork: "/images/articles/covers/series-nasdaq-investing-title-v2.webp",
    stages: [
      {"id": "understand", "title": "基础：认识 ETF 与指数", "description": "先弄懂资产、ETF 运作和两种指数的区别。", "resources": [{"title": "纳指 / 标普投资蓝皮书", "href": "/book/nasdaq"}]},
      {"id": "compare", "title": "进阶：产品选择与投入计划", "description": "比较场内外基金与常见 ETF，理解收益、回撤、溢价和费用，再确定产品与投入节奏。", "resources": [{"title": "WiseTicks · 查溢价", "href": "https://www.wise-etf.com/etf?sort=premium&direction=desc"}, {"title": "WiseTicks · 查额度", "href": "https://www.wise-etf.com/today/qdii-limits"}]},
      {"id": "practice", "title": "实操：购买与持有", "description": "先看购买渠道总览，再按需进入支付宝买入、银河场内 ETF 账户准备或港美券商教程；完成操作后检查订单与持有计划。", "resources": [{"title": "港资券商开户与入金", "href": "/articles/series/hk-stock-funding#stage-brokers"}, {"title": "美资券商开户与入金", "href": "/articles/series/us-stock-funding#stage-brokers"}]},
    ],
    chapters: [
      {"title": "股票、债券、基金与指数", "articleId": "indexStock", "stageId": "understand"},
      {"title": "ETF 运作原理", "articleId": "etf-how-it-works", "stageId": "understand"},
      {"title": "纳指与标普对比", "articleId": "etf-nasdaq-vs-sp500", "stageId": "understand"},
      {"title": "场内外基金对比", "articleId": "idifferentIndex", "stageId": "compare"},
      {"title": "常见 ETF 对比", "articleId": "etf-major-products", "stageId": "compare"},
      {"title": "ETF 收益构成", "articleId": "etf-understand-returns", "stageId": "compare"},
      {"title": "历史回撤与修复", "articleId": "etf-historical-drawdowns", "stageId": "compare"},
      {"title": "限购、溢价与净值", "articleId": "etf-premium-nav", "stageId": "compare"},
      {"title": "ETF 产品筛选", "articleId": "index-guide", "stageId": "compare"},
      {"title": "MAGS 与 QQQ 持仓对比", "articleId": "magnificent-seven-holdings", "stageId": "compare", "summary": "用同日披露对照七巨头的实际权重，理解等权设计和集中度。"},
      {"title": "复利与定投测算", "articleId": "passive-millionaire", "stageId": "compare"},
      {"title": "定投与一次买入", "articleId": "index-qa-1", "stageId": "compare"},
      {"title": "纳指购买渠道", "articleId": "nasdaq-investment-guide", "stageId": "practice", "summary": "支付宝、银河场内 ETF、港资与美资券商、数字证券和链上产品，按已有账户选择对应教程。"},
      {"title": "纳指买入图解", "articleId": "qqq-buying-walkthrough", "stageId": "practice", "summary": "对照支付宝、银河、港美券商与稳定币入口的真实截图，串起账户、入金、下单和费用核对。"},
      {"title": "支付宝买入实操", "articleId": "index-practice", "stageId": "practice"},
      {"title": "银河开户与费率", "articleId": "galaxy-etf-guide", "stageId": "practice", "summary": "准备场内 ETF 账户：了解银河开户渠道、ETF 佣金、免五申请条件与生效核对。"},
      {"title": "买入后的持有检查", "articleId": "index-qa-2", "stageId": "practice"},
      {"title": "标普中期选举策略", "articleId": "sp500-midterm-strategy", "stageId": "practice", "summary": "按需阅读：历史窗口与执行方法，不是开户必需步骤。"},
    ],
  },
  {
    id: "us-stock-funding",
    title: "美股账户准备与入金",
    description: "先认清账户、算清换汇费用，再核对开户与券商入金资料。",
    introduction: "从账户主体、申请材料与汇款总成本开始，再按自己的条件选择账户和券商。入金前分清付款人、收款主体与证券账户，最后进入对应平台图解；各平台是按需选择的分支，不需要全部开户。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/broker-ivory.webp",
    cardArtwork: "/images/articles/covers/series-us-stock-funding-title-v2.webp",
    mapRouteIds: ["transfer-to-us-broker", "traditional-us-stocks"],
    stages: [
      { id: "compare", title: "先比较账户", description: "先核对账户主体、材料与资金成本，再比较平台和资产权益。" },
      { id: "accounts", title: "按需准备账户", description: "iFAST、Wise 等是不同选项；已有账户可跳过。" },
      { id: "brokers", title: "选择券商", description: "按自己的资格与需求选择，不必全部开户。" },
      { id: "transfers", title: "查阅转账流程", description: "先核对同名、收款资料与附言，再进入已有平台的入金和回款图解。" },
    ],
    chapters: [
      { title: "开户前的账户核对", articleId: "bank-account-preparation", stageId: "compare" },
      { title: "换汇与汇款总成本", articleId: "bank-fx-transfer-cost", stageId: "compare" },
      { title: "平台与资金路径对比", articleId: "us-stock-platform-comparison", stageId: "compare" },
      { title: "美资券商对比", articleId: "bbae-schwab-ibkr-comparison", stageId: "compare", summary: "BBAE、嘉信与盈透：背景、申请资格、交易费与资金往返，按同一订单比较。" },
      { title: "BIT 与券商对比", articleId: "bit-comparison", stageId: "compare" },
      { title: "华美银行开户", articleId: "east-west-bank-guide", stageId: "accounts", summary: "区分华美美国账户与 Velo，核对国内地址证明、开户材料和费用。" },
      { title: "iFAST 开户", articleId: "ifast-guide", stageId: "accounts" },
      { title: "Wise 注册", articleId: "wise-register", stageId: "accounts" },
      { title: "SGB 开户", articleId: "SGB-register", stageId: "accounts", summary: "新加坡海湾银行选项；资格、监管主体与资金用途需单独核对。" },
      { title: "盈透开户", articleId: "IBKR", stageId: "brokers", summary: "开户图文；文内部分入金内容仍为视频链接。" },
      { title: "BBAE 开户", articleId: "BBAE", stageId: "brokers" },
      { title: "嘉信开户", articleId: "jiaxin", stageId: "brokers" },
      { title: "第一证券开户", articleId: "diyi", stageId: "brokers" },
      { title: "券商入金资料核对", articleId: "bank-broker-funding-details", stageId: "transfers" },
      { title: "StarryBlu 转账到盈透", articleId: "StarryBlu-vcard", stageId: "transfers", summary: "综合教程，汇款到盈透见第 3.4 节。" },
      { title: "SafePal / 众安入金盈透", articleId: "safepal-za-ibkr-funding", stageId: "transfers" },
      { title: "SafePal 汇款回国内", articleId: "safepal-bank-remittance", stageId: "transfers" },
    ],
  },
  {
    id: "crs-us-accounts",
    title: "CRS 与美国账户：华美开户、券商主体与境外所得",
    description: "四篇读懂华美银行、国内材料开户、BBAE／嘉信／盈透的账户申报规则，以及美股股息怎么申报。",
    kind: "topic",
    status: "updating",
    artwork: "/images/articles/category-icons/bank-ivory.webp",
    cardArtwork: "/images/articles/covers/us-brokerage-crs.webp",
    cover: "/images/articles/covers/us-brokerage-crs.webp",
    chapters: [
      { title: "认识华美银行", articleId: "east-west-bank-overview", summary: "分清美国华美、Velo 和华美中国，核对官网、开户主体与存款保险。" },
      { title: "华美银行开户", articleId: "east-west-bank-guide", summary: "准备国内证件、地址与资产证明，核对费用，到福利页联系开户。" },
      { title: "美国券商与 CRS", articleId: "us-stock-bank-routes", summary: "从华美银行和 BBAE、嘉信、盈透的文件，查实际账户主体、港卡和信息申报的关系。" },
      { title: "美股股息申报", articleId: "foreign-stock-income-records", summary: "从券商结单对到 1042-S，整理股息、卖出、预扣及境外税额抵免资料。" },
    ],
  },
  {
    id: "hk-stock-funding",
    title: "港卡与港股券商开户入金",
    description: "从开户材料、账户费用到入金核对，再查阅香港银行与券商图文。",
    introduction: "先学会核对账户主体、准备真实材料和计算汇款总成本，再选择银行与券商。已有账户可直接进入入金阶段，分清同名、收款资料与到账记录后查阅平台图解；各平台按需选择，不要求全部注册。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/bank-ivory.webp",
    cardArtwork: "/images/articles/covers/series-hk-stock-funding-title-v2.webp",
    mapRouteIds: ["hk-card-to-hk-broker", "domestic-to-hk-card", "traditional-ipo"],
    stages: [
      { id: "prepare", title: "开户与资金基础", description: "分清银行与支付账户，整理材料，并用同一笔预算比较换汇和汇款费用。" },
      { id: "banks", title: "选择香港银行", description: "先用对比枢纽筛选，再按材料与需求进入各行开户教程。" },
      { id: "brokers", title: "准备券商账户", description: "先查阅开户资格与所需材料。" },
      { id: "transfers", title: "核对资料与入金", description: "先理解同名、收款账号和附言，再查阅众安 / iFAST 入金复星的具体图解。" },
    ],
    chapters: [
      { title: "开户前的账户核对", articleId: "bank-account-preparation", stageId: "prepare" },
      { title: "换汇与汇款总成本", articleId: "bank-fx-transfer-cost", stageId: "prepare" },
      { title: "港卡怎么选", articleId: "hk-bank-comparison", stageId: "banks", summary: "对比枢纽：按远程／见证、月费低结存、入金用途筛选，再进各行专文。" },
      { title: "汇丰香港开户", articleId: "huifeng-register", stageId: "banks" },
      { title: "中银香港开户", articleId: "zhongying-register", stageId: "banks" },
      { title: "众安开户", articleId: "zhongan-register", stageId: "banks" },
      { title: "众安使用总览", articleId: "zhongan-intro", stageId: "banks", summary: "开户后的转账、卡片与投资功能边界。" },
      { title: "见证开户比较", articleId: "jianzheng", stageId: "banks", summary: "不赴港时的见证办理比较；材料与费用需逐项确认。" },
      { title: "Wise Witness 见证", articleId: "wise-witness-guide", stageId: "banks", summary: "见证开户方案比较；不代替各银行官方审核。" },
      { title: "大象（原天星）开户", articleId: "tianxing-register", stageId: "banks" },
      { title: "建行亚洲开户", articleId: "jianhang", stageId: "banks" },
      { title: "汇立银行开户", articleId: "huili", stageId: "banks" },
      { title: "蚂蚁银行（香港）开户", articleId: "xianggangmayi-register", stageId: "banks" },
      { title: "蚂蚁银行（澳门）开户", articleId: "aomenmayi-register", stageId: "banks" },
      { title: "平安数字银行开户", articleId: "pingan", stageId: "banks" },
      { title: "四家券商比较", articleId: "hk-sg-broker-comparison", stageId: "brokers", summary: "复星、致富、盈立新加坡与腾达的背景、费率及资金路径比较。" },
      { title: "复星开户", articleId: "futu-broker", stageId: "brokers" },
      { title: "致富开户", articleId: "zhifu", stageId: "brokers" },
      { title: "腾达开户", articleId: "tengda-broker", stageId: "brokers" },
      { title: "盈立新加坡开户", articleId: "usmart-sg", stageId: "brokers", summary: "盈立新加坡可用中国身份证线上申请；不要下载成香港版 App。" },
      { title: "券商入金资料核对", articleId: "bank-broker-funding-details", stageId: "transfers" },
      { title: "复星入金", articleId: "ifas-fuxing", stageId: "transfers" },
    ],
  },
  {
    id: "crypto-tools",
    title: "交易所与钱包支付工具",
    description: "怎么下载官方 App、怎么注册交易所，以及钱包卡支付成本怎么比。",
    introduction: "大家常问的就这几类：官方 App 怎么下载、假 App 怎么认，交易所怎么注册，入金和安全设置从哪看，以及钱包卡支付成本怎么比。下载和防假先看币安、OKX、Bitget、Bybit、Gate 的对照；注册按平台进专文。想先搞懂币、现货和转账，可以去「加密货币从 0 到 1」基础课系列。已经有账户，就直接看安全和入金；要用钱包卡付款，从费用对比开始再选卡。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/crypto-ivory.webp",
    cardArtwork: "/images/articles/covers/series-crypto-tools-title-v2.webp",
    mapRouteIds: ["crypto-u-card-consume", "hk-card-u-card-consume"],
    stages: [
      { id: "exchanges", title: "找官方 App 与交易所注册教程", description: "先看官方下载和防假，再按平台注册。已有账号，先确认能安全登录，再看付款后如何核对收币记录。", resources: [
        { title: "已有账号：设置双重验证与恢复方式", href: "/articles/crypto/exchange-account-security?series=crypto-basics" },
        { title: "已能登录：第一次用 C2C 买 USDT", href: "/articles/crypto/buy-usdt-p2p?series=crypto-basics" },
      ] },
      { id: "wallets", title: "算支付成本，选钱包卡", description: "先看同一笔订单在不同卡上各扣多少，再按自己常用的支付方式找对应卡片。", resources: [
        { title: "按申请地区和支付方式查 U 卡", href: "/card" },
      ] },
    ],
    chapters: [
      { title: "官方 App 下载与防假", articleId: "crypto-exchange-app-download", stageId: "exchanges", summary: "币安 / OKX / Bitget / Bybit / Gate 官方下载页怎么进，开发者怎么核对。" },
      { title: "币安注册", articleId: "biance-guide", stageId: "exchanges", summary: "币安怎么注册、实名认证和账户安全怎么做。" },
      { title: "OKX 注册", articleId: "okx-guide", stageId: "exchanges", summary: "OKX 怎么注册，官方下载后如何完成认证。" },
      { title: "Bitget 注册", articleId: "bitget-exchange", stageId: "exchanges", summary: "Bitget 怎么注册和入金，分清交易所与 Wallet。" },
      { title: "Bybit 注册", articleId: "bybit-guide", stageId: "exchanges", summary: "Bybit 怎么注册，先核资格再下官方 App。" },
      { title: "Gate 注册", articleId: "gate-exchange-guide", stageId: "exchanges", summary: "Gate 怎么注册，邀请码在哪填，分清交易所、Gate Wallet 和 Gate Card。" },
      { title: "Kraken 海妖注册", articleId: "kraken-guide", stageId: "exchanges", summary: "海妖怎么注册认证，加密入金、银行出金与返佣。" },
      { title: "U 卡费用与返现对比", articleId: "ucard-comparison", stageId: "wallets", summary: "比较七款 U 卡的开卡费、充值消费成本、奖励条件和支付绑定，附相同订单算例。" },
      { title: "Bitget Wallet 开卡", articleId: "bitget-vcard", stageId: "wallets" },
      { title: "SafePal 开卡", articleId: "safepal-vcard", stageId: "wallets" },
      { title: "Gate Card 费用与绑支付", articleId: "Gate-vcard", stageId: "wallets", summary: "开卡后核对费用磨损、支付宝／微信与 Apple Pay、账单对照。" },
      { title: "Bybit Card 开卡", articleId: "bybit-vcard", stageId: "wallets" },
      { title: "BenPay 开卡", articleId: "Benpay-vcard", stageId: "wallets" },
      { title: "MP Card 开卡", articleId: "MP-vcard", stageId: "wallets" },
      { title: "UU Wallet 开卡", articleId: "UUWallet-vcard", stageId: "wallets" },
      { title: "BiyaPay 使用", articleId: "biyapay", stageId: "wallets", summary: "账户、虚拟卡与股票相关功能；各服务资格分开核对。" },
      { title: "StableStock 使用", articleId: "stablestock", stageId: "wallets", summary: "稳定币入金与港股申购路径；产品文件与账户归属需自行核实。" },
    ],
  },
  {
    id: "ai-reading",
    title: "AI 工具与外文阅读",
    description: "账号准备、外文阅读与工具订阅。",
    introduction: "从 Google 账号和沉浸式翻译入手，再按需要学习 ChatGPT、Claude 的选卡、套餐和官方付款步骤；GamsGo 另讲第三方购买与交付。当前覆盖账号、翻译与订阅，尚不包含提示词、报告分析或自动化实战课程。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/ai-ivory.webp",
    cardArtwork: "/images/articles/covers/series-ai-reading-title-v2.webp",
    stages: [
      { id: "account", title: "准备账号", description: "已有可用账号可以跳过。" },
      { id: "reading", title: "阅读外文资料", description: "了解网页、视频与输入框翻译。" },
      { id: "subscription", title: "了解订阅方式", description: "按需阅读，先核对账号共享、隐私与服务限制，并分清官方结账与第三方渠道。" },
    ],
    chapters: [
      { title: "Google 注册", articleId: "google-id", stageId: "account" },
      { title: "沉浸式翻译使用", articleId: "immersive-translate-guide", stageId: "reading" },
      { title: "GamsGo 订阅", articleId: "gamsgo-guide", stageId: "subscription" },
      { title: "AI 订阅选卡", articleId: "chatgpt-which-card", stageId: "subscription" },
      { title: "ChatGPT 订阅", articleId: "chatgpt-how-to-subscribe", stageId: "subscription" },
      { title: "Claude 订阅", articleId: "claude-how-to-subscribe", stageId: "subscription" },
    ],
  },
  {
    id: "chatgpt-subscribe",
    title: "AI 工具订阅指南：ChatGPT、Claude 与付款",
    description: "从选卡到付款：了解 ChatGPT 与 Claude 的套餐，找到官方升级入口，按图填写卡片和账单资料；另有 GamsGo 第三方购买指南。",
    introduction: "还没有卡，先看申请条件、Wise 的近期实付反馈和充值准备；已有卡，可以直接进入 ChatGPT 或 Claude 教程。每篇讲清产品用途、套餐、按钮路径和付款字段，配合流程图完成操作。GamsGo 作为单独的第三方渠道，介绍账号交付与售后。卡片申请、服务地区和单笔付款条件分别核对。",
    kind: "tutorial",
    artwork: "/images/articles/covers/series-ai-subscribe-v3.webp",
    cardArtwork: "/images/articles/covers/series-ai-subscribe-v3.webp",
    status: "updating",
    chapters: [
      { title: "AI 订阅选卡", articleId: "chatgpt-which-card" },
      { title: "ChatGPT 订阅", articleId: "chatgpt-how-to-subscribe" },
      { title: "Claude 订阅", articleId: "claude-how-to-subscribe" },
      { title: "GamsGo 第三方订阅", articleId: "gamsgo-guide" },
    ],
  },
  {
    id: "us-stock-zero-to-one",
    title: "美股从 0~1 投资开户教程",
    description: "想买美股，却不知道先开哪张卡、选哪家券商？把开户、入金和第一笔交易，一步步讲清。",
    introduction: "第一次买美股，到底先开港卡，还是先开券商？钱怎么转进去，卖出后又怎么取回来？这套教程从这些问题开始，把银行、支付账户、港资与美资券商、BIT 和交易所的不同路径串起来。没有境外账户，就从账户准备开始；已有港卡或稳定币，就找到对应分支。跟着具体教程了解开户、入金、下单与出金，选出符合自己条件的一条路线，不必把所有平台都开一遍。",
    kind: "path", status: "updating", artwork: "/images/articles/category-icons/broker-ivory.webp",
    cardArtwork: "/images/articles/series/us-stock-zero-to-one-v2.webp",
    stages: [
      { id: "start", title: "先理解投资流程", description: "从资金、账户和产品的关系入门，先看懂传统证券与数字资产两条路线。" },
      { id: "accounts", title: "没有港卡时的准备", description: "比较可选的银行与支付服务；开户资格、可用收付款方式及初始充值来源需分别确认。已有港卡也可按需了解中转用途，不能默认每个账户都能衔接券商。" },
      { id: "banks", title: "港卡与美国银行", description: "先用港卡对比枢纽筛选，再按材料进入已经发表的各行教程。" },
      { id: "brokers", title: "选择证券账户", description: "分别了解港资、美资券商与 BIT 数字证券账户，核对签约实体、开户资格及可交易产品。" },
      { id: "exchanges", title: "了解交易所注册", description: "选择适合自己的交易所教程；C2C 是购买数字资产的方式，不等于证券入金，也不代表取得股票或相关产品的交易资格。" },
      { id: "practice", title: "交易基础与全流程", description: "先读懂账户购买力、订单与资金状态，再结合已有入金图解和完整指南，把买入与退出连起来。" },
    ],
    chapters: [
      { title: "美股投资流程入门", articleId: "us-stock-start", stageId: "start" },
      { title: "国内用户港美股起步", articleId: "domestic-hk-us-guide", stageId: "start", summary: "账户、资金与学习顺序总览；再按条件进入银行或券商分支。" },
      { title: "Wise 注册", articleId: "wise-register", stageId: "accounts", summary: "了解支付账户、本人收款资料与可用服务，先核对自己的地区及用途。" },
      { title: "iFAST 开户", articleId: "ifast-guide", stageId: "accounts", summary: "了解银行账户申请与收付款要求；开户不等于所有转账通道均可使用。" },
      { title: "StarryBlu 注册与开卡", articleId: "StarryBlu-vcard", stageId: "accounts", summary: "支付账户、充值转账与卡片消费教程；文中含香港资金通道示例，没有港卡时须另行确认初始充值来源。" },
      { title: "港卡怎么选", articleId: "hk-bank-comparison", stageId: "banks", summary: "对比枢纽：远程／见证、费用与入金用途；再进汇丰／众安等专文。" },
      { title: "华美银行开户", articleId: "east-west-bank-guide", stageId: "banks" },
      { title: "汇丰香港开户", articleId: "huifeng-register", stageId: "banks" },
      { title: "中银香港开户", articleId: "zhongying-register", stageId: "banks" },
      { title: "众安开户", articleId: "zhongan-register", stageId: "banks" },
      { title: "大象（原天星）开户", articleId: "tianxing-register", stageId: "banks" },
      { title: "美资券商对比", articleId: "bbae-schwab-ibkr-comparison", stageId: "brokers", summary: "先比较 BBAE、嘉信与盈透的账户条件和费用，再选择下面的开户教程。" },
      { title: "复星开户", articleId: "futu-broker", stageId: "brokers" },
      { title: "致富开户", articleId: "zhifu", stageId: "brokers" },
      { title: "腾达开户", articleId: "tengda-broker", stageId: "brokers" },
      { title: "盈透开户", articleId: "IBKR", stageId: "brokers" },
      { title: "BBAE 开户", articleId: "BBAE", stageId: "brokers" },
      { title: "嘉信开户", articleId: "jiaxin", stageId: "brokers" },
      { title: "第一证券开户", articleId: "diyi", stageId: "brokers" },
      { title: "BIT 开户与入金", articleId: "bit-account-guide", stageId: "brokers" },
      { title: "币安注册", articleId: "biance-guide", stageId: "exchanges" },
      { title: "OKX 注册", articleId: "okx-guide", stageId: "exchanges" },
      { title: "Bitget 注册", articleId: "bitget-exchange", stageId: "exchanges" },
      { title: "Bybit 注册", articleId: "bybit-guide", stageId: "exchanges" },
      { title: "账户余额与购买力", articleId: "us-stock-account-basics", stageId: "practice" },
      { title: "第一笔美股订单", articleId: "us-stock-first-order", stageId: "practice" },
      { title: "资金入账与结算", articleId: "us-stock-money-status", stageId: "practice" },
      { title: "复星入金实操", articleId: "ifas-fuxing", stageId: "practice" },
      { title: "美股投资全流程", articleId: "us-guide", stageId: "practice" },
    ],
  },

  {
    id: "starryblu-guide",
    title: "StarryBlu 专栏：算不算 U 卡、怎么选、开卡材料",
    description: "先分清 MPI 支付账户与稳定币 U 卡，再和 Wise 等比用途，核对护照／身份证 KYC，最后进入完整开户充值教程。",
    introduction: "StarryBlu 是新加坡 MPI 多币种支付账户与卡片路径，不是稳定币 U 卡，页面出现 OCBC 也不等于个人华侨银行账户。本专栏三篇澄清品类、对比用途与材料，第四篇回到站内完整开户充值实操；费用、排队与卡片资格以 App／官网当日为准。",
    kind: "topic",
    artwork: "/images/articles/covers/series-starryblu-guide-title-v2.webp",
    cardArtwork: "/images/articles/covers/series-starryblu-guide-title-v2.webp",
    status: "updating",
    chapters: [
      { title: "StarryBlu 算不算 U 卡", articleId: "starryblu-is-ucard", summary: "MPI 法币账户＋卡 vs 稳定币 U 卡；OCBC 托管怎么理解。" },
      { title: "StarryBlu 和 Wise 怎么选", articleId: "starryblu-vs-wise", summary: "按收付款、卡片、入金券商与材料门槛分流。" },
      { title: "开卡需要护照吗", articleId: "starryblu-passport-kyc", summary: "护照做身份认证，身份证多作地址证明；以 App 页为准。" },
      { title: "开户充值与开卡教程", articleId: "StarryBlu-vcard", summary: "完整认证、充值、转出与卡片消费步骤。" },
    ],
  },

];

export function searchArticleSeries(query: string): ArticleSeries[] {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return articleSeries.filter((series) =>
    [series.id, series.title, series.description, series.introduction ?? "", ...series.chapters.map((chapter) => chapter.title)]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  );
}
