import type { FundRouteId } from "@/lib/fund-flow-menu";

const logo = (file: string) => `/images/capital-flow/${file}.jpeg`;
const bank = (name: string, caption: string, icon?: string) => ({ name, caption, icon });
export const products = {
  mainland: bank("内地银行", "人民币汇款"),
  hsbc: bank("汇丰香港", "香港银行账户"),
  bochk: bank("中银香港", "港元收款", logo("bochk")),
  za: bank("众安银行", "ZA Bank", logo("za-bank")),
  cib: bank("兴业银行", "银行汇款", logo("cib")),
  ccb: bank("建设银行", "欧元收款", logo("ccb")),
  wise: bank("Wise", "多币种账户", logo("wise")),
  ifast: bank("iFAST", "Global Bank", logo("ifast")),
  starry: bank("StarryBlu", "港元余额", logo("starryblu")),
  wx: bank("微信支付", "已绑定银行卡", logo("wechat")),
  ali: bank("支付宝", "本人收款记录", logo("alipay")),
  family: bank("生活费入账", "核对收款人和币种"),
  shop: bank("商户扣款", "核对账单与汇率"),
  wallet: bank("个人钱包", "链上资产"),
  kraken: bank("Kraken 海妖", "交易所账户", "/images/registration/kraken.webp"),
  binance: bank("币安", "Binance", logo("binance")),
  okx: bank("欧易", "OKX", logo("okx")),
  bitget: bank("Bitget", "交易所账户", logo("bitget")),
  stocks: bank("StockCoin", "申购入口", logo("stockcoin")),
  bit: bank("BIT", "资金账户", logo("bit")),
  biya: bank("BiyaPay", "平台账户", logo("biyapay")),
  spot: bank("加密现货", "成交与持仓"),
  order: bank("成交记录", "数量与手续费"),
  receivedUSD: bank("美元入账", "查银行流水"),
  receivedEUR: bank("欧元入账", "查银行流水"),
  safe: bank("SafePal", "自托管钱包", logo("safepal")),
  fiat: bank("Fiat24", "独立欧元账户"),
  cny: bank("人民币余额", "结汇到账"),
  ibkr: bank("盈透证券", "IBKR", logo("ibkr")),
  bbae: bank("BBAE", "美元账户", "/images/registration/bbae.jpg"),
  schwab: bank("嘉信理财", "Schwab", logo("schwab")),
  fosun: bank("复星证券", "港资券商", logo("fosun")),
  tengda: bank("腾达证券", "港资券商", logo("tengda")),
  buying: bank("可交易余额", "核对实际购买力"),
  deposit: bank("入金记录", "币种与入账金额"),
  wire: bank("银行电汇", "收款行与附言"),
  edda: bank("eDDA 授权", "授权后申请扣款"),
  tender: bank("申购记录", "冻结与退款"),
  securities: bank("证券账户", "划转后核对余额"),
  usable: bank("现货可用", "按账户核对"),
} as const;

export type ProductId = keyof typeof products;
export const evidence = {
  record: "实操记录",
  official: "机构说明",
  guide: "步骤示例",
  pending: "待核实",
  blocked: "不支持",
};
export type Evidence = keyof typeof evidence;
export type Segment = {
  from: ProductId; to: ProductId; method: string; kind: Evidence;
  detail: string; article: string; source?: readonly [string, string];
};
export type Journey = {
  title: string; scope: string;
  columns: [string, Partial<Record<ProductId, number>>][];
  legs: Segment[];
};
const connect = ["香港金管局 · 跨境支付通", "https://www.hkma.gov.hk/gb_chi/smart-consumers/payment-connect/"] as const;
const ifast = ["iFAST · 加密平台收付款政策", "https://www.ifastgb.com/en/home/help/faq/personal?categoryGroupId=199&categoryId=417&questionId=1662"] as const;
const equity = ["外汇局 · 个人购汇用途", "https://www.safe.gov.cn/safe/2016/1231/6748.html"] as const;
export const cryptoNotice = "https://www.csrc.gov.cn/csrc/c100028/c7614318/content.shtml";
const leg = (from: ProductId, to: ProductId, method: string, kind: Evidence, detail: string, article: string, source?: Segment["source"]): Segment =>
  ({ from, to, method, kind, detail, article, source });
const living = leg("mainland", "hsbc", "生活费", "official", "内地身份证持有人可向参与银行查询南向跨境支付通。先确认真实生活用途、收款人和银行支持范围。到港后这笔生活汇款到此为止，不能据此推导投资路径。", "huifeng-register", connect);
const fiatToIbkr = leg("fiat", "ibkr", "347 EUR", "record", "另一笔独立的欧元汇款。教程图 7 记录了盈透收到 347 欧元并显示可用于交易。核对付款主体、附言和入账币种，历史记录不能替代本次收款指令。", "safepal-za-ibkr-funding");
const toBuying = leg("ibkr", "buying", "查可用", "record", "教程分别记录了 347 欧元和 50 美元两笔款项可用于交易的日期。入账、可交易和可提现是不同状态，需要分别查账户记录。", "safepal-za-ibkr-funding");

// Explicit, directed examples. Column proximity and reverse directions convey no permission.
export const journeys: Record<FundRouteId, Journey> = {
  kraken: {
    title: "汇丰香港能转到海妖吗？",
    scope: "汇丰汇出与海妖到账未能配对。内地生活汇款到港即止，图中加密案例仅供符合所在地规定的读者核对历史记录。",
    columns: [
      ["资金起点", { mainland: 0, wallet: 1 }],
      ["转出账户", { hsbc: 0, binance: 1, wise: 2 }],
      ["交易平台", { kraken: 1 }],
      ["资产去向", { spot: 0, za: 1, ifast: 2 }],
      ["核对结果", { order: 0, receivedUSD: 1, receivedEUR: 2 }],
    ],
    legs: [
      leg("hsbc", "kraken", "待核实", "pending", "海妖教程图 12 展示了平台的收款资料，缺少汇丰香港同一笔汇出回单和海妖入账记录。还需双方确认地区、账户资格与汇款用途。不能把这两段连成内地资金买币路线。", "kraken-guide", ["Kraken · 美元入金说明", "https://support.kraken.com/articles/usd-funding-guide"]),
      living,
      leg("wallet", "binance", "链上充值", "guide", "这是独立的链上充值示例。发送端记录与接收端充值明细要能匹配同一笔交易哈希；下一段的 500 USDT 来自另一份记录。", "binance-first-deposit"),
      leg("binance", "kraken", "USDT", "record", "海妖教程图 10 记录了一次 500 USDT 转出，扣除当时的 0.3 USDT 网络手续费，海妖实收 499.7 USDT。这笔记录没有经过汇丰。", "kraken-guide"),
      leg("wise", "kraken", "不支持", "blocked", "Wise 明确禁止从账户向加密交易所汇款购买加密货币。银行卡消费、券商关联与账户汇款各有规则，不能互相套用。", "wise-register", ["Wise · 加密货币政策", "https://wise.com/help/articles/2v3OMcg97Z7gObSifJbjsu/understanding-wises-position-on-cryptocurrency"]),
      leg("kraken", "spot", "现货", "guide", "现货交易是交易所内的资产变化。先区分现金和加密资产余额，再核对交易对和订单状态。图中没有把历史入金当作一笔买入成交。", "kraken-guide"),
      leg("spot", "order", "查成交", "guide", "挂单后先看实际成交数量、成交均价和手续费。部分成交时，剩余委托可能仍占用余额。", "crypto-first-spot-trade"),
      leg("kraken", "za", "SWIFT", "guide", "图 14 只对照了美元提现和众安收款资料。是否接受该付款主体、美元通道是否可用，都需双方另行确认。", "kraken-bank-withdrawal"),
      leg("za", "receivedUSD", "查流水", "pending", "没有与这次预览配对的众安美元实收流水。平台显示已发送，也不能确定银行实收金额或中间行扣费。", "kraken-bank-withdrawal"),
      leg("kraken", "ifast", "SEPA", "guide", "图 15 对照欧元提现预览和 iFAST 本人 IBAN。iFAST 对加密平台的来款主体有监管资格要求，同时禁止向加密平台汇出。", "kraken-bank-withdrawal", ifast),
      leg("ifast", "receivedEUR", "查流水", "pending", "站内例子停在预览。要用本人欧元入账明细核对实际付款方、日期和净额，不能将平台预计金额记作银行实收。", "kraken-bank-withdrawal", ifast),
    ],
  },
  banks: {
    title: "从内地汇款到港卡收款，再看日常支付",
    scope: "生活汇款、绑卡消费与同名收款各有条件。以下是几笔不同的记录，不能把生活购汇转作投资。",
    columns: [
      ["汇款银行", { mainland: 0.5, cib: 2.5 }],
      ["香港账户", { hsbc: 0, bochk: 1, za: 2 }],
      ["支付与收款", { family: 0.5, wx: 1.65, starry: 2.8 }],
      ["账单记录", { shop: 1.65, ali: 2.8 }],
    ],
    legs: [
      living,
      leg("mainland", "bochk", "支付通", "official", "内地往香港的南向支付与香港往内地的北向支付，付款人身份要求不同。请按参与银行的实际收款方式核对姓名与账户。", "zhongying-register", connect),
      leg("hsbc", "family", "港元", "guide", "让收款人核对汇丰账户的入账日期、港元金额和汇款人。汇出截图只说明付款侧状态。", "bank-fx-transfer-cost"),
      leg("bochk", "family", "港元", "guide", "对照中银香港的收款记录，检查实收币种、金额和付款参考编号。回程须另外核对身份与用途。", "hk-bank-home-remittance", connect),
      leg("za", "wx", "绑卡", "guide", "站内众安文章另有微信消费案例。绑定银行卡只代表添加了支付方式，付款时还要看商户是否接受该卡。", "zhongan-intro"),
      leg("wx", "shop", "消费", "guide", "在微信账单查看这次实际选择的卡，再和银行扣款金额、币种及费用逐一比对。", "zhongan-intro"),
      leg("za", "starry", "FPS", "record", "StarryBlu 教程图 15 记录了从本人众安账户经 FPS 充值。核对收款户名、FPS 标识及平台入账明细。", "StarryBlu-vcard"),
      leg("cib", "starry", "跨境汇款", "record", "站内记录了兴业银行汇款的另一组操作。币种、账户与收款行资料要按本次单据核对，历史耗时不代表当前时效。", "StarryBlu-vcard"),
      leg("starry", "ali", "同名收款", "record", "教程图 18 有一笔 500 港币转出、本人支付宝收到 432.4 元的记录。属于单次兑换与到账示例，不能据此推算本次费率。", "StarryBlu-vcard"),
    ],
  },
  broker: {
    title: "从港卡或 Wise 到美资券商",
    scope: "仅讨论符合用途要求的境外资金。入金通知、银行扣款、券商入账和可交易余额需要分别确认。",
    columns: [
      ["转出账户", { hsbc: 0, za: 1, wise: 2, ifast: 3 }],
      ["券商账户", { bbae: 0.5, ibkr: 1.7, schwab: 3 }],
      ["结果核对", { deposit: 0.5, buying: 1.7 }],
    ],
    legs: [
      leg("hsbc", "bbae", "美元电汇", "guide", "图 13 展示汇丰电汇资料。用 BBAE 账户最新指令逐项核对收款行、账号和附言，保存电汇参考号。", "BBAE", equity),
      leg("za", "bbae", "电汇", "guide", "BBAE 教程图 12 演示了众安的电汇填写。要按自己账户的最新指令核对收款行、账号和附言，示例没有证明你的款项已经到账。", "BBAE"),
      leg("bbae", "deposit", "查入金", "guide", "将银行汇出回单与 BBAE 的入金记录对照，注意银行扣款与券商记账的时间差。", "BBAE"),
      leg("za", "ibkr", "50 USD", "record", "教程记录了从众安美元余额转出 50 美元，并在盈透确认资金可用。银行备注应与当次券商参考信息匹配。", "safepal-za-ibkr-funding"),
      leg("wise", "ibkr", "关联授权", "official", "盈透官方列有 Wise 银行转账与 Wise 余额转入两类入口。先在本人入金页核实可用方式、币种与授权，再查实际费用。", "bank-broker-funding-details", ["IBKR · Wise 入金和提款", "https://www.interactivebrokers.com/support/faq/content/deposit-withdraw-funds-via-wise-418894543"]),
      toBuying,
      leg("ifast", "ibkr", "待核实", "pending", "盈透提供电汇指令，但仍要向 iFAST 核实实际付款币种、用途和收款主体。Wise 的官方集成并不涵盖这两个账户。", "bank-broker-funding-details"),
      leg("ifast", "schwab", "待核实", "pending", "尚缺 iFAST 汇出和嘉信识别同名来款的配对凭据，需要确认转汇附言（FFC）能否完整传递，不能照搬盈透的附言。", "bank-broker-funding-details"),
    ],
  },
  hk: {
    title: "港资券商的授权扣款与银行汇款",
    scope: "众安 eDDA 与 iFAST 汇款是两种方式。授权成功后要另查扣款，银行汇出后要另查券商入账。",
    columns: [
      ["银行账户", { za: 0, ifast: 2 }],
      ["入金方式", { edda: 0, wire: 2 }],
      ["券商账户", { tengda: 0, fosun: 2 }],
      ["资金状态", { deposit: 1 }],
    ],
    legs: [
      leg("za", "edda", "绑定账户", "guide", "先在本人券商账户核对扣款银行和户名，再查众安授权状态。授权只是允许扣款，还需核对实际扣款请求。", "ifas-fuxing"),
      leg("edda", "tengda", "申请扣款", "guide", "腾达教程展示了众安授权及扣款流程。先查这次申请的金额与处理状态，别把网银上传凭证的步骤套到 eDDA。", "tengda-broker"),
      leg("edda", "fosun", "申请扣款", "guide", "复星教程演示了绑定众安、申请扣款及查看记录。不同券商的授权需要分别办理。", "ifas-fuxing"),
      leg("ifast", "wire", "国际汇款", "guide", "复星案例中，先获取当次收款资料和附言，再核对 iFAST 的币种与费用。不要用其他券商的收款方资料。", "ifas-fuxing"),
      leg("wire", "fosun", "港元汇款", "guide", "用银行回单核对申请金额、附言和参考编号。按复星对应页面提交入金通知，再查处理状态。", "ifas-fuxing"),
      leg("tengda", "deposit", "查入金", "guide", "核对腾达入金明细、到账币种和可用资金。若授权已生效却未扣款，回查是否提交了扣款申请。", "tengda-broker"),
      leg("fosun", "deposit", "查入金", "guide", "把复星入金记录和银行回单逐项匹配。若金额有差异，先查换汇与中间行扣费，不重复汇款。", "ifas-fuxing"),
    ],
  },
  exchange: {
    title: "交易所转出以后，资产记在哪个账户？",
    scope: "仅对照适用地区的历史界面。链上到账、证券划转和申购是不同动作；接收地址与网络须逐笔核对。",
    columns: [
      ["转出平台", { binance: 0.5, okx: 2.5 }],
      ["接收平台", { bit: 0, stocks: 1, bitget: 2, biya: 3 }],
      ["继续核对", { securities: 0, tender: 1, usable: 2, za: 3 }],
    ],
    legs: [
      leg("binance", "bit", "USDT", "guide", "BIT 教程对照了币安发送页与 BIT 的 USDT 收款资料。链上记录只能核对钱包收款，证券账户需要独立获批。", "bit-account-guide"),
      leg("bit", "securities", "内部划转", "guide", "对照资金账户转出与证券账户转入，再查可用余额。钱包资产并不自动变成证券购买力。", "bit-account-guide"),
      leg("binance", "stocks", "链上转入", "guide", "StockCoin 旧图展示过币安转入的场景。先核对所在地区、服务主体及资产性质，旧图不代表现有产品仍然开放。", "StockCoin"),
      leg("stocks", "tender", "查申购", "guide", "区分直接申购与策略产品份额，分别查看冻结、确认、退出与退款规则。", "StockCoin"),
      leg("okx", "bitget", "提币预览", "guide", "原图停在欧易提币预览，没有提交后的交易哈希。另一组币安转入的总资产截图不能用来证明这笔到账。", "okx-to-bitget-usdt"),
      leg("bitget", "usable", "查可用", "guide", "即便已入账，资金账户和交易账户的可用余额也可能不同。先核对币种和入账账户，再查是否有冻结或未成交委托。", "bitget-bybit-uta-balances"),
      leg("okx", "biya", "USDT", "guide", "BiyaPay 教程图 28–30 对照了欧易和平台的链上收款步骤。链上转入与银行收款须分别核对。", "biyapay"),
      leg("biya", "za", "待核实", "pending", "图 53 只演示了添加众安收款账户，没有配对的银行入账凭据。添加账户不代表银行接受这笔来款。", "biyapay"),
    ],
  },
  wallet: {
    title: "SafePal 与 Fiat24 的两笔资金记录",
    scope: "40 欧元到建行与 347 欧元到盈透是两笔独立历史案例。请先核实所在地、通道状态及收款机构要求。",
    columns: [
      ["转出平台", { binance: 0.8 }],
      ["个人钱包", { safe: 0.8 }],
      ["欧元账户", { fiat: 0.8 }],
      ["收款机构", { ccb: 0, ibkr: 1.6 }],
      ["最终记录", { cny: 0, buying: 1.6 }],
    ],
    legs: [
      leg("binance", "safe", "USDC", "record", "建行案例的历史图 2 展示了币安 USDC 提现。钱包入账需另查网络、交易哈希与实际收到的数量。", "safepal-bank-remittance"),
      leg("safe", "fiat", "兑换", "record", "钱包里的 USDC 与 Fiat24 的欧元余额分开记账。历史演示中，对照充值时的实际扣币、费用与欧元入账。", "safepal-bank-remittance"),
      leg("fiat", "ccb", "40 EUR", "record", "2025 年 12 月的案例有 40 欧元汇出凭证和建行等额收款记录。是否仍能受理、资金来源证明及银行审核条件均需另行确认。", "safepal-bank-remittance"),
      leg("ccb", "cny", "结汇", "record", "这笔 40 欧元在建行结汇后实收 329.81 元。核对结汇成交单及人民币流水，历史汇率和费用不适用于新交易。", "safepal-bank-remittance"),
      fiatToIbkr,
      toBuying,
    ],
  },
};
