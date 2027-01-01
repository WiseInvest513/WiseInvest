// List thumbnails only. Original article illustrations and social previews stay independent.
export const ARTICLE_COVER_WIDTH = 640;
export const ARTICLE_COVER_HEIGHT = 360;

// Explicit user choices, not missing assets. Do not fall back to body screenshots.
export const articleCoverOmissions: Record<string, string> = {};

export const articleCovers: Record<string, { src: string; alt: string; topics: string[] }> = {
  "spacex-how-to-buy": {
    src: "/images/articles/covers/spacex-how-to-buy.webp",
    alt: "SpaceX 股票怎么买？以发射架和券商委托单呈现账户与交易资格主题",
    topics: ["SpaceX", "美股", "券商账户"],
  },
  "anthropic-how-to-buy": {
    src: "/images/articles/covers/anthropic-how-to-buy.webp",
    alt: "Anthropic 股票怎么买？对照普通股与代币化权益的三条路径",
    topics: ["Anthropic", "美股", "代币化美股"],
  },
  "ai-bubble-45-days": {
    src: "/images/articles/covers/ai-bubble-45-days.webp",
    alt: "AI 股回调 45 天复盘，玻璃球与处理器呼应估值、利率和流动性",
    topics: ["AI", "美股", "市场回调"],
  },
  "gate-exchange-guide": { src: "/images/articles/covers/gate-exchange-guide.webp", alt: "Gate 注册与买币：资格、链上入金与现货交易，账户和资金路径概念图", topics: ["Gate", "注册", "现货"] },
  "ucard-subscribe-chatgpt": { src: "/images/articles/covers/ucard-subscribe-chatgpt.webp", alt: "U 卡订阅 ChatGPT：开卡、充值与官网付款，支付流程概念图", topics: ["U卡", "ChatGPT", "订阅"] },
  "naval-leverage": { src: "/images/articles/covers/naval-leverage.webp", alt: "纳瓦尔所说的杠杆：劳动、产品与资本", topics: ["纳瓦尔", "杠杆"] },
  "buffett-florida-1998-speech": { src: "/images/articles/covers/buffett-florida-1998-speech.webp", alt: "巴菲特 1998 年佛罗里达大学演讲中文全文", topics: ["巴菲特", "演讲"] },
  "space-industry-top10-2026": { src: "/images/articles/covers/space-industry-top10-2026.webp", alt: "2026 商业航天十家公司：火箭、卫星与数据业务", topics: ["商业航天", "公司研究"] },
  "sk-hynix-history": { src: "/images/articles/covers/sk-hynix-history.webp", alt: "SK 海力士四十年简史：DRAM、NAND 与 HBM", topics: ["海力士", "HBM"] },
  "ai-capex-chain-map": { src: "/images/articles/covers/ai-capex-chain-map.webp", alt: "AI 资本开支产业链：从 GPU 到电力和软件回报", topics: ["AI", "资本开支"] },
  "nasdaq-sp500-bluebook-guide": { src: "/images/articles/covers/nasdaq-sp500-bluebook-guide.webp", alt: "纳指与标普投资蓝皮书导读", topics: ["纳指", "标普500"] },
  "easyclaw-ai-research-system": { src: "/images/articles/covers/easyclaw-ai-research-system.webp", alt: "EasyClaw AI 投研系统：选股、盯盘与逻辑跟踪", topics: ["AI", "投研"] },
  "how-to-buy-bitcoin": {
    src: "/images/articles/covers/how-to-buy-bitcoin.webp",
    alt: "比特币怎么买：币安、Bitget 现货买入教程，图中标出币安交易对和买入按钮",
    topics: ["比特币", "现货", "买币教程"],
  },
  "memory-hbm-dram-nand": {
    src: "/images/articles/covers/memory-hbm-dram-nand.webp",
    alt: "多生产一份 HBM，会少多少普通 DRAM？",
    topics: ["存储","HBM","DRAM","NAND"],
  },
  "gpu-asic-industry": {
    src: "/images/articles/covers/gpu-asic-industry.webp",
    alt: "云厂商自研芯片，要跑多少请求才比买 GPU 划算？",
    topics: ["AI 芯片","GPU","ASIC"],
  },
  "cloud-capex-supplier-revenue": {
    src: "/images/articles/covers/cloud-capex-supplier-revenue.webp",
    alt: "云厂商花 10 亿元建机房，芯片厂当季能记多少收入？",
    topics: ["云与平台","AI 基础设施","资本开支"],
  },
  "apple-business-earnings": {
    src: "/images/articles/covers/apple-business-earnings.webp",
    alt: "苹果每股多赚的 1.38 美元，有多少来自股数减少？",
    topics: ["硬件","服务","回购"],
  },
  "amazon-business-earnings": {
    src: "/images/articles/covers/amazon-business-earnings.webp",
    alt: "AWS 贡献了亚马逊过半经营利润，自由现金流为什么还在降？",
    topics: ["电商","AWS","广告"],
  },
  "alphabet-business-earnings": {
    src: "/images/articles/covers/alphabet-business-earnings.webp",
    alt: "谷歌多赚的搜索广告费，能证明 AI 搜索赚钱吗？",
    topics: ["搜索广告","云服务","AI"],
  },
  "meta-business-earnings": {
    src: "/images/articles/covers/meta-business-earnings.webp",
    alt: "Meta 的广告多卖了 22%，多赚的钱去了哪里？",
    topics: ["广告","资本开支"],
  },
  "tesla-business-earnings": {
    src: "/images/articles/covers/tesla-business-earnings.webp",
    alt: "特斯拉少赚的汽车毛利，储能补上了多少？",
    topics: ["汽车","储能"],
  },
  "adobe-business-earnings": {
    src: "/images/articles/covers/adobe-business-earnings.webp",
    alt: "设计师用了 Firefly，Adobe 就能多收一份钱吗？",
    topics: ["订阅","ARR","AI 付费"],
  },
  "costco-business-earnings": {
    src: "/images/articles/covers/costco-business-earnings.webp",
    alt: "Costco 会员费涨了，顾客为什么还愿意回来？",
    topics: ["零售","同店销售","会员费"],
  },
  "us-earnings-reading": {
    src: "/images/articles/covers/us-earnings-reading.webp",
    alt: "一份美股财报怎么读？从营收、利润到现金流与公司指引",
    topics: ["财报","三张报表","公司指引"],
  },
  "earnings-expectations-guide": {
    src: "/images/articles/covers/earnings-expectations-guide.webp",
    alt: "财报“超预期”是什么意思？实际业绩、市场预期与公司指引怎么比较",
    topics: ["实际业绩","市场预期","公司指引"],
  },
  "nasdaq-fund-company-earnings": {
    src: "/images/articles/covers/nasdaq-fund-company-earnings.webp",
    alt: "买的是纳指基金，为什么还要看英伟达、微软的财报？",
    topics: ["指数权重","基金持仓","人民币净值"],
  },
  "quarterly-company-checklist": {
    src: "/images/articles/covers/quarterly-company-checklist.webp",
    alt: "看完财报之后做什么？建立自己的季度跟踪清单",
    topics: ["季度跟踪","核验条件"],
  },
  "micron-business-earnings": {
    src: "/images/articles/covers/micron-business-earnings.webp",
    alt: "美光靠什么赚钱？从 DRAM、NAND 到 HBM，怎样读懂它的财报",
    topics: ["存储","DRAM","NAND","HBM"],
  },
  "broadcom-business-earnings": {
    src: "/images/articles/covers/broadcom-business-earnings.webp",
    alt: "博通靠什么赚钱？定制芯片、网络与软件业务怎么拆开看",
    topics: ["定制芯片","ASIC","网络","基础设施软件"],
  },
  "nvidia-business-earnings": {
    src: "/images/articles/covers/nvidia-business-earnings.webp",
    alt: "英伟达财报怎么看？从计算、网络到毛利率与现金回款",
    topics: ["GPU","计算","网络","AI 基础设施"],
  },
  "microsoft-ai-earnings": {
    src: "/images/articles/covers/microsoft-ai-earnings.webp",
    alt: "微软的 AI 投入怎样变成收入？Azure、软件订阅与资本开支怎么读",
    topics: ["云与平台","Azure","资本开支"],
  },
  "december-2026-account-rewards": {
    src: "/images/articles/covers/december-2026-account-rewards.webp",
    alt: "12月开户福利：致富、复星、腾达、BIT、BBAE与Kraken的入金奖励怎么拿",
    topics: ["12月福利", "开户", "入金", "致富", "复星", "腾达", "BIT", "BBAE", "Kraken"],
  },
  "overseas-start": {
    src: "/images/articles/covers/overseas-start.webp",
    alt: "出海准备，从这里开始：账号、下载、手机号与上网",
    topics: ["出海", "Google", "Gmail", "Apple ID", "应用下载", "Telegram", "手机号"],
  },
  "overseas-mobile-basics": {
    src: "/images/articles/covers/overseas-mobile-basics.webp",
    alt: "手机号与 eSIM 怎么选：收短信、旅行流量与工具卡",
    topics: ["手机号", "SIM", "eSIM", "XeSIM", "BeeSIM", "giffgaff", "旅行流量"],
  },
  "mac-mini-ai-agent-video": {
    src: "/images/articles/covers/mac-mini-ai-agent-video.webp",
    alt: "一个人一台 Mac mini，用 AI Agent 做全自动化财经自媒体",
    topics: ["AI Agent", "Mac mini", "Codex", "财经视频"],
  },
  "kraken-ink-points": {
    src: "/images/articles/covers/kraken-ink-points.webp",
    alt: "海妖 $INK 积分攻略，Kraken Pro 签到与 xStocks 链上积分",
    topics: ["Kraken Pro", "海妖", "Ink Points", "xStocks", "xPoints"],
  },
  "kraken-guide": {
    src: "/images/articles/covers/kraken-guide.webp",
    alt: "Kraken 海妖交易所：从注册到交易，开户认证、加密入金、法币出金、理财与 IPO 教程",
    topics: ["Kraken", "海妖", "交易所", "USDC", "入金", "出金", "iFAST", "众安", "返佣"],
  },
  "kraken-december-2026": {
    src: "/images/articles/covers/kraken-december-2026.webp",
    alt: "海妖 Kraken 12 月活动：考试号、节日抽奖与亚太交易赛",
    topics: ["Kraken", "海妖", "12月福利", "考试号", "抽奖", "交易赛"],
  },
  "bbae-schwab-ibkr-comparison": {
    src: "/images/articles/covers/bbae-schwab-ibkr-comparison.webp",
    alt: "美资券商怎么选：BBAE、嘉信理财与 IBKR 盈透的品牌图标，背景、费用与入出金对比",
    topics: ["券商对比", "BBAE", "嘉信", "IBKR", "盈透", "美股", "费用", "换汇"],
  },
  "hk-sg-broker-comparison": {
    src: "/images/articles/covers/hk-sg-broker-comparison-logos.webp",
    alt: "四家券商怎么选：复星、致富、盈立新加坡 SG 与腾达的品牌图标，背景、费用与入出金对比",
    topics: ["券商对比", "复星", "致富", "盈立", "腾达", "港股", "美股", "费用"],
  },
  "qqq-buying-walkthrough": {
    src: "/images/articles/covers/qqq-buying-walkthrough.webp",
    alt: "纳斯达克怎么买：从人民币到 QQQ，六条购买路径图解",
    topics: ["纳斯达克", "QQQ", "支付宝", "银河", "券商", "稳定币", "费用"],
  },
  "crypto-market-basics": {
    src: "/images/articles/covers/crypto-market-basics.webp",
    alt: "价格、市值与流动性，Wise 银白玻璃主题封面",
    topics: ["加密货币","价格、市值与流动性"],
  },
  "crypto-stablecoin-basics": {
    src: "/images/articles/covers/crypto-stablecoin-basics.webp",
    alt: "稳定币与美元区别，Wise 银白玻璃主题封面",
    topics: ["加密货币","稳定币与美元区别","USDT","USDC","稳定币"],
  },
  "crypto-explorer-reading": {
    src: "/images/articles/covers/crypto-explorer-reading.webp",
    alt: "链上交易查账，Wise 银白玻璃主题封面",
    topics: ["加密货币","链上交易查账"],
  },
  "crypto-practice-check": {
    src: "/images/articles/covers/crypto-practice-check.webp",
    alt: "综合练习与复盘，Wise 银白玻璃主题封面",
    topics: ["加密货币","综合练习与复盘"],
  },
  "crypto-account-security": {
    src: "/images/articles/covers/crypto-account-security.webp",
    alt: "账户安全与恢复，Wise 银白玻璃主题封面",
    topics: ["加密货币","账户安全","恢复"],
  },
  "crypto-first-spot-trade": {
    src: "/images/articles/covers/crypto-first-spot-trade.webp",
    alt: "第一笔现货买卖，Wise 银白玻璃主题封面",
    topics: ["加密货币","第一笔现货买卖"],
  },
  "crypto-cost-and-profit": {
    src: "/images/articles/covers/crypto-cost-and-profit.webp",
    alt: "成本与盈亏核算，Wise 银白玻璃主题封面",
    topics: ["加密货币","成本","盈亏核算"],
  },
  "crypto-selling-and-cashout": {
    src: "/images/articles/covers/crypto-selling-and-cashout.webp",
    alt: "卖币与法币出金，Wise 银白玻璃主题封面",
    topics: ["加密货币","卖币","法币出金"],
  },
  "crypto-wallet-first-use": {
    src: "/images/articles/covers/crypto-wallet-first-use.webp",
    alt: "钱包创建与收发，Wise 银白玻璃主题封面",
    topics: ["加密货币","钱包创建","收发","钱包"],
  },
  "crypto-wallet-permissions": {
    src: "/images/articles/covers/crypto-wallet-permissions.webp",
    alt: "钱包授权与防骗，Wise 银白玻璃主题封面",
    topics: ["加密货币","钱包授权","防骗","钱包"],
  },
  "crypto-first-steps": {
    src: "/images/articles/covers/crypto-first-steps.webp",
    alt: "加密基础：数字资产、账户与钱包的银白玻璃概念封面",
    topics: ["加密货币", "BTC", "ETH", "USDT", "稳定币", "钱包"],
  },
  "crypto-buying-platforms": {
    src: "/images/articles/covers/crypto-buying-platforms.webp",
    alt: "第一次买币去哪里：交易所账户与钱包入口的银白玻璃封面",
    topics: ["加密货币", "交易所", "钱包", "购买渠道", "DEX"],
  },
  "crypto-c2c-funding": {
    src: "/images/articles/covers/crypto-c2c-funding.webp",
    alt: "C2C 入金：订单、付款与资产释放的银白玻璃封面",
    topics: ["币安", "C2C", "P2P", "入金", "USDT"],
  },
  "crypto-c2c-freeze": {
    src: "/images/articles/covers/crypto-c2c-freeze-title-v2.webp",
    alt: "C2C 买 U：冻卡怎么办；银行风控、司法冻结、处理路径，银白玻璃主题封面",
    topics: ["C2C","冻卡","USDT","银行风控","司法冻结"],
  },
  "crypto-spot-futures": {
    src: "/images/articles/covers/crypto-spot-futures.webp",
    alt: "现货与合约：资产持仓和保证金头寸的银白玻璃对比封面",
    topics: ["现货", "合约", "杠杆", "保证金", "强平", "订单"],
  },
  "crypto-transfer-basics": {
    src: "/images/articles/covers/crypto-transfer-basics.webp",
    alt: "转账前先核对：链上网络、地址与接收记录的银白玻璃封面",
    topics: ["链上转账", "钱包", "网络", "Memo", "到账", "保管"],
  },
  "wise-witness-guide": {
    src: "/images/articles/covers/wise-witness-guide.webp",
    alt: "Wise Witness 见证开户：银白玻璃银行与身份核验凭证",
    topics: ["见证开户", "境外账户", "银行对比", "网点查询", "Wise Witness"],
  },
  "us-stock-account-basics": {
    src: "/images/articles/covers/us-stock-account-basics.webp",
    alt: "看懂美股账户：现金、证券持仓与账户余额的银白玻璃概念封面",
    topics: ["美股", "现金账户", "保证金账户", "购买力", "币种"],
  },
  "us-stock-first-order": {
    src: "/images/articles/covers/us-stock-first-order.webp",
    alt: "第一笔美股订单：报价、委托与成交凭证的银白玻璃概念封面",
    topics: ["美股", "限价单", "市价单", "交易时段", "订单"],
  },
  "us-stock-money-status": {
    src: "/images/articles/covers/us-stock-money-status.webp",
    alt: "看懂资金状态：银行汇款、证券账户与资金回程的银白玻璃概念封面",
    topics: ["美股", "入金", "结算", "出金", "资金状态"],
  },
  "safepal-za-ibkr-funding": {
    src: "/images/articles/covers/safepal-za-ibkr-funding.webp",
    alt: "SafePal 与众安入金盈透：米白钱包、欧元凭证与青绿银行连接证券账户",
    topics: ["SafePal", "Fiat24", "众安", "ZA Bank", "盈透", "IBKR", "出入金", "欧元", "美元"],
  },
  "us-stock-start": {
    src: "/images/articles/covers/us-stock-start.webp",
    alt: "美股从 0 到 1：银行账户、证券交易与资金回程的银白玻璃流程封面",
    topics: ["美股", "入门", "开户", "入金", "证券账户", "交易所"],
  },
  "safepal-bank-remittance": {
    src: "/images/articles/covers/safepal-bank-remittance.webp",
    alt: "SafePal 汇款实操：米白银行、深蓝钱包与欧元凭证，2025 年实测记录",
    topics: ["SafePal", "Fiat24", "出入金", "USDC", "跨境汇款", "结汇"],
  },
  "sp500-midterm-strategy": {
    src: "/images/articles/covers/sp500-midterm-strategy.webp",
    alt: "标普 500 中期选举后的投资窗口：银白日历与玻璃市场波动带",
    topics: ["标普500", "中期选举", "投资策略", "ETF", "历史回测"],
  },
  "collective-ipo-guide": { src: "/images/articles/covers/collective-ipo-guide-title-v2.webp", alt: "A 股集合打新：参与与收益分配；持仓、配号、分成，银白玻璃主题封面", topics: ["A股", "集合打新", "新股申购", "配号", "收益分配"] },
  "etf-how-it-works": {"src":"/images/articles/covers/etf-how-it-works-title-v2.webp","alt":"ETF：如何运作；基金份额、底层资产、申购赎回，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "etf-major-products": {"src":"/images/articles/covers/etf-major-products-title-v2.webp","alt":"美股 ETF：怎么选；SPY、QQQ、VTI 等产品对比，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "etf-nasdaq-vs-sp500": {"src":"/images/articles/covers/etf-nasdaq-vs-sp500-title-v2.webp","alt":"纳指与标普：有什么区别；选股规则、权重、重叠持仓，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "etf-premium-nav": {"src":"/images/articles/covers/etf-premium-nav-title-v2.webp","alt":"ETF 溢价：与 QDII 限购；报价、净值、申购额度，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "etf-understand-returns": {"src":"/images/articles/covers/etf-understand-returns-title-v2.webp","alt":"ETF 收益：为什么不一样；分红、汇率、费用、买入时点，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "etf-historical-drawdowns": {"src":"/images/articles/covers/etf-historical-drawdowns-title-v2.webp","alt":"纳指与标普：历史回撤有多大；下跌幅度、修复时间、持有压力，银白玻璃主题封面","topics":["ETF","纳斯达克100","标普500","指数基金"]},
  "us-stock-platform-comparison": {
    src: "/images/articles/covers/us-stock-platform-comparison.webp",
    alt: "买美股之前先选对路径：基金文件、证券电脑与链上连接的银白玻璃封面",
    topics: ["美股", "平台对比", "基金", "券商", "数字证券", "链上产品"],
  },
  "galaxy-etf-guide": {
    src: "/images/articles/covers/galaxy-etf-guide.webp",
    alt: "银河证券 ETF 免五指南：银河标志、玻璃铭牌与佣金计算器的银白封面",
    topics: ["银河证券", "ETF", "免五", "佣金", "开户"],
  },
  "bit-account-guide": {
    src: "/images/articles/covers/bit-account-guide.webp",
    alt: "BIT 开户与入金：稳定币钱包、身份资料与证券账户的米白深蓝立体封面",
    topics: ["BIT", "开户", "稳定币", "入金"],
  },
  "bit-comparison": {
    src: "/images/articles/covers/bit-comparison.webp",
    alt: "BIT 值不值得用：链上美股、港资券商与美资券商的米白深蓝立体对比封面",
    topics: ["BIT", "券商对比", "交易费用", "开户福利"],
  },
  "nasdaq-investment-guide": {
    src: "/images/articles/covers/nasdaq-investment-guide.webp",
    alt: "纳斯达克投资：六条路径一次讲清，基金、券商与链上资产的银白概念封面",
    topics: ["纳斯达克", "投资路径", "基金", "QQQ", "链上资产"],
  },
  "IBKR": {
    src: "/images/articles/covers/IBKR.webp",
    alt: "盈透证券 IBKR 开户与使用：手机、账户申请资料及文件夹的银白概念封面",
    topics: ["IBKR","盈透证券","开户","入金","交易准备"],
  },
  "tengda-broker": {
    src: "/images/articles/covers/tengda-broker.webp",
    alt: "腾达证券开户与入金：笔记本电脑、账户凭证与文件夹的银白概念封面",
    topics: ["腾达证券","GigaMoney","开户","入金","账户准备"],
  },
  "ifas-fuxing": {
    src: "/images/articles/covers/ifas-fuxing.webp",
    alt: "复星证券银行入金指南：两路银行账户连接证券账户的银白玻璃概念封面",
    topics: ["复星证券","入金","众安","iFAST","银行转账"],
  },
  "futu-broker": {
    src: "/images/articles/covers/futu-broker.webp",
    alt: "复星证券开户使用指南：开户文件、账户凭证与签字笔的银白概念封面",
    topics: ["复星证券","开户","产品认识","账户","基础功能"],
  },
  "SGB-register": {
    src: "/images/articles/covers/SGB-register.webp",
    alt: "SGB 银行开户指南，玻璃银行与账户资料夹",
    topics: ["SGB银行","开户","资金路径"],
  },
  "jianzheng": {
    src: "/images/articles/covers/jianzheng.webp",
    alt: "香港银行见证开户，资料夹与玻璃银行入口",
    topics: ["香港银行","见证开户","材料准备"],
  },
  "huili": {
    src: "/images/articles/covers/huili.webp",
    alt: "汇立银行开户与转账，手机与玻璃账户连接",
    topics: ["汇立银行","开户","转账"],
  },
  "jianhang": {
    src: "/images/articles/covers/jianhang.webp",
    alt: "建行亚洲开户指南，两地银行账户连接",
    topics: ["建行亚洲","开户","两地账户"],
  },
  "pingan": {
    src: "/images/articles/covers/pingan.webp",
    alt: "平安数字银行开户指南，手机与身份验证卡",
    topics: ["平安数字银行","开户","身份验证"],
  },
  "zhongan-intro": {
    src: "/images/articles/covers/zhongan-intro.webp",
    alt: "众安银行使用指南，数字银行与钱包概念",
    topics: ["众安银行","开户","转账","消费","投资"],
  },
  "StockCoin": {
    src: "/images/articles/covers/StockCoin.webp",
    alt: "StockCoin 链上打新指南：证券资料、金属链节与玻璃文件的概念封面",
    topics: ["StockCoin","链上打新","产品认识","账户准备","申购"],
  },
  "stablestock": {
    src: "/images/articles/covers/stablestock.webp",
    alt: "StableStock 港美股入门：透明玻璃桥连接数字钱包与证券资料的封面",
    topics: ["StableStock","港美股","稳定币","入金","交易流程"],
  },
  "VIP": {
    src: "/images/articles/covers/VIP.webp",
    alt: "Wise VIP 服务体系介绍：学习书籍、放大镜与社群玻璃图形的封面",
    topics: ["Wise VIP","服务体系","研究工具","学习","社群"],
  },
  "web-guide": {
    src: "/images/articles/covers/web-guide.webp",
    alt: "Wise 网站使用指南：玻璃网站窗口与学习研究工具的概念封面",
    topics: ["Wise 网站","投资学习","数据工具","出海","使用指南"],
  },
  "beesim-guide": {
    src: "/images/articles/covers/beesim-guide.webp",
    alt: "BeeSIM 开通与使用：手机、工具卡与蓝牙连接的银白概念封面",
    topics: ["BeeSIM","工具卡","蓝牙","eSIM","使用教程"],
  },
  "xesim-guide": {
    src: "/images/articles/covers/xesim-guide.webp",
    alt: "Xesim 申请与开通：SIM 工具卡、配置文件与旅行手册的概念封面",
    topics: ["Xesim","申请","绑定","eSIM","套餐"],
  },
  "giffgaff-guide": {
    src: "/images/articles/covers/giffgaff-guide.webp",
    alt: "giffgaff 激活与保号：SIM 卡、日历与旅行资料的银白概念封面",
    topics: ["giffgaff","激活","保号","手机卡","日常维护"],
  },
  "MP-vcard": {
    src: "/images/articles/covers/MP-vcard.webp",
    alt: "MPCard 申请与使用教程，注册认证、充值开卡和支付绑定",
    topics: ["MPCard","充值开卡","支付绑定"],
  },
  "Gate-vcard": {
    src: "/images/articles/covers/Gate-vcard.webp",
    alt: "Gate 与 Gate Card 注册与开卡教程，账户注册、身份认证和卡片申请",
    topics: ["Gate Card","账户注册","卡片申请"],
  },
  "bitget-vcard": {
    src: "/images/articles/covers/bitget-vcard.webp",
    alt: "Bitget Wallet Card 申请与使用教程，钱包创建、地址证明和支付绑定",
    topics: ["Bitget Wallet","地址证明","支付绑定"],
  },
  "StarryBlu-vcard": {
    src: "/images/articles/covers/StarryBlu-vcard.webp",
    alt: "StarryBlu 开户与转账教程，账户申请、资金转入和转账使用",
    topics: ["StarryBlu","账户申请","转账使用"],
  },
  "UUWallet-vcard": {
    src: "/images/articles/covers/UUWallet-vcard.webp",
    alt: "UU Wallet 开卡与支付教程，钱包注册、充值开卡和日常支付",
    topics: ["UU Wallet","充值开卡","日常支付"],
  },
  "Benpay-vcard": {
    src: "/images/articles/covers/Benpay-vcard.webp",
    alt: "BenPay 开卡与订阅教程，卡片申请、账户充值和订阅支付",
    topics: ["BenPay","卡片申请","订阅支付"],
  },
  "ucard-comparison": {
    src: "/images/articles/covers/ucard-comparison-fees.webp",
    alt: "虚拟 U 卡费用与返现对比，Bitget Wallet、Bybit 与 Gate 品牌标识",
    topics: ["虚拟 U 卡","U 卡对比","开卡费","消费成本","返现","支付绑定"],
  },
  "hk-bank-comparison": {
    src: "/images/articles/covers/hk-bank-comparison-title-v2.webp",
    alt: "香港银行卡：怎么选；远程与见证、费用、入金用途，银白玻璃主题封面",
    topics: ["港卡怎么选","香港银行","众安","汇丰","见证开户","月费"],
  },
  "bank-account-preparation": {
    src: "/images/articles/covers/bank-account-preparation.webp",
    alt: "开户前先核对：银行主体、申请材料与账户启用",
    topics: ["银行开户", "支付账户", "开户材料", "账户启用"],
  },
  "east-west-bank-overview": {
    src: "/images/articles/covers/east-west-bank-overview.webp",
    alt: "华美银行是什么？East West Bank 与 Velo",
    topics: ["华美银行", "Velo", "华美中国", "美国银行"],
  },
  "east-west-bank-guide": {
    src: "/images/articles/covers/east-west-bank-opening.webp",
    alt: "华美银行开户，材料与费用",
    topics: ["华美银行", "Velo", "银行开户", "地址证明"],
  },
  "east-west-bank-value-checking": {
    src: "/images/articles/covers/east-west-bank-value-checking.webp",
    alt: "华美银行 Value Checking 远程开户，视频见证与签字文件邮寄",
    topics: ["华美银行", "Value Checking", "远程开户", "视频见证", "首存", "月费"],
  },
  "us-accounts-crs": {
    src: "/images/articles/covers/us-brokerage-crs.webp",
    alt: "美股账户与 CRS，账户信息与税务居民",
    topics: ["CRS", "FATCA", "美国银行", "美股账户"],
  },
  "us-stock-bank-routes": {
    src: "/images/articles/covers/us-brokerage-accounts-crs.webp",
    alt: "美国券商有 CRS 吗？BBAE、嘉信和盈透",
    topics: ["CRS", "香港银行卡", "券商账户", "BBAE", "嘉信", "盈透"],
  },
  "foreign-stock-income-records": {
    src: "/images/articles/covers/overseas-stock-income-reporting.webp",
    alt: "境外股票所得申报，股息与交易所得",
    topics: ["境外所得", "股息", "交易记录", "个税申报"],
  },
  "bank-fx-transfer-cost": {
    src: "/images/articles/covers/bank-fx-transfer-cost.webp",
    alt: "换汇汇款算总账：汇率、扣费与净到账",
    topics: ["换汇", "汇款费用", "中转费", "净到账"],
  },
  "bank-broker-funding-details": {
    src: "/images/articles/covers/bank-broker-funding-details.webp",
    alt: "第一次券商入金：同名、收款资料与附言核对",
    topics: ["券商入金", "同名账户", "收款资料", "汇款附言"],
  },
  "us-guide": {
    src: "/images/articles/covers/us-guide.webp",
    alt: "美股投资账户与资金路径：玻璃银行、证券文件和连接路线的银白概念封面",
    topics: ["美股投资","银行入金","港美券商","BIT","交易所"],
  },
  "bybit-guide": {
    src: "/images/articles/covers/bybit-guide.webp",
    alt: "Bybit 开户与使用教程：手机和玻璃账户安全凭证的银白概念封面",
    topics: ["Bybit","注册","KYC","入金","账户安全"],
  },
  "biyapay": {
    src: "/images/articles/covers/biyapay.webp",
    alt: "BiyaPay 港美股与支付入门：银白钱包、概念支付卡与账户连接的封面",
    topics: ["BiyaPay","开户","港美股","虚拟卡","资金流转"],
  },
  "biance-guide": {
    src: "/images/articles/covers/biance-guide.webp",
    alt: "币安 Binance：注册、入金、买币，KYC 认证、账户安全与理财入门",
    topics: ["Binance", "KYC", "C2C 入金"],
  },
  "binance-referral": {
    src: "/images/articles/covers/binance-referral.webp",
    alt: "币安邀请码忘填后如何补绑：真实 Binance 金色标志与银白玻璃连接环的主题封面",
    topics: ["币安", "邀请码", "资格判断", "补绑", "官方入口"],
  },
  "bitget-referral": {
    src: "/images/articles/covers/bitget-referral.webp",
    alt: "Bitget 邀请码忘填或换绑怎么办：交易所真实双向折角标志与青绿玻璃主体的主题封面",
    topics: ["Bitget", "邀请码", "补绑", "换绑", "联系 Wise"],
  },
  "okx-guide": {
    src: "/images/articles/covers/okx-guide.webp",
    alt: "欧易 OKX：注册、入金、买币，KYC 认证、C2C 入金与 BTC 入门",
    topics: ["OKX", "C2C 入金", "BTC"],
  },
  "VIP002": {
    src: "/images/articles/covers/VIP002.webp",
    alt: "读懂美联储：看清资产的变化，政策预期 · 利率 · 资产定价",
    topics: ["美联储","利率","资产定价"],
  },
  "VIP001": {
    src: "/images/articles/covers/VIP001.webp",
    alt: "市场没结束：估值摩擦期，市场手记 Vol.01 · AI · 利率",
    topics: ["市场手记","AI","估值"],
  },
  "google-id": {
    src: "/images/articles/covers/google-id.webp",
    alt: "Google 账号：注册与安全设置，邮箱 · 手机验证 · 账号保护",
    topics: ["Google","注册","账号安全"],
  },
  "index-qa-2": {
    src: "/images/articles/covers/index-qa-2.webp",
    alt: "标普 / 纳指答疑：资金配置与复利，问答第二期 · 投资周期 · 风险管理",
    topics: ["问答第二期","资金配置","复利"],
  },
  "ifast-guide": {
    src: "/images/articles/covers/ifast-guide.webp",
    alt: "iFAST 英国银行：开户与入金教程，账户申请 · 多币种 · 跨境转账",
    topics: ["iFAST","开户","入金"],
  },
  "zhifu": {
    src: "/images/articles/covers/zhifu.webp",
    alt: "致富证券：开户与入金教程，账户申请 · 港美股 · 基础交易",
    topics: ["致富证券","开户","入金"],
  },
  "jiaxin": {
    src: "/images/articles/covers/jiaxin.webp",
    alt: "嘉信证券 Schwab：美股账户申请，材料准备 · 开户审核 · 入金",
    topics: ["Schwab","申请材料","账户审核"],
  },
  "aomenmayi-register": {
    src: "/images/articles/covers/aomenmayi-register.webp",
    alt: "澳门蚂蚁银行：开户与账户使用，材料准备 · 账户申请 · 入金",
    topics: ["澳门蚂蚁银行","开户","账户使用"],
  },
  "predict": {
    src: "/images/articles/covers/predict.webp",
    alt: "Predict 预测市场：从认识到上手，注册 · 充值 · 风险理解",
    topics: ["Predict","注册","风险理解"],
  },
  "BBAE": {
    src: "/images/articles/covers/BBAE.webp",
    alt: "BBAE 证券：开户与入金指南，平台介绍 · 账户申请 · 资金转入",
    topics: ["BBAE","账户申请","入金"],
  },
  "immersive-translate-guide": {
    src: "/images/articles/covers/immersive-translate-guide.webp",
    alt: "沉浸式翻译：打开双语信息世界，网页翻译 · 双语字幕 · 输入翻译",
    topics: ["沉浸式翻译","双语字幕","网页翻译"],
  },
  "passive-millionaire": {
    src: "/images/articles/covers/passive-millionaire.webp",
    alt: "长期定投：读懂时间与复利，持续投入 · 复利计算 · 投资周期",
    topics: ["长期定投","复利","投资周期"],
  },
  "safepal-vcard": {
    src: "/images/articles/covers/safepal-vcard.webp",
    alt: "SafePal 虚拟卡：申请与充值教程，身份认证 · 充值激活 · 支付绑定",
    topics: ["SafePal","认证","充值激活"],
  },
  "bybit-vcard": {
    src: "/images/articles/covers/bybit-vcard.webp",
    alt: "Bybit Card：申请与入金教程，账户准备 · 卡片申请 · 使用场景",
    topics: ["Bybit Card","申请","入金"],
  },
  "AppleID": {
    src: "/images/articles/covers/AppleID.webp",
    alt: "Apple 账号：美区注册与港区切换，账号准备 · 地区设置 · App 下载",
    topics: ["Apple 账号","美区注册","地区设置"],
  },
  "index-guide": {
    src: "/images/articles/covers/index-guide.webp",
    alt: "标普 500 · 纳指 100：指数投资完整指南，ETF · QDII · 产品比较",
    topics: ["ETF","QDII","指数投资"],
  },
  "index-practice": {
    src: "/images/articles/covers/index-practice.webp",
    alt: "标普 / 纳指基金：购买实操与费用，基金名称 · A/C 份额 · 持有成本",
    topics: ["基金购买","A/C 份额","持有成本"],
  },
  "index-qa-1": {
    src: "/images/articles/covers/index-qa-1.webp",
    alt: "标普 / 纳指答疑：新手常见问题，问答第一期 · 定投 · 基金选择",
    topics: ["问答第一期","定投","基金选择"],
  },
  "indexStock": {
    src: "/images/articles/covers/indexStock.webp",
    alt: "股票 · 国债 · 基金：一次读懂投资基础，资产类型 · 指数 · 利率",
    topics: ["股票","国债","基金"],
  },
  "idifferentIndex": {
    src: "/images/articles/covers/idifferentIndex.webp",
    alt: "场内与场外基金：看懂 ETF 的区别，交易机制 · 费用 · 流动性",
    topics: ["ETF","场内场外","交易费用"],
  },
  "bitget-exchange": {
    src: "/images/articles/covers/bitget-exchange.webp",
    alt: "Bitget 交易所：注册 · 入金 · 买币，KYC 认证 · 账户安全 · 功能入门",
    topics: ["Bitget","KYC","账户安全"],
  },
  "diyi": {
    src: "/images/articles/covers/diyi.webp",
    alt: "第一证券 Firstrade：美股开户指南，材料准备 · 账户申请 · 审核",
    topics: ["Firstrade","开户材料","审核"],
  },
  "xianggangmayi-register": {
    src: "/images/articles/covers/xianggangmayi-register.webp",
    alt: "蚂蚁银行（香港）：注册开户教程，材料准备 · 身份认证 · 账户申请",
    topics: ["香港蚂蚁银行","身份认证","开户"],
  },
  "huifeng-register": {
    src: "/images/articles/covers/huifeng-register.webp",
    alt: "汇丰 One 账户：线上开户教程，开户材料 · 信息填写 · 注意事项",
    topics: ["汇丰 One","开户材料","信息填写"],
  },
  "tianxing-register": {
    src: "/images/articles/covers/tianxing-register.webp",
    alt: "天星银行：注册与身份认证，开户准备 · 资料填写 · 申请流程",
    topics: ["天星银行","注册","身份认证"],
  },
  "zhongan-register": {
    src: "/images/articles/covers/zhongan-register.webp",
    alt: "众安银行 ZA Bank：注册开户教程，材料准备 · 身份认证 · 账户设置",
    topics: ["ZA Bank","开户","账户设置"],
  },
  "zhongying-register": {
    src: "/images/articles/covers/zhongying-register.webp",
    alt: "中银香港：注册开户指南，申请资料 · 信息填写 · 安全设置",
    topics: ["中银香港","申请资料","安全设置"],
  },
  "wise-register": {
    src: "/images/articles/covers/wise-register.webp",
    alt: "Wise 账户：注册与跨境收款，身份认证 · 多币种 · 账户设置",
    topics: ["Wise","账户注册","跨境收款"],
  },
  "gamsgo-guide": {
    src: "/images/articles/covers/gamsgo-guide.webp",
    alt: "GamsGo 订阅站：AI 工具使用指南，工具选择 · 订阅购买 · 使用流程",
    topics: ["GamsGo","AI 工具","订阅使用"],
  },
  "starryblu-vs-wise": {
    src: "/images/articles/covers/starryblu-vs-wise.webp",
    alt: "StarryBlu 和 Wise 怎么选：银白天平与两块支付账户玻璃牌，示意用途对比",
    topics: ["StarryBlu","Wise","支付账户对比","开户前核对"],
  },
  "starryblu-is-ucard": {
    src: "/images/articles/covers/starryblu-is-ucard.webp",
    alt: "StarryBlu 算不算 U 卡：MPI 支付账户与稳定币卡分开展示",
    topics: ["StarryBlu","U卡","MPI","品类澄清"],
  },
  "starryblu-passport-kyc": {
    src: "/images/articles/covers/starryblu-passport-kyc.webp",
    alt: "StarryBlu 开卡需要护照吗：护照与身份证材料分工示意",
    topics: ["StarryBlu","护照","KYC","开卡材料"],
  },
  "chatgpt-which-card": {
    src: "/images/articles/covers/chatgpt-which-card-glass-v2.webp",
    alt: "AI 订阅先选哪张卡：Bybit、Gate 与 MP，银白玻璃主题封面",
    topics: ["ChatGPT","官方订阅","虚拟卡","选卡"],
  },
  "chatgpt-how-to-subscribe": {
    src: "/images/articles/covers/chatgpt-how-to-subscribe-glass-v2.webp",
    alt: "开完卡怎么订阅 ChatGPT：官方结账与账单地址怎么填",
    topics: ["ChatGPT","官方订阅","账单地址","付款"],
  },
  "usmart-sg": {
    src: "/images/articles/covers/usmart-sg.webp",
    alt: "盈立证券新加坡身份证开户：区分香港版，按官方 App 如实填写资料",
    topics: ["盈立新加坡","uSMART SG","身份证开户","港美股"],
  },
  "tokenized-us-stocks": {
    src: "/images/articles/covers/tokenized-us-stocks.webp",
    alt: "代币化美股是什么：和券商买到的真股票有何区别，银白玻璃主题封面",
    topics: ["代币化美股","bStocks","OKX","链上美股","股东权利"],
  },
  "claude-how-to-subscribe": {
    src: "/images/articles/covers/claude-how-to-subscribe-glass-v2.webp",
    alt: "怎么订阅 Claude：用哪些卡付、账单地址怎么填",
    topics: ["Claude","官方订阅","信用卡","账单地址"],
  },
  "domestic-hk-us-guide": {
    src: "/images/articles/covers/domestic-hk-us-guide.webp",
    alt: "港美股投资入门：从开户到资金路径，银行账户 · 券商 · 入金",
    topics: ["港美股","银行账户","资金路径"],
  },
  "anthropic-ipo": {
    src: "/images/articles/covers/anthropic-ipo.webp",
    alt: "Anthropic IPO 估值怎么看？招股书与计算器呼应发行定价和公开轮复盘",
    topics: ["Anthropic", "IPO", "ANT", "Claude", "Bitget", "估值"],
  },

  // 交易所专题、跨境账户及本轮新增教程的独立封面。
  "binance-review": {
    src: "/images/articles/covers/binance-review.webp",
    alt: "币安是什么：一个账户的多种功能。交易 · 钱包 · 账户",
    topics: ["币安", "交易所", "钱包"],
  },
  "bitget-review": {
    src: "/images/articles/covers/bitget-review.webp",
    alt: "认识 Bitget：跟单与合约。现货 · 跟单 · 合约",
    topics: ["Bitget", "跟单", "合约"],
  },
  "bybit-review": {
    src: "/images/articles/covers/bybit-review.webp",
    alt: "认识 Bybit：产品与账户安全。产品分区 · 账户安全",
    topics: ["Bybit", "交易所", "账户安全"],
  },
  "gate-review": {
    src: "/images/articles/covers/gate-review.webp",
    alt: "认识 Gate：三条产品线。交易所 · 链上 · 支付",
    topics: ["Gate", "交易所", "产品"],
  },
  "kraken-review": {
    src: "/images/articles/covers/kraken-review.webp",
    alt: "认识 Kraken：加密与银行通道。账户 · 交易 · 法币进出",
    topics: ["Kraken", "法币通道", "交易所"],
  },
  "okx-review": {
    src: "/images/articles/covers/okx-review.webp",
    alt: "认识 OKX 欧易：交易所与钱包。交易所与 Web3 分开看",
    topics: ["OKX", "交易所", "Web3 钱包"],
  },
  "binance-referral-code": {
    src: "/images/articles/covers/binance-referral-code.webp",
    alt: "币安邀请码：在哪填，怎么查。填写位置 · 生效核对",
    topics: ["币安", "邀请码", "返佣"],
  },
  "bitget-referral-code": {
    src: "/images/articles/covers/bitget-referral-code.webp",
    alt: "Bitget 邀请码：大小写与返佣。邀请码的填法与账户权益",
    topics: ["Bitget", "邀请码", "返佣"],
  },
  "bybit-referral-code": {
    src: "/images/articles/covers/bybit-referral-code.webp",
    alt: "Bybit 邀请码：返佣与新手任务。邀请码与活动分开看",
    topics: ["Bybit", "邀请码", "新手任务"],
  },
  "gate-referral-code": {
    src: "/images/articles/covers/gate-referral-code.webp",
    alt: "Gate 邀请码：返佣与老账户补填。新账户与老账户分开看",
    topics: ["Gate", "邀请码", "补填"],
  },
  "kraken-referral-code": {
    src: "/images/articles/covers/kraken-referral-code.webp",
    alt: "海妖邀请码：注册权益怎么分。注册入口 · 权益核对",
    topics: ["Kraken", "邀请码", "注册权益"],
  },
  "okx-referral-code": {
    src: "/images/articles/covers/okx-referral-code.webp",
    alt: "欧易邀请码：自动带入怎么确认。注册字段 · 确认绑定",
    topics: ["OKX", "邀请码", "返佣"],
  },
  "okx-bybit-missing-referral-code": {
    src: "/images/articles/covers/okx-bybit-missing-referral-code.webp",
    alt: "欧易和 Bybit：忘填邀请码怎么办。新旧账户分别核对",
    topics: ["OKX", "Bybit", "邀请码补填"],
  },
  "binance-fee": {
    src: "/images/articles/covers/binance-fee.webp",
    alt: "币安手续费：挂单、吃单与返佣。交易量分档 · 实际扣费",
    topics: ["币安", "手续费", "Maker/Taker"],
  },
  "bitget-fee": {
    src: "/images/articles/covers/bitget-fee.webp",
    alt: "Bitget 手续费：等级与挂单吃单。费率等级 · 成交记录",
    topics: ["Bitget", "手续费", "Maker/Taker"],
  },
  "bybit-fee": {
    src: "/images/articles/covers/bybit-fee.webp",
    alt: "Bybit 手续费：现货和合约分开算。挂单、吃单和合约成本",
    topics: ["Bybit", "手续费", "现货与合约"],
  },
  "gate-fee": {
    src: "/images/articles/covers/gate-fee.webp",
    alt: "Gate 手续费：等级与返佣对账。成交单 · 返佣记录",
    topics: ["Gate", "手续费", "返佣"],
  },
  "kraken-fee": {
    src: "/images/articles/covers/kraken-fee.webp",
    alt: "海妖手续费：费率和出金成本。交易费率 · 法币提现",
    topics: ["Kraken", "手续费", "出金"],
  },
  "okx-fee": {
    src: "/images/articles/covers/okx-fee.webp",
    alt: "欧易手续费：等级与返佣。账户等级 · 费率核对",
    topics: ["OKX", "手续费", "交易量"],
  },
  "binance-deposit-fee-breakdown": {
    src: "/images/articles/covers/binance-deposit-fee-breakdown.webp",
    alt: "币安入金费用：同样预算到账多少。银行卡与链上，两条路线",
    topics: ["币安", "入金", "费用"],
  },
  "usdt-transfer-fees": {
    src: "/images/articles/covers/usdt-transfer-fees.webp",
    alt: "转账 100 USDT：提币费和 Gas。平台扣费 · 钱包网络费",
    topics: ["USDT", "提币费", "Gas"],
  },
  "binance-mainland-eligibility": {
    src: "/images/articles/covers/binance-mainland-eligibility.webp",
    alt: "币安大陆还能用吗：居住地与功能权限。真实居住地 · 账户可用范围",
    topics: ["币安", "居住地", "资格"],
  },
  "bitget-proof-of-address": {
    src: "/images/articles/covers/bitget-proof-of-address.webp",
    alt: "Bitget 地址证明：账单上传与补件。姓名 · 地址 · 日期",
    topics: ["Bitget", "地址证明", "补件"],
  },
  "bybit-deposit-eligibility": {
    src: "/images/articles/covers/bybit-deposit-eligibility.webp",
    alt: "Bybit 能否入金：先看账户资格。先确认资格，再核对网络",
    topics: ["Bybit", "入金", "账户资格"],
  },
  "kyc-failed": {
    src: "/images/articles/covers/kyc-failed.webp",
    alt: "交易所实名认证：失败卡在哪一步。证件 · 人脸 · 地址",
    topics: ["KYC", "实名认证", "账户"],
  },
  "okx-mainland-eligibility": {
    src: "/images/articles/covers/okx-mainland-eligibility.webp",
    alt: "欧易大陆能注册吗：开户、补件与迁居。材料 · 账户与地区要求",
    topics: ["OKX", "居住地", "资格"],
  },
  "binance-first-deposit": {
    src: "/images/articles/covers/binance-first-deposit.webp",
    alt: "币安首次入金：你的钱从哪转入。银行卡 · C2C · 链上转入",
    topics: ["币安", "首次入金", "链上转入"],
  },
  "binance-p2p-payment-appeal": {
    src: "/images/articles/covers/binance-p2p-payment-appeal.webp",
    alt: "币安 C2C 已付款：没放币怎么申诉。订单状态 · 付款凭证",
    topics: ["币安", "C2C", "申诉"],
  },
  "kraken-bank-withdrawal": {
    src: "/images/articles/covers/kraken-bank-withdrawal.webp",
    alt: "海妖提现到银行：众安与 iFAST。SWIFT 电汇 · SEPA 转账",
    topics: ["Kraken", "银行卡提现", "SWIFT 与 SEPA"],
  },
  "okx-c2c-buy-usdt": {
    src: "/images/articles/covers/okx-c2c-buy-usdt.webp",
    alt: "欧易 C2C 买 USDT：一笔订单看到账。付款 · 放币 · 资金账户",
    topics: ["OKX", "C2C", "USDT"],
  },
  "okx-to-bitget-usdt": {
    src: "/images/articles/covers/okx-to-bitget-usdt.webp",
    alt: "欧易转到 Bitget：USDT 怎样到账。充值网络 · 地址 · 状态",
    topics: ["OKX", "Bitget", "USDT 转账"],
  },
  "bitget-bybit-uta-balances": {
    src: "/images/articles/covers/bitget-bybit-uta-balances.webp",
    alt: "Bitget 与 Bybit：可用与可转余额。总额、可用与可转出",
    topics: ["Bitget", "Bybit", "统一交易账户"],
  },
  "bitget-signup-reward-status": {
    src: "/images/articles/covers/bitget-signup-reward-status.webp",
    alt: "Bitget 注册奖励：任务、领取与到账。区分完成任务与领取",
    topics: ["Bitget", "注册任务", "奖励状态"],
  },
  "bitget-vs-bybit-uta": {
    src: "/images/articles/covers/bitget-vs-bybit-uta.webp",
    alt: "统一交易账户：保证金怎么比。比较抵押与保证金",
    topics: ["Bitget", "Bybit", "保证金"],
  },
  "exchange-yield-mechanics": {
    src: "/images/articles/covers/exchange-yield-mechanics.webp",
    alt: "币安赚币怎么用：申购、计息与赎回。活期与定期的资金路径",
    topics: ["币安", "赚币", "申购赎回"],
  },
  "hk-bank-home-remittance": {
    src: "/images/articles/covers/hk-bank-home-remittance.webp",
    alt: "香港银行卡汇内地：从汇出到入账。收款信息 · 到账与费用",
    topics: ["香港银行", "跨境汇款", "入账"],
  },
  "hsbc-fee": {
    src: "/images/articles/covers/hsbc-fee.webp",
    alt: "汇丰 One 月费：三个月平均怎么算。全面理财总值 · 低结存费",
    topics: ["汇丰", "月费", "低结存"],
  },
  "w8ben-investor": {
    src: "/images/articles/covers/w8ben-investor.webp",
    alt: "美股 W-8BEN：个人账户逐栏填。身份 · 税号 · 协定",
    topics: ["美股", "W-8BEN", "税务表格"],
  },
  "hk-phone-number": {
    src: "/images/articles/covers/hk-phone-number.webp",
    alt: "香港手机卡保号：在内地怎么收短信。有效期 · 漫游 · 验证码",
    topics: ["香港手机卡", "保号", "漫游"],
  },
  "magnificent-seven-holdings": {
    src: "/images/articles/covers/magnificent-seven-holdings.webp",
    alt: "美股七巨头 ETF：MAGS 和 QQQ。近似等权与市值加权",
    topics: ["美股七巨头", "MAGS", "QQQ"],
  },
  "gemini-membership": {
    src: "/images/articles/covers/gemini-membership.webp",
    alt: "Gemini 怎么订阅：家庭共享与续费。Google AI 方案与账单",
    topics: ["Gemini", "Google AI", "家庭共享"],
  },
  "kobeissi-top-1-percent-thinking": {
    src: "/images/articles/covers/kobeissi-top-1-percent-thinking.webp",
    alt: "顶尖 1% 投资者的思考方式：汉化与总结，配一组投资家群像",
    topics: ["投资思维", "美股", "Kobeissi"],
  },
  "crypto-exchange-app-download": {
    src: "/images/articles/covers/crypto-exchange-app-download.webp",
    alt: "币安、OKX、Bitget、Bybit、Gate 官方 App 下载与防假对照",
    topics: ["官方下载", "防假 App", "交易所"],
  },
};

// Preserve the BIT tutorials' original instructional-image fallbacks.
// Dedicated list covers above take precedence; article bodies keep these screenshots.
export const preservedArticleCovers: Record<string, string> = {
  "bit-account-guide": "/content/articles/broker/BIT/01-app-account.webp",
  "bit-comparison": "/content/articles/broker/BIT/06-hkd-fees.webp",
};

export function getArticleListCover(id: string): string | undefined {
  if (Object.hasOwn(articleCoverOmissions, id)) return undefined;
  if (Object.hasOwn(articleCovers, id)) return articleCovers[id].src;
  return Object.hasOwn(preservedArticleCovers, id) ? preservedArticleCovers[id] : undefined;
}
