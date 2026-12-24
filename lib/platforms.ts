import { matchPlatformNames, normalizeProductTerm, platformNames } from "./platform-identities";
import { getRegistrationChannel, type ChannelId } from "./registration-channels";
import { getPlatformTags } from "./platform-tags";

// Product identity and editorial membership only. Article content, URLs, covers,
// registration terms and rewards remain in their existing sources of truth.
export const platformCategories = [
  { id: "us-brokers", name: "美资券商", description: "从账户选择，到申请、汇款与交易准备。" },
  { id: "hk-brokers", name: "港资券商", description: "按开户材料、入金路径和使用成本继续了解。" },
  { id: "sg-brokers", name: "新加坡券商", description: "辨认开户地区、App 版本和签约主体，再准备申请资料。" },
  { id: "cn-brokers", name: "境内券商", description: "从证券账户、银证转账到场内基金交易和打新。" },
  { id: "onchain", name: "链上投资", description: "核对资金转入方式、账户关系和实际持有的产品。" },
  { id: "exchanges", name: "加密交易所", description: "分清注册、买币、转账与邀请关系。" },
  { id: "banks", name: "银行", description: "找到对应银行的开户、账户启用与转账教程。" },
  { id: "cards", name: "虚拟 U 卡", description: "先核对申请资格，再了解充值、绑卡与消费。" },
  { id: "transfers", name: "中转卡 / 账户", description: "按跨境收付款用途整理；账户与卡片分别说明。" },
] as const;

export type PlatformCategoryId = typeof platformCategories[number]["id"];
export type PlatformSection = {
  id: string;
  title: string;
  description: string;
  articleIds: string[];
  shared?: boolean;
};
export type Platform = {
  slug: string;
  name: string;
  aliases: string[];
  categoryId: PlatformCategoryId;
  icon: string;
  description: string;
  note: string;
  topicTitle?: string;
  featuredGuide?: { articleId: string; label: string };
  invitationFaq?: { articleId: string; question: string; answer: string };
  mainArticleId: string;
  sections: PlatformSection[];
  related?: string[];
  channelId?: ChannelId;
  seriesId?: string;
};

const section = (id: string, title: string, description: string, articleIds: string[], shared = false): PlatformSection => ({ id, title, description, articleIds, shared });
const brokerBasics = () => section("funding-basics", "入金前的通用准备", "核对本人姓名、收款资料与附言，再比较换汇和到账成本。", ["bank-broker-funding-details", "bank-fx-transfer-cost"], true);
const bankBasics = () => section("account-basics", "开户与转账基础", "把申请材料、账户启用与资金用途分别核对。", ["bank-account-preparation", "bank-fx-transfer-cost"], true);
const exchangeBasics = () => section("transfer-basics", "转账与出金基础", "分清链上转币、现货卖出和法币提现，按记录核对到账。", ["crypto-transfer-basics", "crypto-selling-and-cashout"], true);
// Comparisons link back to products with dedicated coverage. Shared lessons
// stay one-way, even when an example happens to mention the brand.
const cardComparison = () => section("compare-cards", "七款 U 卡对比", "按同一笔消费比较开卡费、扣款与返现。", ["ucard-comparison"]);
const subscriptionBasics = () => section("buying", "订阅前的准备", "了解卡内余额、账单地址与商户验证。", ["ucard-subscribe-chatgpt"], true);
const subscriptionCards = () => section("buying", "订阅 ChatGPT 与 Claude", "逐项核对卡片余额、账单地址和服务地区。", ["chatgpt-which-card", "ucard-subscribe-chatgpt", "claude-how-to-subscribe"]);
const hkBankComparison = () => section("comparison", "港卡怎么选", "对照开户方式、费用与收付款用途。", ["hk-bank-comparison"]);
const decemberOffers = () => section("offers", "2026 年 12 月活动", "按当期规则核对活动日期、任务和领取条件。", ["december-2026-account-rewards"]);
const channelIcon = (id: ChannelId) => getRegistrationChannel(id).iconSrc;

export const platforms: Platform[] = [
  { slug: "ibkr", name: "IBKR 盈透证券", aliases: ["Interactive Brokers", "盈透"], categoryId: "us-brokers", icon: "/images/capital-flow/ibkr.jpeg", mainArticleId: "IBKR",
    description: "开户资料怎样准备，审核后怎样汇款？把盈透申请、SafePal／众安入金实操和美资券商对比放在一起读。",
    note: "开户获批、交易权限开通和汇款到账是不同步骤；先按本人账户显示核对，再进入下一步。",
    sections: [
      section("opening", "开户与券商选择", "先读申请流程，再看盈透与 BBAE、嘉信的账户和费用区别。", ["IBKR", "bbae-schwab-ibkr-comparison"]),
      section("funding", "从入金到下单", "核对汇款来源、入金通知和可用资金，再看盈透网页端的下单示例。", ["safepal-za-ibkr-funding", "StarryBlu-vcard", "us-guide"]),
      brokerBasics(),
    ], related: ["bbae", "schwab", "safepal", "za-bank"] },
  { slug: "bbae", name: "BBAE 必贝", aliases: ["BBae", "必贝证券"], categoryId: "us-brokers", icon: channelIcon("bbae"), channelId: "bbae", mainArticleId: "BBAE",
    description: "从 BBAE 平台与账户关系开始，继续看申请、银行入金、转仓和奖励条件，再与盈透、嘉信比较。",
    note: "平台入口、实际开户主体与奖励要求要分别看；提交申请或转入资金不等于已经满足领取条件。",
    sections: [
      section("opening", "开户、入金与转仓", "综合教程说明申请步骤，比较文章帮助核对账户和成本。", ["BBAE", "bbae-schwab-ibkr-comparison"]),
      section("buying", "在 BBAE 买美股与 ETF", "从汇入美元到选择交易方向和确认订单。", ["qqq-buying-walkthrough", "us-guide"]),
      brokerBasics(),
      decemberOffers(),
    ], related: ["ibkr", "schwab"] },
  { slug: "schwab", name: "嘉信理财 Schwab", aliases: ["Charles Schwab", "嘉信"], categoryId: "us-brokers", icon: "/images/capital-flow/schwab.jpeg", mainArticleId: "jiaxin",
    description: "准备嘉信开户材料、税务表格和申请资料；结合 BBAE、IBKR 对比，了解账户选择与资金进出需要核对的地方。",
    note: "本专题围绕嘉信证券账户；不把证券开户等同于另一个银行账户或银行卡申请。",
    sections: [section("opening", "开户与账户选择", "先看材料与审核，再比较三家美资券商的费用和资金路径。", ["jiaxin", "bbae-schwab-ibkr-comparison"]), brokerBasics()], related: ["ibkr", "bbae"] },
  { slug: "firstrade", name: "第一证券 Firstrade", aliases: ["第一证券", "Firstrade"], categoryId: "us-brokers", icon: "/images/capital-flow/firstrade.jpeg", mainArticleId: "diyi",
    topicTitle: "开户材料、汇款与第一笔委托",
    description: "申请第一证券需要哪些材料？先查证件、地址证明和税务文件，开户后再看汇款与第一笔委托。",
    note: "账户申请、交易权限和资金可用状态要分别确认。汇款前请从本人账户重新取得收款资料。",
    sections: [
      section("opening", "准备开户材料", "按申请顺序检查证件、税务信息和补件要求。", ["diyi"]),
      section("tax-form", "核对 W-8BEN", "了解表格用途，核对税务身份与居住地址。", ["w8ben-investor"], true),
      brokerBasics(),
      section("buying", "查看资金与订单", "区分可交易、可提现的金额，再看订单是否成交。", ["us-stock-money-status", "us-stock-first-order"], true),
    ], related: ["ibkr", "schwab", "bbae"] },
  { slug: "chief", name: "致富证券", aliases: ["Chief", "zhifu", "致富"], categoryId: "hk-brokers", icon: channelIcon("chief"), channelId: "chief", mainArticleId: "zhifu",
    description: "致富证券怎么申请、入金奖励怎样核对？从开户教程进入，再用港资券商对比理解费用和资金路径。",
    note: "开户、净入金、留存和奖励领取分别核验，教程中的历史活动示例与当前渠道政策分开阅读。",
    sections: [
      section("opening", "开户与产品比较", "申请步骤和奖励条件看主教程，账户成本看券商对比。", ["zhifu", "hk-sg-broker-comparison"]),
      section("buying", "从致富开户到买 QQQ", "核对推荐码、银行入金与美股委托。", ["qqq-buying-walkthrough"]),
      brokerBasics(),
      decemberOffers(),
    ], related: ["fosun", "tengda"] },
  { slug: "fosun", name: "复星证券", aliases: ["Fosun", "复星财富", "复星"], categoryId: "hk-brokers", icon: channelIcon("fosun"), channelId: "fosun", mainArticleId: "futu-broker",
    description: "先完成复星开户和权限选择，再对照众安 eDDA、iFAST 汇款的入金实操，核对资金是否真正记入证券账户。",
    note: "复星与富途是不同产品；本专题关联的是复星证券开户及复星入金教程。",
    sections: [
      section("opening", "开户与权限", "了解材料、账户申请和券商之间的差别。", ["futu-broker", "hk-sg-broker-comparison"]),
      section("funding", "入金与买入 QQQ", "比较众安与 iFAST 入金，再看星财富开户和 QQQ 委托示例。", ["ifas-fuxing", "qqq-buying-walkthrough", "us-guide"]),
      brokerBasics(),
      decemberOffers(),
    ], related: ["chief", "tengda", "za-bank", "ifast"] },
  { slug: "tengda", name: "腾达证券", aliases: ["GigaMoney", "腾达"], categoryId: "hk-brokers", icon: channelIcon("tengda"), channelId: "tengda", mainArticleId: "tengda-broker",
    description: "沿腾达开户、银行入金和到账核对一步步阅读，同时比较其他券商的背景、费用与入出金方式。",
    note: "账户启用、交易和奖励领取分别确认；当前渠道权益与教程里的历史示例不混为一谈。",
    sections: [
      section("opening", "开户入金与产品比较", "先走通申请和入金流程，再衡量是否符合自己的使用方式。", ["tengda-broker", "hk-sg-broker-comparison"]),
      brokerBasics(),
      decemberOffers(),
    ], related: ["chief", "fosun"] },
  { slug: "galaxy", name: "银河证券", aliases: ["银河", "中国银河证券", "China Galaxy"], categoryId: "cn-brokers", icon: channelIcon("galaxy"), channelId: "galaxy", mainArticleId: "galaxy-etf-guide",
    topicTitle: "开户、ETF 佣金与 A 股打新",
    description: "准备开银河证券账户，或已经持有 A 股？按需查看 ETF 费率申请、银证转账、下单和集合打新。",
    note: "开户前先查渠道条件。开户后用交割单核对实际费用，参与打新前另查持仓和申购资格。",
    sections: [
      section("opening", "开户与佣金核对", "查看费率申请条件与交割单上的实收费用。", ["galaxy-etf-guide"]),
      section("buying", "场内 ETF 下单", "从银证转账到按代码下单，核对委托与成交。", ["qqq-buying-walkthrough"]),
      section("ipo", "基金溢价与集合打新", "查场内基金溢价，了解已有持仓参与打新的条件。", ["etf-premium-nav", "collective-ipo-guide"], true),
    ] },
  { slug: "bit", name: "BIT 美股账户", aliases: ["BIT", "Matrixport", "BIT 美股"], categoryId: "onchain", icon: channelIcon("bit"), channelId: "bit", mainArticleId: "bit-account-guide",
    topicTitle: "开户、入金与券商对比",
    description: "从账户申请到美股下单，先核对资金记在哪个账户，再比较 BIT 与传统券商的持有方式和交易成本。",
    note: "钱包到账后，还要检查证券账户的可用余额。交易前确认订单对应的产品、托管安排和费用。",
    sections: [
      section("opening", "开户与入金", "看 BIT 证券开户与划转示例，核对下单前的美元购买力。", ["bit-account-guide", "qqq-buying-walkthrough", "us-guide"]),
      section("comparison", "与传统券商比较", "比较账户关系、托管和碎股交易成本。", ["bit-comparison"]),
      section("buying", "股票与代币的区别", "对照股东权利、分红和交易时间。", ["tokenized-us-stocks"], true),
      decemberOffers(),
    ], related: ["biyapay", "ibkr", "bbae"] },
  { slug: "biyapay", name: "BiyaPay", aliases: ["Biya Pay", "BiyaPay 美股"], categoryId: "onchain", icon: "/images/capital-flow/biyapay.jpeg", mainArticleId: "biyapay",
    topicTitle: "注册、用卡、股票交易与转出",
    description: "在 BiyaPay 上用卡、买股票或汇款，分别要看哪个账户？按用途找到注册、费用与资金转出的核对步骤。",
    note: "先确认使用的是哪项服务，再核对签约主体、收款人和费用。不同服务的可用余额与限制需要分别查看。",
    sections: [
      section("opening", "注册与账户使用", "按虚拟卡、股票和汇款三种用途查步骤。", ["biyapay"]),
      section("remittance", "核对转账成本", "用汇率、手续费和实际到账金额复核一笔转账。", ["bank-fx-transfer-cost"], true),
      section("comparison", "比较股票账户", "从持有方式和交易费用理解不同入口。", ["bit-comparison", "tokenized-us-stocks"], true),
    ], related: ["bit", "stockcoin"] },
  { slug: "stockcoin", name: "StockCoin", aliases: ["Stock Coin", "StockCoin 港股打新"], categoryId: "onchain", icon: "/images/capital-flow/stockcoin.jpeg", mainArticleId: "StockCoin",
    topicTitle: "账户认证、港股打新与 IPO Earn",
    description: "从 StockCoin 账户认证、链上转入到港股打新，逐步核对申购记录、资金锁定和退出条件。",
    note: "先辨认订单是股票申购还是 IPO Earn，再按对应规则确认锁定期、赎回方式和损益分配。",
    sections: [
      section("opening", "注册认证、申购与 IPO Earn", "核对账户认证、申购记录和退出条件。", ["StockCoin"]),
      section("transfer-basics", "转入前检查", "核对币种、网络、地址和转账手续费。", ["crypto-transfer-basics", "usdt-transfer-fees"], true),
    ], related: ["bit", "biyapay"] },
  { slug: "binance", name: "币安 Binance", aliases: ["币安", "Binance", "Biance"], categoryId: "exchanges", icon: channelIcon("binance"), channelId: "binance", mainArticleId: "biance-guide", seriesId: "binance",
    featuredGuide: { articleId: "binance-first-deposit", label: "第一次入金" },
    invitationFaq: { articleId: "binance-referral-code", question: "币安邀请码在旧截图里少了一位，怎么核对？",
      answer: "旧图用来找填写位置。从币安专题复制邀请码，粘贴后对照完整字符，尤其留意最后一位数字。已注册的账户先查原有邀请关系。" },
    description: "从注册、入金到第一笔现货交易，也可以直接查邀请码、手续费和到账。",
    note: "先分清币安交易所账户与 Web3 钱包；以下教程分别说明操作范围。",
    sections: [
      section("registration", "注册与账户准备", "开户、认证、验证器", ["biance-guide", "binance-review", "binance-mainland-eligibility", "crypto-exchange-app-download"]),
      section("buying", "入金、买币与赚币", "查成交、计息与赎回", ["binance-first-deposit", "binance-deposit-fee-breakdown", "crypto-c2c-funding", "binance-p2p-payment-appeal", "how-to-buy-bitcoin", "exchange-yield-mechanics"]),
      section("stocks", "美股与股票代币", "分清证券账户与 bStocks", ["tokenized-us-stocks", "qqq-buying-walkthrough", "bit-account-guide", "us-guide"]),
      section("referral", "邀请码与手续费", "查绑定、算费用", ["binance-referral-code", "binance-referral", "binance-fee"]),
      section("transfer-basics", "转账与出金", "查网络、核对到账", exchangeBasics().articleIds, true),
    ], related: ["okx", "bitget", "kraken", "gate"] },
  { slug: "okx", name: "OKX 欧易", aliases: ["OKEx", "欧易"], categoryId: "exchanges", icon: channelIcon("okx"), channelId: "okx", mainArticleId: "okx-guide",
    topicTitle: "交易所注册与认证、邀请码和 C2C 买币教程",
    featuredGuide: { articleId: "okx-c2c-buy-usdt", label: "C2C 买 USDT" },
    invitationFaq: { articleId: "okx-referral-code", question: "欧易 OKX 邀请码和邮箱验证码分别填在哪？",
      answer: "在注册表单展开邀请信息，核对邀请方的代码。邮箱收到的数字填在邮箱验证步骤。注册后查邀请人时，注意区分自己分享给朋友的代码。" },
    description: "跟着欧易教程完成注册认证、C2C 买 USDT 和现货买币，再学习转账、卖出与到账核对。",
    note: "OKX 交易所与 OKX Web3 钱包分别使用；邀请关系、账户余额和操作流程不能直接套用。",
    sections: [
      section("registration", "注册与账户资格", "确认服务地区与所需材料。", ["okx-guide", "okx-review", "okx-mainland-eligibility", "crypto-exchange-app-download"]),
      section("buying", "买币、转账与美股代币", "核对 C2C 订单与到账，分清 xANT 和股票。", ["okx-c2c-buy-usdt", "okx-to-bitget-usdt", "tokenized-us-stocks", "anthropic-how-to-buy", "us-guide"]),
      section("referral", "邀请码与手续费", "核对邀请关系和实际成交费用。", ["okx-referral-code", "okx-fee", "okx-bybit-missing-referral-code"]),
      exchangeBasics(),
      section("security", "账户安全与平台比较", "验证器、账户保护与平台选择。", ["crypto-account-security", "crypto-buying-platforms"], true),
    ], related: ["binance", "bitget", "gate"] },
  { slug: "bitget", name: "Bitget 交易所", aliases: ["Bitget", "币记"], categoryId: "exchanges", icon: channelIcon("bitget"), channelId: "bitget", mainArticleId: "bitget-exchange",
    topicTitle: "注册认证、地址证明、邀请码与充值教程",
    featuredGuide: { articleId: "bitget-proof-of-address", label: "地址证明怎么交" },
    invitationFaq: { articleId: "bitget-referral-code", question: "Bitget 邀请码被手机自动改成大写怎么办？",
      answer: "还在注册页时，清空输入框，重新复制并核对首字母和末尾空格。已经提交的，先查账户里登记的邀请信息，再看漏填或填错的处理步骤。" },
    description: "了解 Bitget 交易所的注册认证、USDT 入金和现货订单；已有账户可单独查看邀请码换绑与核对教程。",
    note: "Bitget 交易所与 Bitget Wallet Card 是独立产品，本页的交易所邀请关系不等于钱包卡资格。",
    sections: [
      section("registration", "注册与认证", "认识产品，准备认证材料。", ["bitget-exchange", "bitget-review", "bitget-proof-of-address", "crypto-exchange-app-download"]),
      section("funding", "充值与账户余额", "核对收币记录，区分可用与可转余额。", ["okx-to-bitget-usdt", "bitget-vs-bybit-uta", "bitget-bybit-uta-balances", "how-to-buy-bitcoin"]),
      section("stocks", "美股、股票代币与打新", "核对 Stock+ 证券账户，比较 rQQQ 与 QQQ，回看 rANT 公开轮。", ["qqq-buying-walkthrough", "anthropic-how-to-buy", "anthropic-ipo", "us-guide"]),
      section("referral", "邀请码、手续费与奖励", "查邀请关系、交易费用与任务记录。", ["bitget-referral-code", "bitget-referral", "bitget-fee", "bitget-signup-reward-status"]),
      exchangeBasics(),
    ], related: ["bitget-wallet-card", "binance", "okx"] },
  { slug: "bybit", name: "Bybit 交易所", aliases: ["Bybit"], categoryId: "exchanges", icon: "/images/capital-flow/bybit.jpeg", mainArticleId: "bybit-guide",
    topicTitle: "注册资格、邀请码、入金和统一账户余额",
    featuredGuide: { articleId: "bybit-deposit-eligibility", label: "核对入金资格" },
    invitationFaq: { articleId: "bybit-referral-code", question: "Bybit 邀请码已经填过，注册后怎么查？",
      answer: "登录注册时使用的账户，在网页端的账户信息里查已登记的联盟码。如果找不到记录，先核对登录邮箱和站点，再按教程检查补填条件。" },
    description: "新用户先查 Bybit 注册资格。已有账户可直接查看充值条件、统一交易账户余额、邀请关系和手续费。",
    note: "按实际居住地与服务实体核对服务范围。Bybit Card 的申请资格与交易所账户分开查看。",
    sections: [
      section("registration", "注册与使用资格", "先核对地区和服务实体，再了解各项产品。", ["bybit-guide", "bybit-review", "crypto-exchange-app-download"]),
      section("funding", "入金与账户余额", "查充值条件，分清统一账户的可用与可转出金额。", ["bybit-deposit-eligibility", "bitget-bybit-uta-balances", "bitget-vs-bybit-uta"]),
      section("referral", "邀请码与手续费", "区分新用户填码、已有账户补码和实际扣费。", ["bybit-referral-code", "okx-bybit-missing-referral-code", "bybit-fee"]),
    ], related: ["bybit-card", "bitget", "okx"] },
  { slug: "kraken", name: "Kraken 海妖", aliases: ["海妖", "Kraken Pro", "海妖 Pro", "海妖Pro"], categoryId: "exchanges", icon: channelIcon("kraken"), channelId: "kraken", mainArticleId: "kraken-guide",
    featuredGuide: { articleId: "kraken-bank-withdrawal", label: "银行提现教程" },
    invitationFaq: { articleId: "kraken-referral-code", question: "海妖 Kraken 邀请码填好后，还要看什么？",
      answer: "提交前核对注册页上的代码和权益说明。已有账户可先查看邀请记录。判断自己参加了哪项活动时，再查活动名称、时间和任务进度。" },
    description: "海妖 Kraken 交易所评测、Kraken Pro 注册认证与邀请码教程，附交易手续费、众安美元和 iFAST 欧元提现实例。",
    note: "交易所余额、法币提现和银行入账是三个环节；能否使用某条通道要核对本人账户、币种和服务地区。",
    sections: [
      section("registration", "注册与入金", "先看优缺点，再按图完成认证和充值。", ["kraken-review", "kraken-guide"]),
      section("referral", "邀请码与手续费", "查填码位置、邀请关系和实际扣费。", ["kraken-referral-code", "kraken-fee"]),
      section("funding", "银行提现与到账", "对照众安美元和 iFAST 欧元提现实例。", ["kraken-bank-withdrawal"]),
      section("receiving", "准备收款账户", "查众安和 iFAST 的收款资料。", ["zhongan-intro", "ifast-guide"], true),
      exchangeBasics(),
      section("offers", "积分与活动记录", "查看 Ink 签到、xPoints 玩法，或回查已结束的抽奖和亚太交易赛。", ["kraken-ink-points", "kraken-december-2026", "december-2026-account-rewards"]),
    ], related: ["za-bank", "ifast", "binance"] },
  { slug: "gate", name: "Gate 交易所", aliases: ["Gate.io", "芝麻开门"], categoryId: "exchanges", icon: channelIcon("gate"), channelId: "gate", mainArticleId: "gate-exchange-guide",
    topicTitle: "芝麻开门注册、邀请码、链上充值与现货教程",
    featuredGuide: { articleId: "gate-fee", label: "手续费怎么查" },
    invitationFaq: { articleId: "gate-referral-code", question: "Gate 邀请码在选完居住地后消失了怎么办？",
      answer: "先核对当前站点和注册表单。展开邀请信息，检查是否带入原来的代码。若表单留空且允许填写，再粘贴交易所邀请码，核对受邀人权益后提交。" },
    description: "先核对 Gate 交易所服务资格，再学习注册、链上转入 USDT、现货成交与转出记录。卡片申请另有独立入口。",
    note: "Gate 交易所、Gate Wallet 与 Gate Card 不能当作同一个账户产品；本页聚焦交易所。",
    sections: [
      section("registration", "注册、充值与现货成交", "从账户安全设置到充值与下单。", ["gate-exchange-guide", "gate-review", "crypto-exchange-app-download"]),
      section("referral", "邀请码与手续费", "区分交易所邀请码和卡片推荐码。", ["gate-referral-code", "gate-fee"]),
      exchangeBasics(),
      section("security", "入金前的通用准备", "比较平台与账户保护方式。", ["crypto-buying-platforms", "crypto-account-security"], true),
    ], related: ["gate-card", "okx", "bitget"] },
  { slug: "hsbc-hk", name: "汇丰香港 HSBC", aliases: ["HSBC", "HSBC One", "汇丰"], categoryId: "banks", icon: "/images/capital-flow/hsbc-hk.jpeg", mainArticleId: "huifeng-register",
    description: "了解 HSBC One 的申请流程、月费与结存口径，再结合港卡比较和见证开户教程选择准备路径。", note: "本页指汇丰香港账户；汇丰美国及其他地区账户的申请与费用不能直接套用。",
    sections: [
      section("opening", "HSBC One 开户与费用", "从材料和申请流程开始，分别看费用与账户使用条件。", ["huifeng-register", "hsbc-fee"]),
      hkBankComparison(),
      section("funding", "汇丰汇款到 BBAE", "对照汇款示例，核对收款信息与附言。", ["BBAE"]),
      section("account-basics", "见证开户与转账基础", "区分汇丰卓越与 HSBC One，再核对申请材料和汇款成本。", ["jianzheng", ...bankBasics().articleIds], true),
    ], related: ["bochk", "za-bank"] },
  { slug: "bochk", name: "中银香港", aliases: ["BOCHK", "Bank of China Hong Kong"], categoryId: "banks", icon: "/images/capital-flow/bochk.jpeg", mainArticleId: "zhongying-register",
    description: "从访港前的资料准备、申请填写，读到中银香港手机银行启用，再了解转账成本与港卡选择。", note: "中银香港与内地中国银行账户分别办理；提交申请后还要确认审核和手机银行启用状态。",
    sections: [section("opening", "申请与账户启用", "按教程检查资料、访港申请和手机银行设置。", ["zhongying-register"]), hkBankComparison(), bankBasics()], related: ["hsbc-hk", "za-bank", "ccb-asia"] },
  { slug: "za-bank", name: "众安银行 ZA Bank", aliases: ["众安", "ZA"], categoryId: "banks", icon: "/images/capital-flow/za-bank.jpeg", mainArticleId: "zhongan-register",
    description: "从众安开户与被拒后的处理，读到转账、ZA Card 和投资功能；已有账户可继续看复星、盈透入金实操。", note: "银行账户、ZA Card 和投资服务是不同功能；账户开通不表示所有权限已经启用。",
    sections: [
      section("opening", "开户与账户功能", "先看申请，再把转账、卡片和投资功能分开理解。", ["zhongan-register", "zhongan-intro"]),
      hkBankComparison(),
      section("funding", "券商入金实操", "复星、盈透、腾达、必贝的入金步骤。", ["ifas-fuxing", "safepal-za-ibkr-funding", "tengda-broker", "BBAE"]),
      section("receiving", "接收 Kraken 美元", "查众安收款资料与 SWIFT 汇款记录。", ["kraken-bank-withdrawal", "kraken-guide"]),
      bankBasics(),
    ], related: ["fosun", "ibkr", "kraken", "hsbc-hk"] },
  { slug: "elebank", name: "大象银行（原天星）", aliases: ["天星银行", "天星", "大象银行", "Airstar", "EleBank"], categoryId: "banks", icon: "/images/capital-flow/airstar.jpeg", mainArticleId: "tianxing-register",
    description: "按现有教程准备访港申请，核对原天星／大象银行的开户流程与提交后的账户状态。", note: "文章保留原天星银行的历史操作截图，实际名称与操作界面需对照当前申请页面。",
    sections: [section("opening", "访港申请与账户检查", "先核对材料和申请范围，再确认账户是否可以使用。", ["tianxing-register"]), hkBankComparison(), bankBasics()], related: ["za-bank", "antbank-hk", "welab"] },
  { slug: "antbank-hk", name: "蚂蚁银行（香港）", aliases: ["Ant Bank Hong Kong", "香港蚂蚁"], categoryId: "banks", icon: "/images/registration/antbank.jpeg", mainArticleId: "xianggangmayi-register",
    description: "准备蚂蚁银行香港的访港申请资料，沿教程完成提交，并检查审核和账户启用结果。", note: "香港与澳门蚂蚁银行是不同地区的账户，申请入口、资格与活动分别核对。",
    sections: [section("opening", "访港开户与提交后检查", "围绕香港账户的申请步骤继续阅读。", ["xianggangmayi-register"]), hkBankComparison(), bankBasics()], related: ["antbank-macau", "za-bank", "elebank"] },
  { slug: "antbank-macau", name: "蚂蚁银行（澳门）", aliases: ["Ant Bank Macao", "澳门蚂蚁"], categoryId: "banks", icon: "/images/registration/antbank.jpeg", mainArticleId: "aomenmayi-register",
    description: "了解蚂蚁银行澳门的申请步骤，分别核对账户开立、入资与奖励领取要求。", note: "本页对应澳门账户，不把香港蚂蚁银行的资格、入口和活动套用过来。",
    sections: [section("opening", "开户与入资条件", "按澳门账户教程核对资料、操作步骤和活动范围。", ["aomenmayi-register"]), bankBasics()], related: ["antbank-hk", "hsbc-hk"] },
  { slug: "welab", name: "汇立银行 WeLab", aliases: ["WeLab Bank", "汇立"], categoryId: "banks", icon: "/images/registration/welab.jpeg", mainArticleId: "huili",
    description: "从汇立开户材料与申请流程开始，继续核对转账和账户使用中的注意事项。", note: "先确认申请与账户可用状态，再核对具体储蓄、转账或卡片服务的条件。",
    sections: [section("opening", "开户、转账与使用检查", "围绕汇立的申请和使用流程阅读主教程。", ["huili"]), bankBasics()], related: ["za-bank", "elebank", "paob"] },
  { slug: "paob", name: "平安数字银行 PAObank", aliases: ["PAOB", "平安银行香港"], categoryId: "banks", icon: "/images/registration/paob.webp", mainArticleId: "pingan",
    description: "将平安数字银行开户与投资申请分开看，了解材料、问卷和后续权限核对步骤。", note: "银行账户与投资服务分开申请、审核；不要把完成银行开户理解为所有投资功能已开通。",
    sections: [section("opening", "银行开户与投资申请", "按自己的用途检查申请、问卷和权限。", ["pingan"]), bankBasics()], related: ["welab", "za-bank"] },
  { slug: "ccb-asia", name: "建行亚洲", aliases: ["CCB Asia", "建行亚洲 e 账户"], categoryId: "banks", icon: "/images/capital-flow/ccb.jpeg", mainArticleId: "jianhang",
    description: "了解建行亚洲 e 账户的申请与启用状态，再核对跨境转账前需要准备的资料。", note: "建行亚洲 e 账户与内地建设银行账户分别核对；本页不把申请提交当作账户已完整启用。",
    sections: [section("opening", "e 账户与跨境转账", "围绕开立、启用和使用检查阅读教程。", ["jianhang"]), hkBankComparison(), bankBasics()], related: ["bochk", "hsbc-hk"] },
  { slug: "sgb", name: "SGB 新加坡海湾银行", aliases: ["Singapore Gulf Bank", "SGB"], categoryId: "banks", icon: "/images/registration/sgb.jpeg", mainArticleId: "SGB-register",
    description: "从 SGB 账户定位和申请资格开始，查看资料提交与资金核对需要注意的环节。", note: "品牌名称不能代替开户主体、监管与账户条款的核对，具体以教程所列官方材料和申请文件为依据。",
    sections: [section("opening", "资格、申请与资金核对", "先了解申请范围，再决定是否进入开户流程。", ["SGB-register"]), bankBasics()], related: ["ifast", "wise"] },
  { slug: "safepal", name: "SafePal / Fiat24", aliases: ["SafePal Card", "冷钱包", "Fiat24"], categoryId: "cards", icon: "/images/capital-flow/safepal.jpeg", mainArticleId: "safepal-vcard",
    description: "分清 SafePal 钱包、Fiat24 支付账户与卡片激活，再看 USDC 充值、银行汇款和盈透入金的配套实操。", note: "创建钱包、开立支付账户和激活卡片是三件事；钱包能收币不等于卡片已经可以消费。",
    sections: [section("opening", "认证、充值与开卡", "沿主教程理解钱包、支付账户和卡片之间的关系。", ["safepal-vcard"]), section("remittance", "汇款与券商入金", "查看国内收款结汇、众安及盈透入金的操作与到账记录。", ["safepal-bank-remittance", "safepal-za-ibkr-funding"]), cardComparison(), subscriptionBasics()], related: ["bitget-wallet-card", "ibkr", "za-bank"] },
  { slug: "bitget-wallet-card", name: "Bitget Wallet Card", aliases: ["Bitget 卡", "Bitget卡", "Bitget Wallet", "Bitget钱包", "Bitget 钱包", "钱包卡"], categoryId: "cards", icon: "/images/capital-flow/bitget-wallet.jpeg", mainArticleId: "bitget-vcard",
    description: "围绕 Bitget Wallet Card 的身份认证、地址证明和申请资格，检查开卡前需要满足哪些条件。", note: "这里是钱包卡专题，与 Bitget 交易所独立；交易所注册和邀请码不自动赋予钱包卡资格。",
    sections: [section("opening", "认证与开卡检查", "先核对身份、地址证明和申请页面，再进入充值与消费。", ["bitget-vcard"]), cardComparison(), subscriptionBasics()], related: ["bitget", "safepal", "gate-card"] },
  { slug: "gate-card", name: "Gate Card", aliases: ["Gate 卡", "Gate卡", "Gate 虚拟卡", "Gate虚拟卡", "Gate U卡", "GateU卡"], categoryId: "cards", icon: "/images/perks/gate-card.jpg", mainArticleId: "Gate-vcard",
    description: "了解 Gate 卡的申请、费用和支付绑定，分别核对 Apple Pay、消费场景与开卡条件。", note: "Gate Card 是卡片产品；Gate 交易所注册、交易手续费返佣与卡片权益分别核对。",
    sections: [section("opening", "申请、费用与支付绑定", "主教程集中说明卡片申请及使用前的检查。", ["Gate-vcard"]), cardComparison(), subscriptionCards()], related: ["gate", "bitget-wallet-card", "bybit-card"] },
  { slug: "bybit-card", name: "Bybit Card", aliases: ["Bybit 卡", "Bybit卡", "BybitCard"], categoryId: "cards", icon: "/images/perks/bybit-card.jpeg", mainArticleId: "bybit-vcard",
    description: "先核对 Bybit Card 当前服务资格，再查看申请、返现和消费使用条件；交易所注册另读对应教程。", note: "Bybit 交易所能注册，不等于同一身份可以申请 Bybit Card；不同产品的地区条件分别核对。",
    sections: [section("opening", "卡片申请与返现核对", "先看卡片资格，再判断是否有必要继续申请。", ["bybit-vcard"]), section("exchange", "配套了解交易所", "交易所教程单独说明注册与入金范围。", ["bybit-guide"], true), cardComparison(), subscriptionCards()], related: ["bybit", "gate-card", "bitget-wallet-card"] },
  { slug: "mp-card", name: "MPCard", aliases: ["MP", "MP Card", "MP Chat Card", "MP 卡"], categoryId: "cards", icon: "/images/registration/mp.png", mainArticleId: "MP-vcard",
    description: "从 MPCard 开卡开始，分别了解 Apple Pay、支付宝与微信绑定时需要检查的地方。", note: "开卡成功与某个支付平台绑定成功分别确认；订阅和日常消费也要核对商户支持范围。",
    sections: [section("opening", "开卡与支付绑定", "围绕卡片申请及三种支付绑定场景继续阅读。", ["MP-vcard"]), cardComparison(), subscriptionCards()], related: ["gate-card", "benpay", "uu-wallet"] },
  { slug: "uu-wallet", name: "UU Wallet", aliases: ["UUWallet", "UU 钱包"], categoryId: "cards", icon: "/images/perks/uu-wallet.jpg", mainArticleId: "UUWallet-vcard",
    description: "查看 UU Wallet 虚拟卡的申请流程，并把消费费用、返现与实际扣款记录放在一起核对。", note: "费用和返现需要按卡片与交易记录分别核对，不用奖励金额代替实际消费成本。",
    sections: [section("opening", "申请、消费与返现", "按主教程检查开卡及后续消费记录。", ["UUWallet-vcard"]), cardComparison(), subscriptionBasics()], related: ["benpay", "mp-card"] },
  { slug: "benpay", name: "BenPay Delta Card", aliases: ["BenPay", "Delta Card"], categoryId: "cards", icon: "/images/perks/benpay-card.jpg", mainArticleId: "Benpay-vcard",
    description: "从 BenPay 充值与开卡开始，核对 Delta Card 的使用范围及订阅付款前的准备。", note: "充值到账、卡片启用和订阅扣款成功是不同结果；操作后分别检查。",
    sections: [section("opening", "充值、开卡与订阅准备", "先读产品教程，再对照自己的订阅场景。", ["Benpay-vcard"]), cardComparison(), subscriptionBasics()], related: ["uu-wallet", "mp-card"] },
  { slug: "wise", name: "Wise", aliases: ["TransferWise", "Wise 多币种账户"], categoryId: "transfers", icon: "/images/capital-flow/wise.jpeg", mainArticleId: "wise-register",
    description: "分清 Wise 多币种余额、身份验证与收款资料，再与 StarryBlu 的账户和卡片用途进行比较。", note: "“中转卡 / 账户”按使用场景归类；Wise 账户与银行卡不是同一概念，账户可用功能按地区和个人状态核对。",
    sections: [section("opening", "注册与多币种账户", "先看验证和收款资料，建立账户与卡片的区别。", ["wise-register"]), section("comparison", "与 StarryBlu 怎么选", "围绕多币种收付款与卡片使用场景比较。", ["starryblu-vs-wise"]), bankBasics()], related: ["starryblu", "ifast"] },
  { slug: "ifast", name: "iFAST Global Bank", aliases: ["iFAST", "奕丰"], categoryId: "transfers", icon: "/images/capital-flow/ifast.jpeg", mainArticleId: "ifast-guide",
    description: "准备 iFAST 开户资料与汇款信息，再看复星入金和 Kraken 欧元提现的配套教程。", note: "iFAST 是银行账户，本目录按常见中转用途归类；与 Wise、StarryBlu 的账户性质和服务条件分别核对。",
    sections: [
      section("opening", "开户与汇款资料", "先读 iFAST 申请及资金核对教程。", ["ifast-guide"]),
      section("funding", "复星与腾达入金", "核对两端是否接受汇款，再对照历史汇款示例。", ["ifas-fuxing", "tengda-broker"]),
      section("receiving", "接收 Kraken 欧元", "核对 iFAST 的 IBAN 与 Kraken 的 SEPA 提现记录。", ["kraken-bank-withdrawal", "kraken-guide"]),
      bankBasics(),
    ], related: ["fosun", "kraken", "wise"] },
  { slug: "starryblu", name: "StarryBlu", aliases: ["Starry Blu", "StarryBlu Card"], categoryId: "transfers", icon: "/images/capital-flow/starryblu.jpeg", mainArticleId: "StarryBlu-vcard", seriesId: "starryblu-guide",
    description: "先看开户、充值和转账，再回答护照 KYC、与 Wise 的区别以及是否属于 U 卡这些具体问题。", note: "多币种账户、转账服务与消费卡分别阅读；不要只凭“U 卡”这一称呼推断资金路径或申请资格。",
    sections: [section("opening", "开户与身份认证", "先了解整体流程，再核对护照与身份证的认证范围。", ["StarryBlu-vcard", "starryblu-passport-kyc"]), section("comparison", "账户与卡片怎样区分", "通过 Wise 对比和 U 卡说明，判断是否符合自己的用途。", ["starryblu-vs-wise", "starryblu-is-ucard"]), bankBasics()], related: ["wise", "ifast", "gate-card"] },
  { slug: "usmart-sg", name: "盈立新加坡 uSMART SG", aliases: ["盈立新加坡", "盈立", "uSMART", "uSMART SG"], categoryId: "sg-brokers", icon: "/images/registration/usmart-sg.png", mainArticleId: "usmart-sg",
    topicTitle: "新加坡版 App、开户材料与身份审核",
    description: "盈立新加坡和香港版 App 怎么分？按开户步骤核对证件、地址与税务资料，提交后再看审核进度和入金准备。",
    note: "这份教程对应新加坡账户。先看 App 的地区标识和开户协议中的签约主体，香港版的申请入口和材料要求可能不同。",
    sections: [
      section("opening", "认准新加坡版再开户", "核对 App 版本、身份资料和申请结果。", ["usmart-sg"]),
      section("comparison", "与香港券商比较", "用同一笔订单比较费用，再看各家的入金与出金方式。", ["hk-sg-broker-comparison"]),
      brokerBasics(),
    ], related: ["fosun", "chief", "tengda"] },
];

export const getPlatformHref = (slug: string) => `/platforms/${slug}`;
export const getPlatform = (slug: string) => platforms.find(platform => platform.slug === slug);

// Most map nodes share the product slug. Keep historic IDs for saved routes.
const mapAliases = new Map([
  ["airstar", "elebank"], ["bitget-exchange", "bitget"], ["bitget-wallet", "bitget-wallet-card"],
  ["binance-stock", "binance"], ["usmart", "usmart-sg"],
]);
export function getRoadmapPlatform(nodeId: string) {
  return getPlatform(mapAliases.get(nodeId) ?? nodeId);
}

export const getPlatformCategory = (id: PlatformCategoryId) => platformCategories.find(category => category.id === id)!;
export function getPlatformArticleIds(platform: Platform): string[] {
  return [...new Set(platform.sections.flatMap(section => section.articleIds))];
}
export function getPlatformsForArticle(articleId: string): Platform[] {
  return platforms.filter(platform => platform.sections.some(section => !section.shared && section.articleIds.includes(articleId)));
}
const searchAliases: Partial<Record<PlatformCategoryId, string>> = {
  "us-brokers": "美股券商", "hk-brokers": "港股券商", "cn-brokers": "A股券商",
  exchanges: "加密货币交易所 中心化交易所 CEX", cards: "U卡 加密支付卡",
};

export function getPlatformSearchText(platform: Platform) {
  const tags = getPlatformTags(platform).map(tag => tag.name);
  const hongKongBank = platform.categoryId === "banks" && tags.includes("香港");
  const brandAndType = platform.categoryId === "exchanges"
    ? platformNames(platform).filter(name => !name.includes("交易所")).map(name => name + "交易所")
    : [];
  return [platform.name, ...platform.aliases, getPlatformCategory(platform.categoryId).name,
    ...brandAndType, ...tags, searchAliases[platform.categoryId], hongKongBank ? "香港银行 港卡" : ""].join(" ");
}
export function searchPlatforms(query: string): Platform[] {
  const normalized = normalizeProductTerm(query);
  // Resolve named products before the tag filter, including queries like “BIT 开户”.
  const exact = matchPlatformNames(platforms, normalized);
  if (exact.length) return exact;
  const terms = normalized.split(" ").filter(Boolean);
  return platforms.filter(platform => {
    const text = normalizeProductTerm(getPlatformSearchText(platform));
    return terms.every(term => text.includes(term));
  });
}
