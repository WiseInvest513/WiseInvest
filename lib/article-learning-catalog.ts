import { articleDomains, getArticleTaxonomy, getCategoryHref, getLegacyDomainArticleIds } from "./article-taxonomy";

/** Editorial taxonomy and reader questions. IDs stay stable when display names change.
 * Four facets describe a reading path, not a single-parent tree: a concept may span topics.
 * No article body, permission, fee or eligibility rule is generated from these labels.
 */
export type ArticleTagLevel = "domain" | "topic" | "task" | "concept";
export type ArticleTag = { id: string; name: string; level: ArticleTagLevel; color: "red" | "yellow" | "blue" | "green" };
export const articleTagLevels = {
  domain: { label: "领域", color: "red" }, topic: { label: "主题", color: "yellow" },
  task: { label: "任务", color: "blue" }, concept: { label: "知识点", color: "green" },
} as const;
const names: Record<ArticleTagLevel, Record<string, string>> = {
  domain: { investing: "投资基础", research: "投研", crypto: "加密资产", banking: "银行与资金", brokers: "券商与证券账户", tools: "海外工具与订阅", payments: "支付与账户", ai: "AI 工具", overseas: "出海工具", wise: "Wise 服务" },
  topic: {
    chatgpt: "ChatGPT", claude: "Claude", gemini: "Gemini", easyclaw: "EasyClaw", gamsgo: "GamsGo", translate: "沉浸式翻译",
    banks: "境外银行", hkbank: "香港银行", antmacau: "澳门蚂蚁银行", hsbc: "汇丰香港", welab: "汇立银行", ifast: "iFAST", ccb: "建行亚洲", witness: "见证开户", pingan: "平安数字银行", sgb: "SGB", elebank: "大象银行", wise: "Wise", anthk: "香港蚂蚁银行", za: "众安银行", bochk: "中银香港",
    usstocks: "美股", brokers: "证券账户", anthropic: "Anthropic", bbae: "BBAE", bit: "BIT", firstrade: "第一证券", fosun: "复星证券", ibkr: "盈透 IBKR", schwab: "嘉信理财", spacex: "SpaceX", tengda: "腾达证券", usmart: "盈立新加坡", chief: "致富证券",
    eastwest: "华美银行", crs: "CRS 与境外所得",
    adobe: "Adobe", alphabet: "Google", amazon: "Amazon", apple: "Apple", broadcom: "Broadcom", costco: "Costco", meta: "Meta", micron: "Micron", microsoft: "Microsoft", nvidia: "NVIDIA", tesla: "Tesla",
    binance: "币安", bitget: "Bitget", bybit: "Bybit", bitcoin: "比特币", stablecoin: "稳定币", wallet: "自管钱包", blockchain: "区块链", exchanges: "交易所", kraken: "Kraken", okx: "OKX", predict: "预测市场",
    astocks: "A 股", galaxy: "银河证券", earnings: "美股财报", etf: "ETF", nasdaq: "纳斯达克", sp500: "标普 500", funds: "基金", aiindustry: "AI 产业链", memory: "存储芯片", hynix: "SK 海力士", space: "商业航天", macro: "宏观市场", buffett: "巴菲特", naval: "纳瓦尔",
    biyapay: "BiyaPay", stablestock: "StableStock", stockcoin: "StockCoin", tokenstock: "代币化股票", appleid: "Apple 账号", googleid: "Google 账号", accounts: "海外账号", mobile: "境外手机号", beesim: "BeeSIM", giffgaff: "giffgaff", xesim: "XeSIM",
    safepal: "SafePal", benpay: "BenPay", bitgetwallet: "Bitget Wallet", gate: "Gate", mp: "MPCard", starryblu: "StarryBlu", ucard: "虚拟 U 卡", uuwallet: "UU Wallet", wiseinvest: "Wise Invest", rewards: "开户福利",
  },
  task: { learn: "理解原理", compare: "比较选择", register: "账号注册", openbank: "银行开户", openbroker: "券商开户", opencard: "支付开卡", fund: "账户入金", trade: "买入卖出", transfer: "资金转账", fees: "核算费用", security: "账户安全", company: "公司研究", industry: "产业研究", earnings: "读懂财报", plan: "制定计划", review: "跟踪复盘", subscribe: "订阅支付", use: "工具使用", verify: "结果核对", benefits: "领取福利" },
  concept: { kyc: "身份与地址核验", details: "收款资料", samename: "同名入金", costs: "综合成本", multicurrency: "多币种余额", accounts: "账户分工", cardpay: "U 卡付款", billing: "账单资料", recovery: "账号恢复", sim: "漫游与保号", esim: "eSIM 兼容", subscriptions: "订阅管理", translation: "双语阅读", automation: "自动化研究", rights: "资产权利", commissions: "交易佣金", tax: "税务资料", arr: "订阅与 ARR", ads: "广告量价", cash: "自由现金流", eps: "每股收益", margin: "毛利与利润", members: "会员续费", capex: "资本开支", hbm: "HBM 产能", moat: "竞争优势", referrals: "邀请关系", c2c: "C2C 订单", spot: "现货订单", balance: "可用余额", pnl: "成本与盈亏", depth: "市值与深度", custody: "托管与密钥", chain: "网络与地址", approvals: "授权与签名", freeze: "账户限制", redemption: "赎回与脱锚", liquidation: "保证金与强平", ipo: "申购与配售", settlement: "交易结算", guidance: "业绩预期与指引", weights: "持仓与权重", nav: "净值与溢价", returns: "收益核对", dca: "定投与复利", drawdown: "回撤与恢复", channels: "购买渠道", revenue: "收入确认", chipcost: "芯片成本", cycle: "产业周期", valuation: "估值与利率", leverage: "生产力杠杆", policy: "政策与利率", entitlement: "会员权益", navigation: "学习路线", eligibility: "申请条件", payout: "出金与到账", rewards: "奖励条件" },
};
Object.assign(names.domain, Object.fromEntries(articleDomains.map(domain => [domain.id, domain.title])));

export const articleTags: ArticleTag[] = (Object.keys(names) as ArticleTagLevel[]).flatMap(level =>
  Object.entries(names[level]).map(([key, name]) => ({ id: `${level}-${key}`, name, level, color: articleTagLevels[level].color })));
const tagsById = new Map(articleTags.map(tag => [tag.id, tag]));
export function getArticleTag(id: string) { return tagsById.get(id); }
export function getArticleTagHref(id: string) {
  const domain = articleDomains.find(domain => id === `domain-${domain.id}`);
  return domain ? getCategoryHref(domain.id) : `/articles/tags/${encodeURIComponent(id)}`;
}

export type ArticleLearningProfile = { tagIds: string[]; question: string; solution: string };
// id | domain/topic/task/concept | the reader's question | how this article helps.
const rows = [
  "chatgpt-how-to-subscribe|ai/chatgpt/subscribe/billing|准备好卡片，还不确定怎么订阅？|跟着教程核对官网付款入口与账单资料，走完结账步骤。",
  "chatgpt-which-card|ai/chatgpt/compare/cardpay|还没选好订阅用的卡？|先按申请资格和支付用途筛选，再找对应的开卡教程。",
  "claude-how-to-subscribe|ai/claude/subscribe/billing|想订阅 Claude，不知道从哪里付款？|分清套餐和付款条件，再按官网步骤填写卡片与账单资料。",
  "mac-mini-ai-agent-video|ai/chatgpt/use/automation|怎么用 AI Agent 做财经视频？|按 Codex、配音、数字人、选题和上传的顺序，看一台 Mac mini 怎么把流程串起来。",
  "easyclaw-ai-research-system|ai/easyclaw/use/automation|研究资料太多，怎样持续跟踪？|了解选股、公司分析和自动监控如何配合，明确人工核验的环节。",
  "gamsgo-guide|ai/gamsgo/subscribe/subscriptions|第三方订阅便宜，买到的是什么？|先比较独立与共享方案，再检查交付内容和续费安排。",
  "immersive-translate-guide|ai/translate/use/translation|外文网页和视频看起来吃力？|从双语阅读入手，了解字幕与输入框翻译的使用方法。",
  "aomenmayi-register|banking/antmacau/openbank/kyc|想开澳门蚂蚁，材料和步骤怎么准备？|先分清澳门与香港实体，再对照身份验证和申请步骤。",
  "bank-account-preparation|banking/banks/openbank/accounts|准备开户，却没分清账户和材料？|先确定账户用途与签约主体，再整理身份、地址和资金用途资料。",
  "bank-broker-funding-details|banking/brokers/fund/samename|第一次入金，收款人和附言怎么填？|对照本人券商指引，逐项匹配账户、币种、收款主体与附言。",
  "bank-fx-transfer-cost|banking/banks/fees/costs|零手续费，真的更便宜吗？|把汇率价差、汇出费和途中扣费放进同一笔预算比较。",
  "east-west-bank-overview|banking/eastwest/learn/accounts|华美银行是什么银行，Velo 和华美中国有什么区别？|核对三种入口、账户签约主体和美国 FDIC 存款保障。",
  "east-west-bank-guide|banking/eastwest/openbank/kyc|在国内申请华美银行，需要准备哪些材料？|提前备齐证件、地址和资产资料，核对费用并通过福利页联系开户。",
  "east-west-bank-value-checking|banking/eastwest/openbank/costs|华美银行怎么远程开户，首存多少？|分别核对办理服务费和快递费，安排视频见证和寄件，再核对首笔入账与免月费条件。",
  "us-accounts-crs|brokers/crs/learn/tax|CRS 是什么，哪些账户信息可能被交换？|分清金融机构报送、跨境交换、美国税表及个人所得申报。",
  "us-stock-bank-routes|brokers/crs/compare/accounts|美国券商有 CRS 吗，怎么核对 BBAE、嘉信和盈透？|用华美银行和三家券商的协议核对开户实体、出入金和税务记录。",
  "foreign-stock-income-records|brokers/crs/verify/tax|美股股息已经预扣过税，怎么申报和抵免？|从结单与 1042-S 核对税前股息、美国预扣和到账额，再整理抵免凭证。",
  "hk-bank-comparison|banking/hkbank/compare/eligibility|还没决定办哪家港卡？|按办理方式、账户费用和资金用途比较，再进入具体开户教程。",
  "huifeng-register|banking/hsbc/openbank/costs|考虑汇丰，想先看清月费与申请？|先理解账户维护成本，再按身份核验和资料填写流程准备。",
  "huili|banking/welab/openbank/details|汇立开户后，转账功能怎么使用？|对照开户与 FPS 操作，分别核对账户状态和收付款信息。",
  "ifast-guide|banking/ifast/openbank/details|想用 iFAST 收付款，先准备什么？|按身份、地址核验和首次汇款顺序检查材料与收款字段。",
  "jianhang|banking/ccb/openbank/accounts|建行亚洲 e 账户申请后就能转账吗？|区分申请、启用和可转账状态，再检查跨境转账条件。",
  "jianzheng|banking/witness/openbank/eligibility|不方便出境，见证开户怎么选？|比较办理渠道、材料、资金门槛和维护要求，再了解预约核验。",
  "pingan|banking/pingan/openbank/accounts|银行账户和投资账户需要一起申请吗？|分清平安数字银行的账户类型，再按实际用途选择申请。",
  "SGB-register|banking/sgb/openbank/eligibility|SGB 是否适合自己的资金用途？|先了解签约主体和服务范围，再核对申请与转账条件。",
  "tianxing-register|banking/elebank/openbank/kyc|准备访港开大象银行，怕漏材料？|按申请、补件与账户检查的顺序，整理真实资料。",
  "wise-register|payments/wise/register/multicurrency|Wise 余额、收款资料和卡片是一回事吗？|先区分账户功能，再检查注册验证后哪些收付款服务可用。",
  "xianggangmayi-register|banking/anthk/openbank/kyc|香港蚂蚁开户怎样准备和提交？|对照访港申请步骤，检查证件、验证与提交后的账户状态。",
  "zhongan-intro|banking/za/use/accounts|众安的账户、卡片和投资功能怎么分？|从收付款、ZA Card 和投资服务三部分认识使用边界。",
  "zhongan-register|banking/za/openbank/kyc|众安开户卡住或被拒，接下来查什么？|先核对申请资料和通知，再按账户用途比较替代路径。",
  "zhongying-register|banking/bochk/openbank/kyc|准备开中银香港，不清楚核验流程？|按证件、入境记录和手机银行启用顺序检查申请资料。",
  "anthropic-how-to-buy|investing/anthropic/trade/rights|不同渠道的 Anthropic 产品买到什么？|对照证券股份与数字资产路径，先分清权利和交易入口。",
  "BBAE|investing/bbae/openbroker/samename|想开 BBAE，开户和入金如何衔接？|先理解平台与托管分工，再核对申请材料和同名资金来源。",
  "bbae-schwab-ibkr-comparison|investing/brokers/compare/costs|BBAE、嘉信和盈透该怎么选？|把账户主体、产品、交易与换汇出金成本放在一起比较。",
  "bit-account-guide|investing/bit/openbroker/rights|已有稳定币，怎样衔接证券账户？|先认识 BIT 的账户结构，再核对开户、入金与证券划转。",
  "bit-comparison|investing/bit/compare/rights|BIT 和其他美股渠道有什么区别？|按持有权益、资金路径和费用比较券商与链上产品。",
  "diyi|investing/firstrade/openbroker/kyc|想开第一证券，申请资料怎么准备？|核对证件、地址证明和税务文件，再按申请流程提交。",
  "futu-broker|investing/fosun/openbroker/eligibility|复星证券开户前，要确认哪些条件？|先看账户费用与权限，再准备真实材料并检查申请结果。",
  "hk-sg-broker-comparison|investing/brokers/compare/commissions|港资和新加坡券商，费用怎么比较？|用相同订单核对佣金、资金通道和服务范围。",
  "IBKR|investing/ibkr/openbroker/samename|盈透开户以后，第一笔入金怎么核对？|区分存款通知与银行汇出，检查币种、附言和到账记录。",
  "ifas-fuxing|banking/fosun/fund/samename|已有复星账户，众安或 iFAST 怎么转入？|分别对照 eDDA 授权和银行汇款，核对收款信息与资金到账。",
  "jiaxin|investing/schwab/openbroker/tax|嘉信开户，地址和税务资料怎么准备？|逐项了解护照、地址证明与税务表格的填写和审核。",
  "spacex-how-to-buy|investing/spacex/trade/rights|想了解 SpaceX 的购买路径？|先辨认账户交易权限和产品权利，再对应具体渠道。",
  "tengda-broker|investing/tengda/openbroker/samename|腾达开户和入金有哪些检查点？|对照申请、资金转入和奖励条件，分清各步骤的完成标准。",
  "us-stock-platform-comparison|investing/usstocks/compare/channels|想投资美股，却没选定购买渠道？|从基金、证券账户和数字资产的权利与资金要求开始比较。",
  "usmart-sg|investing/usmart/openbroker/kyc|盈立香港与新加坡，应该看哪套流程？|先认清申请实体和 App，再核对证件与资料提交步骤。",
  "zhifu|investing/chief/openbroker/rewards|致富开户奖励和免佣怎样核对？|把开户、入金、留存与交易要求分开，再检查申请步骤。",
  "adobe-business-earnings|research/adobe/company/arr|AI 功能有人用，就会增加 Adobe 收入吗？|沿套餐、席位与额外用量，核对 AI 指标和数字媒体 ARR。",
  "alphabet-business-earnings|research/alphabet/company/ads|搜索收入增长，能证明 AI 搜索赚钱吗？|拆开点击量、单价与分成，再分别核对搜索和云业务利润。",
  "amazon-business-earnings|research/amazon/company/cash|AWS 利润很高，集团现金为什么减少？|从经营分部走到资本开支，区分利润份额与现金留存。",
  "apple-business-earnings|research/apple/company/eps|苹果每股收益增长，来自哪几部分？|把利润、税项和稀释股数分开，复核每股收益的变化。",
  "broadcom-business-earnings|research/broadcom/company/moat|云厂商自研芯片，为什么仍需要博通？|连起定制计算、网络与软件业务，再核对收入和现金流。",
  "costco-business-earnings|research/costco/company/members|会员费涨了，Costco 顾客为什么续费？|从商品周转与低价看会员价值，再核对客流和续费率。",
  "meta-business-earnings|research/meta/company/ads|Meta 广告增长，新增利润去了哪里？|拆开广告量价，再检查各业务、折旧与资本支出的影响。",
  "micron-business-earnings|research/micron/company/hbm|HBM 需求怎样影响美光的利润？|连接产品、产能取舍与部门毛利，再检验资本开支后的现金。",
  "microsoft-ai-earnings|research/microsoft/company/capex|微软的 AI 投入怎样回收到收入里？|从云与软件账单出发，核对收费、折旧和现金投入。",
  "nvidia-business-earnings|research/nvidia/company/margin|英伟达的增长，怎样用财报验证？|串起计算、网络和系统价值，再对照毛利与现金回款。",
  "tesla-business-earnings|research/tesla/company/margin|储能业务能补上汽车利润的下降吗？|按业务拆开毛利变化，再核对制造抵免与工厂成本。",
  "anthropic-ipo|research/anthropic/company/ipo|想判断 Anthropic 发行估值，而不只看热度？|对照发行资料、收入和同类 IPO，再区分参与产品与股票权利。",
  "biance-guide|crypto/binance/register/c2c|想用币安买币，账户与订单怎么衔接？|按注册、认证、C2C 入金和现货成交顺序核对实际记录。",
  "binance-fee|crypto/binance/fees/commissions|币安这笔交易扣了多少手续费，返佣到账了吗？|先从成交明细核对挂单或吃单费率，再到返现记录查看实际到账。",
  "kyc-failed|crypto/exchanges/security/kyc|实名认证被拒了，到底卡在哪一步？|按证件、人脸和地址三关分开排查，再决定重试还是转人工工单。",
  "binance-referral|crypto/binance/verify/referrals|币安漏填邀请码，还能补吗？|先查现有邀请关系，再逐项核对不同补填情形。",
  "binance-referral-code|crypto/binance/register/referrals|通过链接进入币安注册页，怎么看邀请码有没有带入？|回注册页核对邀请人字段，再分清手续费返佣和已注册账户的补绑条件。",
  "binance-review|crypto/binance/learn/accounts|打开币安 App，怎样分清交易平台、钱包和活动入口？|先按用途选入口，再按本人居住地、证件和所需功能核对服务范围。",
  "bitget-exchange|crypto/bitget/register/chain|准备注册 Bitget，怎样确认资产转入？|从身份认证走到链上充值，再检查账户与交易记录。",
  "gate-exchange-guide|crypto/gate/register/chain|Gate 注册后，怎样确认充值和现货成交？|先核对服务资格与邀请关系，再按充值记录、成交明细和提币状态确认结果。",
  "bitget-referral|crypto/bitget/verify/referrals|Bitget 漏填邀请码或想换绑怎么办？|区分新账户和老账户，先核对适用方案与资金处理步骤。",
  "bitget-referral-code|crypto/bitget/register/referrals|Bitget 邀请码填对后，返佣和 VIP 群要分别查什么？|核对注册时的大小写与邀请关系，再分别确认手续费返佣和 VIP 群条件。",
  "bitget-review|crypto/bitget/verify/eligibility|能打开 Bitget Wallet，就能使用 Bitget 交易所吗？|分清两个产品的账户与邀请关系，再核对所需交易服务对本人地区的适用条件。",
  "bybit-guide|crypto/bybit/register/eligibility|考虑 Bybit，应该先核对哪些资格？|先查服务范围，再分别了解注册、转入、交易和活动条件。",
  "bybit-referral-code|crypto/bybit/register/referrals|Bybit 填完邀请码，怎么区分交易返佣和新手任务？|先核对注册时的邀请关系，再分别查返佣账单和新手任务奖励的使用条件。",
  "bybit-review|crypto/bybit/learn/eligibility|想了解 Bybit，在哪里核对地区资格和平台活动？|先读平台受限地区说明，再分开核对手续费返佣、新手任务和券的使用条件。",
  "gate-referral-code|crypto/gate/verify/referrals|填了 Gate 邀请码，去哪查交易所返佣有没有生效？|分别对照账户的邀请关系、成交费用和返佣记录，并区分 Gate Card 推荐码。",
  "gate-review|crypto/gate/learn/accounts|Gate 交易所、钱包和 Gate Card 分别用哪个入口？|根据交易、链上转账或消费用途选产品，再核对各自的账户和邀请规则。",
  "kobeissi-top-1-percent-thinking|us-stocks/macro/learn/pnl|为什么判断对了行情，投资却可能亏钱？|先看价格已经反映了哪些预期，再用不同情景的概率和盈亏比检查仓位风险。",
  "crypto-exchange-app-download|crypto/exchanges/security/accounts|商店里搜不到币安、OKX、Bitget、Bybit 或 Gate，官方 App 从哪下？|从各家官方下载页进入，核对开发者，避开假 App，装完再回各家注册教程。",
  "crypto-account-security|crypto/exchanges/security/recovery|入金之前，账户安全准备好了吗？|分别配置登录、提币保护和备用恢复方式，用换机场景检查。",
  "crypto-buying-platforms|crypto/exchanges/compare/costs|第一次买币，怎样选择入口？|按本人资格、资金来源与保管方式筛选，再比较整笔成本。",
  "crypto-c2c-freeze|crypto/stablecoin/verify/freeze|C2C 后银行卡受限，应该找谁核对？|先区分限制类型，再整理订单、付款和官方通知记录。",
  "crypto-c2c-funding|crypto/stablecoin/fund/c2c|付款成功了，USDT 为什么还没到？|按挑选订单、付款、放币和账户划转检查资金所在环节。",
  "crypto-cost-and-profit|crypto/bitcoin/fees/pnl|买卖了几次，到底赚了多少？|用成交数量、均价与费用计算成本，分开已实现和未实现盈亏。",
  "crypto-explorer-reading|crypto/blockchain/verify/chain|链上显示成功，平台为什么没到账？|从交易哈希核对网络、接收方和代币转移，再检查平台记账。",
  "crypto-first-spot-trade|crypto/bitcoin/trade/spot|会充值以后，第一笔现货订单怎么下？|用假设账户走完限价委托、部分成交、撤单和卖出。",
  "crypto-first-steps|crypto/bitcoin/learn/accounts|币、交易所和钱包，还分不清吗？|从 BTC、ETH 与稳定币出发，理解资产、账户和保管关系。",
  "crypto-market-basics|crypto/bitcoin/learn/depth|单枚价格低，就意味着更便宜吗？|一起看流通量、市值与成交深度，分清报价和实际成交。",
  "crypto-practice-check|crypto/wallet/verify/approvals|学过买卖和转账，能独立核对结果吗？|通过持仓计算、到账记录和权限情景题检查理解。",
  "crypto-selling-and-cashout|crypto/stablecoin/transfer/payout|卖出加密资产后，钱怎么回到银行？|区分稳定币、平台法币余额和银行收款，再检查费用与记录。",
  "crypto-spot-futures|crypto/bitcoin/learn/liquidation|现货和合约，风险为什么不一样？|拆开资产数量、杠杆、保证金与强平，辨认订单所属产品。",
  "crypto-stablecoin-basics|crypto/stablecoin/learn/redemption|USDT、USDC 和银行美元一样吗？|分清价格锚定、发行方赎回与链上版本，理解各自风险。",
  "crypto-transfer-basics|crypto/blockchain/transfer/chain|第一次转币，网络和地址怎么检查？|从平台划转到链上提币，逐项核对币种、网络、Memo 与到账。",
  "crypto-wallet-first-use|crypto/wallet/security/custody|第一次用自管钱包，怎样备份和恢复？|区分密码、地址与恢复凭证，再学习收发币和结果核对。",
  "crypto-wallet-permissions|crypto/wallet/security/approvals|连接钱包或签名，会交出什么权限？|用弹窗情景区分连接、授权、消息签名和发送交易。",
  "how-to-buy-bitcoin|crypto/bitcoin/trade/spot|理解比特币以后，具体怎样买入？|对照币安与 Bitget 图解，走通收币、划转、现货买入与成交核对。",
  "kraken-fee|crypto/kraken/fees/costs|Kraken 扣费后还收到返佣，怎么核算这笔净成本？|先分清现货、保证金和合约的费率口径，再用实际成交费用和返佣记录复算。",
  "kraken-ink-points|crypto/kraken/benefits/rewards|海妖 Ink Points 每天怎么领？|对照 Kraken Pro 签到图，再看 xStocks 持有、借贷和流动性三种积分路径。",
  "kraken-guide|crypto/kraken/register/kyc|海妖 Kraken Pro 怎么注册和实名认证？|从邮箱激活、邀请码和证件审核开始，再对照操作图查充值、银行入金和提现。",
  "kraken-referral-code|crypto/kraken/verify/referrals|Kraken 有几档邀请权益，自己该核对哪一档？|按普通邀请、UID 核验和推广身份分清三档，再检查当前账户的适用条件。",
  "kraken-review|crypto/kraken/learn/accounts|海妖 Kraken 交易所可靠吗，有哪些优缺点？|从账户安全、交易成本和银行通道判断是否适合自己，再看 Kraken 与 Kraken Pro 的区别。",
  "okx-guide|crypto/okx/register/c2c|在 OKX 买币，怎样确认付款和成交？|按认证、C2C 订单与现货买入顺序核对账户记录。",
  "okx-referral-code|crypto/okx/register/referrals|OKX 注册页在哪填邀请码，怎么确认已经带入？|找出邮箱框下方的邀请码入口，核对自动带入状态，并区分普通邀请与欧洲站联盟。",
  "okx-review|crypto/okx/learn/accounts|欧易 App 里，怎样区分交易所账户和 Web3 钱包？|按用途区分两个产品，核对地址类型与账户所属实体，再查适用的邀请规则。",
  "collective-ipo-guide|investing/astocks/learn/ipo|集合打新和自己申购，有什么不同？|从配号、缴款到收益结算，了解参加条件与分配机制。",
  "domestic-hk-us-guide|investing/usstocks/plan/channels|国内资金怎样衔接港美股学习？|先区分人民币基金与境外证券账户，再检查账户和资金条件。",
  "galaxy-etf-guide|investing/galaxy/trade/commissions|小额买 ETF，佣金会影响多少成本？|对照渠道条件与订单算例，再检查银证转账、委托和交割单。",
  "us-guide|investing/usstocks/plan/accounts|账户、入金、交易和出金怎么串起来？|按资金路线找到对应图解，补齐首笔订单与卖出回款的环节。",
  "us-stock-account-basics|investing/usstocks/learn/balance|账户有资产，为什么还不能买股票？|分清现金、已结算资金与购买力，再检查订单会不会借款。",
  "us-stock-first-order|investing/usstocks/trade/spot|第一次下单，怎样确认真的成交？|用限价买单拆解报价、数量、有效期、部分成交与撤单。",
  "us-stock-money-status|investing/usstocks/verify/settlement|钱汇出了，为什么还不能交易或取走？|沿汇出、入账、结算和提现逐项查记录，定位资金状态。",
  "us-stock-start|investing/usstocks/plan/accounts|想开始投资美股，却不知道先办什么？|从已有账户和资金出发，分清银行、支付与证券账户的分工。",
  "earnings-expectations-guide|research/earnings/earnings/guidance|财报超预期，为什么股价仍可能下跌？|把实际业绩、一致预期和前后两期指引放在同一口径比较。",
  "nasdaq-fund-company-earnings|research/nasdaq/earnings/weights|买的是基金，为什么还要看公司财报？|从持仓权重走到公司业绩，计算收入变化如何传到组合回报。",
  "quarterly-company-checklist|research/earnings/review/guidance|看完一季财报，下一季该跟踪什么？|保留事实与原判断，再用实际结果逐项验证和修正。",
  "us-earnings-reading|research/earnings/earnings/cash|拿到财报，先看收入还是利润？|通过真实季度和简化生意，连起收入、各层利润与现金流。",
  "etf-historical-drawdowns|investing/nasdaq/plan/drawdown|长期回报之外，下跌可能有多难熬？|同时看历史跌幅与恢复时间，再换算成自己的资金压力。",
  "etf-how-it-works|investing/etf/learn/redemption|ETF 的份额和交易价格是怎么来的？|认识基金份额、二级市场与申购赎回，理解价格形成机制。",
  "etf-major-products|investing/etf/compare/weights|ETF 代码很多，怎样分清投资对象？|用代表产品比较跟踪基准、资产种类、费用与历史表现。",
  "etf-nasdaq-vs-sp500|investing/nasdaq/compare/weights|纳指和标普一起买，真的更分散吗？|对照选股规则、行业权重和持仓重叠，再检查组合比例。",
  "etf-premium-nav|investing/etf/verify/nav|买得到的基金，就值得按现价买入吗？|核对限购、净值日期与折溢价，分清交易价格和基金净值。",
  "etf-understand-returns|investing/etf/verify/returns|指数涨了，账户回报为什么没跟上？|统一时间、分红、币种和现金流口径，再核对实际收益。",
  "idifferentIndex|investing/funds/compare/nav|场内和场外基金，应该选哪种？|比较市价交易与净值申赎，以及费用、溢价和到账时间。",
  "index-guide|investing/nasdaq/compare/channels|选定指数后，具体产品怎样筛选？|把购买渠道、费用、溢价与跟踪表现放进同一张比较表。",
  "index-practice|investing/funds/trade/dca|想在支付宝买基金，具体从哪里开始？|按搜索、份额选择、下单和定投设置逐步核对。",
  "index-qa-1|investing/nasdaq/plan/dca|定投还是分批买入，怎样定规则？|区分工资投入与存量资金，再结合回撤、渠道和份额做准备。",
  "index-qa-2|investing/nasdaq/review/drawdown|开始持有后，投入和退出怎么安排？|用用钱、回撤和境外成本等情景检查自己的持有计划。",
  "indexStock|investing/funds/learn/rights|股票、债券、基金和指数是什么关系？|从持股、借款、资金集合和市场指标四种角色理解投资对象。",
  "nasdaq-investment-guide|investing/nasdaq/compare/channels|投资纳斯达克，应该走哪条渠道？|对照资产权利、资金路径与账户要求，找到可持续执行的入口。",
  "nasdaq-sp500-bluebook-guide|investing/nasdaq/learn/navigation|想系统学习纳指与标普，从哪里读起？|沿产品、收益、回撤和国内渠道五条主线安排学习。",
  "passive-millionaire|investing/funds/plan/dca|长期投入能积累多少，需要哪些条件？|用不同回报情景核算本金、时间与复利，再加入通胀和回撤。",
  "qqq-buying-walkthrough|investing/nasdaq/trade/channels|选好纳指渠道，怎样把购买步骤走通？|按开户、入金、下单与费用检查，对照不同入口的操作图。",
  "ai-capex-chain-map|research/aiindustry/industry/capex|AI 产业链太长，谁在付钱、谁在收钱？|跟随资本开支串起计算、存储、网络与电力，检查各环节约束。",
  "cloud-capex-supplier-revenue|research/aiindustry/industry/revenue|云厂商预算增长，会立即变成芯片收入吗？|跟一笔订单从预付到验收，拆开预算、交付和收入确认的时间差。",
  "gpu-asic-industry|research/aiindustry/industry/chipcost|自研芯片何时比购买 GPU 更划算？|把开发费、有效请求量和任务寿命放进同一笔成本计算。",
  "memory-hbm-dram-nand|research/memory/industry/hbm|多做 HBM，会怎样影响普通 DRAM 产能？|从晶圆用途和产能取舍入手，再核对能够验证变化的销售数据。",
  "sk-hynix-history|research/hynix/company/cycle|海力士怎样走过周期，成为 HBM 供应商？|沿公司发展、资本投入和技术转折理解业务位置与风险。",
  "space-industry-top10-2026|research/space/industry/moat|商业航天公司很多，应该怎样分类比较？|按产业位置认识公开市场公司，再核对业务与发展阶段。",
  "ai-bubble-45-days|research/aiindustry/review/valuation|市场回调以后，怎样分辨定价和基本面？|对照回调复盘与经营线索，分开已经反映和仍待验证的判断。",
  "buffett-florida-1998-speech|investing/buffett/learn/moat|巴菲特怎样看好生意、错误与分散投资？|按演讲问答阅读他的判断过程，再回到自己的研究问题。",
  "naval-leverage|investing/naval/learn/leverage|时间有限，劳动成果怎样被放大？|分清劳动力、产品媒体与资本三类杠杆，理解组合方式。",
  "sp500-midterm-strategy|investing/sp500/plan/drawdown|历史窗口表现好，怎样检查执行风险？|区分统计价格与真实成交，再核对途中回撤、仓位和退出安排。",
  "december-2026-account-rewards|wise/rewards/benefits/rewards|开户奖励看起来很多，条件到底怎么比？|把资金、留存、交易与奖励形式分开核对，按当期窗口阅读。",
  "kraken-december-2026|offers/kraken/benefits/rewards|海妖 2026 年 12 月抽奖和亚太交易赛有哪些规则？|两场活动均已结束，参加过的读者可回查报名时间、成交门槛与奖项。",
  "biyapay|payments/biyapay/use/accounts|BiyaPay 的卡片、股票和转账是一套账户吗？|分别检查服务关系与费用，再对照注册、充值和资金转出。",
  "stablestock|investing/stablestock/fund/ipo|稳定币转入后，港股申购还要查什么？|按认证、入金、申购与退出顺序，核对产品协议和订单状态。",
  "StockCoin|investing/stockcoin/learn/ipo|股票申购与 IPO 收益产品是一回事吗？|先区分产品协议，再了解认证、链上转入与赎回条件。",
  "tokenized-us-stocks|investing/tokenstock/learn/rights|代币化股票和券商股份，有什么不同？|按股东权利、分红、流动性和资金路径比较持有方式。",
  "AppleID|overseas/appleid/register/billing|注册 Apple 账号与更改地区怎么分？|先核对订阅、余额和付款资料，再选择对应操作步骤。",
  "google-id|overseas/googleid/register/recovery|Google 注册成功后，还要设置什么？|检查手机号验证、恢复方式和安全设置，再确认服务资格。",
  "overseas-start|overseas/accounts/plan/accounts|出海账号、App 和手机号，先准备哪个？|分清各工具的用途，再按需要进入注册、保号或上网教程。",
  "predict|crypto/predict/learn/settlement|预测市场的价格和结算结果怎样理解？|先认识合约规则，再按注册充值与图表学习步骤核对。",
  "beesim-guide|overseas/beesim/use/esim|旅行 eSIM 买好后，怎样装进设备？|先检查设备、工具卡与目的地套餐，再完成购买和启用。",
  "giffgaff-guide|overseas/giffgaff/register/sim|英国手机号怎样激活和长期维护？|对照注册充值与网络检查，理解漫游、保号和账号恢复。",
  "overseas-mobile-basics|overseas/mobile/compare/esim|需要一个号码，还是只需要旅行流量？|分清手机号、SIM 载体和套餐，核对设备兼容与实际用途。",
  "xesim-guide|overseas/xesim/use/esim|手机使用 eSIM 前，工具卡怎样配置？|按 XeSIM 绑定和下载流程，检查兼容性与迁移限制。",
  "safepal-bank-remittance|banking/safepal/transfer/payout|链上资金回到国内银行，经过哪些环节？|对照历史汇款记录，区分钱包充值、银行转账和结汇。",
  "safepal-za-ibkr-funding|banking/ibkr/fund/samename|SafePal 或众安入金盈透，字段怎样对应？|按欧元和美元两条实操路径，核对汇出账号、收款资料与附言。",
  "Benpay-vcard|payments/benpay/opencard/cardpay|BenPay 开卡和订阅前，要检查什么？|按账户、充值与开卡顺序核对资格、网络、费用和商户支持。",
  "bitget-vcard|payments/bitgetwallet/opencard/kyc|Bitget Wallet Card 的认证资料怎么准备？|区分钱包与卡片服务，再核对身份、地址证明和审核结果。",
  "bybit-vcard|payments/bybit/opencard/eligibility|Bybit Card 是否支持自己的居住地？|先核对地区与身份条件，再了解符合资格后的申请和充值。",
  "Gate-vcard|payments/gate/opencard/cardpay|想用 Gate 卡付款，怎样开卡和绑支付？|分清交易所与卡片资格，再核对充值费用、账单和支付绑定。",
  "MP-vcard|payments/mp/opencard/cardpay|MPCard 开卡到绑支付，怎么走通？|按注册、验证与充值顺序检查，再核对 Apple Pay 等使用条件。",
  "safepal-vcard|payments/safepal/opencard/accounts|SafePal 钱包、Fiat24 和卡片怎么衔接？|先分清服务分工，再核对认证、充值与支付激活步骤。",
  "starryblu-is-ucard|payments/starryblu/learn/accounts|StarryBlu 和稳定币 U 卡是同一类产品吗？|比较多币种支付账户与 U 卡路径，先分清品类再选择教程。",
  "starryblu-passport-kyc|payments/starryblu/verify/kyc|StarryBlu 的护照和地址证明怎么准备？|按材料清单区分身份与地址核验，检查提交和补件要求。",
  "StarryBlu-vcard|payments/starryblu/opencard/multicurrency|StarryBlu 注册后，充值转出和开卡怎么做？|分别核对支付账户、收款信息、汇率费用和卡片使用步骤。",
  "starryblu-vs-wise|payments/starryblu/compare/multicurrency|StarryBlu 与 Wise，哪个更贴合用途？|按收付款、卡片、材料与券商入金需求比较，再进入对应教程。",
  "ucard-comparison|payments/ucard/fees/costs|想算清卡片的实际使用成本？|把开卡费、充值费和消费费放在一起比较，再核对返现条件。",
  "ucard-subscribe-chatgpt|ai/chatgpt/subscribe/cardpay|有了 U 卡，怎样衔接 ChatGPT 订阅？|按开卡、卡片充值和官网绑卡三步，找到每一步的配套教程。",
  "UUWallet-vcard|payments/uuwallet/opencard/cardpay|UU Wallet 开卡后，费用和返现怎么查？|先了解认证与申请，再检查支付绑定、消费账单和返现条件。",
  "VIP|wise/wiseinvest/use/entitlement|Wise VIP 包含什么，怎样申请和使用？|先了解内容与工具体系，再核对加入流程和会员权益。",
  "VIP001|research/macro/review/valuation|市场观点很多，怎样连起利率与资产估值？|按这期手记的分析时点，梳理美债、油价和风险资产的观察逻辑。",
  "VIP002|research/macro/learn/policy|政策预期、决策落地和经济影响怎么分？|沿利率传导和历史周期，理解不同资产的观察线索。",
  "web-guide|wise/wiseinvest/use/navigation|遇到不同学习问题，应该打开哪个网站？|按投资学习、ETF、持仓、开户和通信需求找到对应工具。",
  "wise-witness-guide|banking/witness/compare/eligibility|不便出境，怎样比较见证开户方案？|从银行方案、境内网点、资产留存和费用开始整理办理问题。",
  "binance-deposit-fee-breakdown|crypto/binance/fund/costs|同样预算入金，最后能到账多少 USDT？|按渠道把入金成本逐项扣掉，再算账户里真正可用的余额。",
  "binance-first-deposit|crypto/binance/fund/balance|第一次往币安放钱，从哪一步开始？|银行卡、外部钱包和资金账户三条路径分别核对到账。",
  "binance-mainland-eligibility|crypto/binance/register/eligibility|大陆身份还能不能用币安？|先核对居住地、证件和账户已经开放的功能权限。",
  "binance-p2p-payment-appeal|crypto/binance/trade/c2c|C2C 付了钱卖家不放币怎么办？|回到原订单走申诉，用付款凭证和订单状态推进。",
  "bitget-bybit-uta-balances|crypto/bybit/trade/balance|UTA 里的可用余额为什么和总资产对不上？|把现货可用、被占用和可转出分开查。",
  "bitget-fee|crypto/bitget/fees/commissions|Bitget 这笔扣了多少，返佣到了吗？|先看等级档位和挂单吃单，再到返现记录核对到账。",
  "bitget-proof-of-address|crypto/bitget/security/kyc|地址证明要交什么、交到哪？|按认可的账单类型准备，从官方入口上传并跟进补件。",
  "bitget-signup-reward-status|crypto/bitget/register/rewards|注册奖励在哪看，为什么没到？|核对新手任务完成情况和发放时间。",
  "bitget-vs-bybit-uta|crypto/exchanges/compare/balance|两家的统一交易账户差在哪？|从账户模式、保证金安排和余额口径逐项对比两者的差别。",
  "bybit-deposit-eligibility|crypto/bybit/fund/eligibility|大陆能不能往 Bybit 入金？|先核对居住地与当期服务范围，再看可用的入金渠道。",
  "bybit-fee|crypto/bybit/fees/commissions|Bybit 现货和合约分别怎么收费？|把现货和合约分开看费率档位，再核对返佣实际到账。",
  "exchange-yield-mechanics|crypto/binance/trade/rewards|赚币申购以后，利息怎么算、怎么取回？|从申购、计息到赎回逐段核对余额变化。",
  "gate-fee|crypto/gate/fees/commissions|Gate 手续费怎么算？|按等级分档和挂单吃单两套费率逐笔核对实际扣费。",
  "kraken-bank-withdrawal|crypto/kraken/transfer/payout|Kraken 怎么把钱提回银行卡？|美元走众安、欧元走 iFAST，按到账流水逐步对账。",
  "okx-bybit-missing-referral-code|crypto/exchanges/register/referrals|忘记填邀请码，还能用原账户补吗？|先查原邀请关系，再看能不能补绑。",
  "okx-c2c-buy-usdt|crypto/okx/trade/c2c|欧易 C2C 怎么买 U，怎么确认到账？|跟着一笔真实订单走完付款、放币和到账确认。",
  "okx-fee|crypto/okx/fees/commissions|OKX 手续费怎么算？|按等级分档和挂单吃单两套费率逐笔核对实际扣费。",
  "okx-mainland-eligibility|crypto/okx/register/eligibility|欧易大陆还能注册吗？|分新开户、旧账户补件和居住地变更三种情况判断。",
  "okx-to-bitget-usdt|crypto/okx/transfer/chain|怎么把 USDT 从欧易转到 Bitget？|从充值地址、网络到可用余额逐项核对。",
  "usdt-transfer-fees|crypto/exchanges/transfer/costs|转 100 USDT，对方实际收到多少？|分清平台提币费和链上 Gas 各扣在哪一头。",
  "gemini-membership|ai/gemini/subscribe/subscriptions|Gemini 订阅怎么开，续费在哪查？|按个人开通、家庭共享和续费三条线核对。",
  "hk-bank-home-remittance|banking/hkbank/transfer/payout|香港银行卡怎么把钱转到内地本人账户？|从汇出、换汇到入账逐步核对每一步的凭证。",
  "hk-phone-number|overseas/mobile/use/sim|香港手机卡在内地怎么收短信和保号？|按保号规则和漫游条件安排长期使用。",
  "w8ben-investor|investing/usstocks/verify/tax|券商让填 W-8BEN，每一栏怎么填？|逐栏看身份、税收居民和申报口径。",
  "magnificent-seven-holdings|investing/etf/compare/weights|七巨头 ETF 怎么选？|把 MAGS 和 QQQ 的持仓摊开比权重和集中度。",
  "hsbc-fee|banking/hsbc/fees/costs|汇丰 One 每月那 100 港币会不会扣到我？|按身份和开户日判断适用性，再用三个月平均结存算一遍。",
];

export const articleLearningProfiles: Record<string, ArticleLearningProfile> = Object.fromEntries(rows.map(row => {
  const [id, facets, question, solution] = row.split("|");
  const levels = Object.keys(articleTagLevels);
  const keys = facets.split("/");
  keys[0] = getArticleTaxonomy(id)?.domainId ?? keys[0];
  return [id, { tagIds: keys.map((key, index) => `${levels[index]}-${key}`), question, solution }];
}));
export function getArticleLearningProfile(id: string) { return Object.hasOwn(articleLearningProfiles, id) ? articleLearningProfiles[id] : undefined; }
export function getArticleTags(id: string): ArticleTag[] {
  return (getArticleLearningProfile(id)?.tagIds ?? []).flatMap(id => { const tag = getArticleTag(id); return tag ? [tag] : []; });
}
// Retired domain facets retain their historical membership without appearing on new article headers.
const retiredDomainIds = new Set(Object.keys(names.domain).filter(id => !articleDomains.some(domain => domain.id === id)).map(id => `domain-${id}`));
const legacyDomains = new Map(rows.map(row => { const [id, facets] = row.split("|"); return [id, `domain-${facets.split("/")[0]}`]; }));
export function articleHasTag(articleId: string, tagId: string) {
  if (retiredDomainIds.has(tagId)) {
    const members = getLegacyDomainArticleIds(tagId.slice("domain-".length));
    return members ? members.includes(articleId) : legacyDomains.get(articleId) === tagId;
  }
  return getArticleLearningProfile(articleId)?.tagIds.includes(tagId) ?? false;
}
/** Shared topical evidence; task words alone must not connect unrelated domains. */
export function getArticleTagSimilarity(a: string, b: string) {
  const left = getArticleTags(a), right = new Set(getArticleTags(b).map(tag => tag.id));
  const topical = left.some(tag => (tag.level === "topic" || tag.level === "concept") && right.has(tag.id));
  if (!topical) return 0;
  return left.reduce((score, tag) => score + (right.has(tag.id) ? ({ domain: 1, topic: 6, task: 2, concept: 4 }[tag.level]) : 0), 0);
}
