import { getPlatform, type Platform } from "./platforms";

export type PlatformCollection = {
  slug: string;
  name: string;
  title: string;
  description: string;
  comparisons: { slug: string; focus: string; check: string }[];
  guides: { articleId: string; question: string; answer: string }[];
  related: string[];
};

// A collection is an edited comparison, not a search filter. One product can
// serve different purposes, so its comparison text belongs to this page.
export const platformCollections: PlatformCollection[] = [
  {
    slug: "crypto-exchanges",
    name: "加密货币交易所",
    title: "加密货币交易所对比｜注册、买币与出入金",
    description: "从一笔交易看币安、欧易、Bitget、Bybit、海妖和 Gate 的区别。第一次买币，先查所在地区能用哪些服务。已经持有数字资产，重点看转入网络、交易账户和提现路径。",
    comparisons: [
      { slug: "binance", focus: "首次现货买币", check: "用 BTC/USDT 成交记录核对买到的数量、成交均价和手续费。" },
      { slug: "okx", focus: "C2C 与现货订单", check: "把付款金额、收到的 USDT 和现货订单分开看，比较实际买入成本。" },
      { slug: "bitget", focus: "从其他交易所转入", check: "对照转出记录和 Bitget 充值记录，确认网络、到账数量及可用余额。" },
      { slug: "bybit", focus: "账户地区与入金资格", check: "先查本人所在地对应的服务实体，再确认账户可用的充值方式。" },
      { slug: "kraken", focus: "银行汇款与提现", check: "对照教程中的美元和欧元案例，查看本人账户支持的收款行、币种和费用。" },
      { slug: "gate", focus: "链上充值与交易", check: "用充值记录和现货成交单核对资金去向，申请 Gate Card 时另查卡片资格。" },
    ],
    guides: [
      { articleId: "crypto-buying-platforms", question: "第一次买币，先比较什么？", answer: "先查地区资格，再比较同一笔订单的付款方式和总费用。" },
      { articleId: "kraken-review", question: "海妖交易所和 Kraken Pro 要分别注册吗？", answer: "用同一套 Kraken 账号登录即可。普通版适合快速买卖，Pro 版可以查看订单簿、设置限价单和核对成交记录。" },
      { articleId: "bitget-vs-bybit-uta", question: "Bitget 与 Bybit 的统一交易账户（UTA）怎么对比？", answer: "用同一笔持仓分别看保证金模式、哪些资产能作抵押、折算后能用多少。再查挂单和借款，确认实际可转出金额。" },
      { articleId: "crypto-account-security", question: "换手机后还能登录吗？", answer: "存入资金前，检查验证器备份、通行密钥和账户恢复方式。" },
      { articleId: "crypto-selling-and-cashout", question: "卖出后，钱在哪个账户？", answer: "沿成交记录、平台法币余额和银行流水分三步查找。" },
    ],
    related: ["crypto-cards", "onchain-investing", "cross-border-payments"],
  },
  {
    slug: "us-brokers",
    name: "美资券商",
    title: "美资券商对比｜盈透、必贝、嘉信与第一证券",
    description: "准备开美股账户时，先确定用现金汇款，还是从原券商转入持仓。再对照盈透、必贝、嘉信和第一证券的开户教程，核对申请材料、资金路径和交易权限。",
    comparisons: [
      { slug: "ibkr", focus: "美元与欧元汇款", check: "按币种分别查看存款通知和银行收款资料，保留汇款回单核对到账。" },
      { slug: "bbae", focus: "电汇与转仓", check: "先分清 BBAE、Redbridge 和 Apex 的分工，再查可转入的持仓和办理条件。" },
      { slug: "schwab", focus: "国际账户申请", check: "核对护照、住址证明和税务表格上的身份信息，区分证券账户和银行服务。" },
      { slug: "firstrade", focus: "从申请到首次委托", check: "开户获批后，逐项确认交易权限、资金可用状态和订单状态。" },
    ],
    guides: [
      { articleId: "bbae-schwab-ibkr-comparison", question: "哪家更适合自己的交易习惯？", answer: "用相同的订单规模和出入金次数比较交易与转账成本。" },
      { articleId: "bank-broker-funding-details", question: "汇款附言怎么填？", answer: "对照券商给出的收款资料，逐项检查姓名、账户号和附言。" },
      { articleId: "us-stock-first-order", question: "提交订单后，股票买到了吗？", answer: "用一笔限价单读懂报价、交易时段和成交状态。" },
    ],
    related: ["hk-brokers", "cross-border-payments", "onchain-investing"],
  },
  {
    slug: "hk-brokers",
    name: "港资券商",
    title: "港资券商对比｜致富、复星与腾达证券",
    description: "比较港股账户，可以拿自己常下的一笔订单试算佣金、平台费和第三方费用。再看手上的银行账户能用哪种方式入金，以及转账后到哪里查可用资金。",
    comparisons: [
      { slug: "chief", focus: "小额订单成本", check: "用相同的成交金额试算最低收费，再把平台费和第三方费用加进去。" },
      { slug: "fosun", focus: "账户权限与银行入金", check: "在星财富核对所需权限，按银行分别查看众安 eDDA 和 iFAST 汇款步骤。" },
      { slug: "tengda", focus: "入账记录与活动条件", check: "对照 GigaMoney 的到账记录，分别核实净入金、留存期限和奖励条件。" },
    ],
    guides: [
      { articleId: "hk-sg-broker-comparison", question: "免佣后还要付哪些费用？", answer: "对照同一笔交易，区分公开费率、渠道优惠和第三方费用。" },
      { articleId: "ifas-fuxing", question: "eDDA 和汇款怎么选？", answer: "用复星入金案例比较授权扣款和主动汇款的操作及到账记录。" },
      { articleId: "bank-fx-transfer-cost", question: "怎么比较换汇成本？", answer: "从同一笔本金出发，比较换汇价差、汇款费用和实际到账金额。" },
    ],
    related: ["hong-kong-banks", "us-brokers", "cross-border-payments"],
  },
  {
    slug: "hong-kong-banks",
    name: "香港银行",
    title: "香港银行开户对比｜港卡、数字银行与转账",
    description: "选香港银行，先想好账户拿来收款、日常消费还是给券商入金。以下按各家教程整理开户材料、账户启用和转账要点，方便出发前准备，开户后逐项检查。",
    comparisons: [
      { slug: "hsbc-hk", focus: "HSBC One 月费", check: "按本人开户时间和账户类别查结存要求，再估算日常余额对应的费用。" },
      { slug: "bochk", focus: "访港开户与手机银行", check: "准备证件和入境记录，开户后完成手机银行启用与保安设置。" },
      { slug: "ccb-asia", focus: "e 账户启用", check: "分清建行亚洲和内地建行的账户，确认 e 账户启用状态后再查转账限制。" },
      { slug: "za-bank", focus: "转数快与 ZA Card", check: "按用途分别查看 FPS 转账、卡片消费和证券入金的开通步骤。" },
      { slug: "elebank", focus: "原天星银行申请记录", check: "对照旧版截图和当前 App，确认银行名称、补件通知及收款资料。" },
      { slug: "antbank-hk", focus: "香港版 App 身份核验", check: "先确认进入香港账户申请页，再核对证件、本人验证和审核进度。" },
      { slug: "welab", focus: "FPS 转账", check: "账户启用后，先查收款人资料和转账限额，再核对转数快交易记录。" },
      { slug: "paob", focus: "银行与投资服务", check: "分别确认银行账户审核结果和投资服务申请进度，按需完成相关问卷。" },
    ],
    guides: [
      { articleId: "hk-bank-comparison", question: "第一次办港卡，怎么缩小范围？", answer: "按收款、消费和转账需求，比较汇丰、中银和众安的使用场景。" },
      { articleId: "bank-account-preparation", question: "出发前带哪些材料？", answer: "先整理身份证件和住址资料，再按申请用途核实是否需要补充文件。" },
      { articleId: "jianzheng", question: "见证开户适合自己吗？", answer: "比较申请地点、见证机构和目标账户各自的办理条件。" },
    ],
    related: ["cross-border-payments", "hk-brokers", "us-brokers"],
  },
  {
    slug: "crypto-cards",
    name: "虚拟 U 卡",
    title: "虚拟 U 卡对比｜申请资格、消费费用与支付绑定",
    description: "用卡订阅、线下支付和跨币种消费，关注的费用各不相同。先确认所在地区和具体卡种是否开放申请，再按常用的消费金额比较充值、兑换和扣款记录。部分教程保留历史申请示例。",
    comparisons: [
      { slug: "safepal", focus: "钱包与卡片余额", check: "分别检查 SafePal 钱包、Fiat24 账户和卡片的启用状态，找到可消费余额。" },
      { slug: "bitget-wallet-card", focus: "申请与持卡资格", check: "新用户先读教程中有关中国大陆地区暂停申请的通知。持卡人可对照充值和消费记录。" },
      { slug: "gate-card", focus: "外币账单核算", check: "按卡种对照人民币订单、美元扣款和单独列出的手续费，计算实际支出。" },
      { slug: "bybit-card", focus: "扣款顺序与返现", check: "按所在地区的卡版本查资金账户、支付币种顺序和奖励门槛。" },
      { slug: "mp-card", focus: "绑定移动支付", check: "分清 MP Pay 余额和卡片状态，再看 Apple Pay、支付宝与微信的绑定要求。" },
      { slug: "uu-wallet", focus: "消费费用与返现", check: "对照订单和扣款明细算出本次支出，单独查看返现是否已经入账。" },
      { slug: "benpay", focus: "订阅前的可用余额", check: "先查地区限制，再从充值金额中扣除开卡费、月费和保证金等占用。" },
    ],
    guides: [
      { articleId: "ucard-comparison", question: "小额和大额消费哪张卡省钱？", answer: "用 20 美元和 200 美元两笔订单，比较固定费用和按比例收取的费用。" },
      { articleId: "Gate-vcard", question: "Gate 卡和 Gate U 卡指的是同一种产品吗？", answer: "两种叫法通常都指 Gate Card。查费用前要先认清卡种，例如蓝卡和 AI 尊卡的非美元消费费率就有区别。教程里有一笔人民币消费的美元账单可供对照。" },
      { articleId: "ucard-subscribe-chatgpt", question: "订阅付款前要检查什么？", answer: "以 ChatGPT 为例，检查服务地区、卡片可用余额和付款结果。" },
      { articleId: "starryblu-is-ucard", question: "StarryBlu 也属于 U 卡吗？", answer: "从资金来源、账户币种和实际消费路径，对照多币种支付账户与 U 卡。" },
    ],
    related: ["cross-border-payments", "crypto-exchanges", "hong-kong-banks"],
  },
  {
    slug: "cross-border-payments",
    name: "跨境支付",
    title: "跨境支付账户对比｜Wise、StarryBlu、iFAST 与 BiyaPay",
    description: "收一笔外币、给本人账户汇款、用卡消费，要查的资料各有不同。把收款币种、账户持有人、换汇报价和最终到账金额放在一起看，更容易选出符合用途的账户。",
    comparisons: [
      { slug: "wise", focus: "多币种收款与换汇", check: "先选目标币种，查看本人能否取得收款资料，再比较换汇后实际可汇出的金额。" },
      { slug: "starryblu", focus: "跨境转账与卡片消费", check: "转账看收款人和对方到账金额，用卡看扣款币种、卡片状态与可用余额。" },
      { slug: "ifast", focus: "银行账户与同名汇款", check: "按 iFAST Global Bank 的收款资料核对姓名、汇款币种和附言，保留银行回单。" },
      { slug: "biyapay", focus: "虚拟卡与资金汇出", check: "先看钱在哪个账户，再分别查看卡片扣款、汇款收款人和可转出金额。" },
    ],
    guides: [
      { articleId: "starryblu-vs-wise", question: "Wise 和 StarryBlu 怎么选？", answer: "按收外币、换汇转账或日常刷卡的用途，逐项比较所需功能。" },
      { articleId: "bank-fx-transfer-cost", question: "如何对比两份转账报价？", answer: "固定汇出本金和目标币种，比较扣除各项费用后的净到账金额。" },
      { articleId: "bank-broker-funding-details", question: "汇给券商前还要确认什么？", answer: "先查券商是否接受该来源，再核实同名要求和汇款附言。" },
    ],
    related: ["hong-kong-banks", "crypto-cards", "us-brokers"],
  },
  {
    slug: "onchain-investing",
    name: "链上投资",
    title: "链上投资平台对比｜BIT、BiyaPay 与 StockCoin",
    description: "看到美股代码或港股新股名称时，先找订单上的产品全名和签约主体。再查转入的钱怎么进入交易账户、持仓记录在哪里，以及卖出或赎回后资金回到哪里。",
    comparisons: [
      { slug: "bit", focus: "钱包余额与美股账户", check: "分别查钱包到账记录和证券账户购买力，并在交易前核对托管与清算安排。" },
      { slug: "biyapay", focus: "股票交易与支付服务", check: "对照股票订单和支付账户明细，核实各自的服务主体、可用资金和转出限制。" },
      { slug: "stockcoin", focus: "港股申购与 IPO Earn", check: "先看下单的是哪项产品，再分别查看配售记录或锁定、赎回和损益分配条款。" },
    ],
    guides: [
      { articleId: "tokenized-us-stocks", question: "同一个股票代码，持有的是什么？", answer: "从股东权利、分红和交易时段理解代币化美股与证券持仓的差别。" },
      { articleId: "bit-comparison", question: "BIT 和传统券商有哪些区别？", answer: "按账户权益、清算托管和交易成本，对照三类账户的差异。" },
      { articleId: "crypto-transfer-basics", question: "怎样确认链上转账已到账？", answer: "对照网络和收款地址，分别查看链上确认与接收平台入账记录。" },
    ],
    related: ["us-brokers", "hk-brokers", "crypto-exchanges"],
  },
];

export function getPlatformCollection(slug: string) {
  return platformCollections.find(collection => collection.slug === slug);
}

// A guide can help choose a category without being a tutorial for each brand.
export function getCollectionsForGuide(articleId: string) {
  return platformCollections.filter(c => c.guides.some(guide => guide.articleId === articleId));
}

export function getCollectionPlatforms(collection: PlatformCollection): Platform[] {
  return collection.comparisons.map(({ slug }) => {
    const product = getPlatform(slug);
    if (!product) throw new Error(`Unknown platform ${slug} in ${collection.slug}`);
    return product;
  });
}
