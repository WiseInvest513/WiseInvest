export type PlatformReview = {
  checkedAt: string;
  scope: string;
  sources: { label: string; url: string }[];
};

// Editorial checks of specific claims only. An article date, a link to a
// signup form or a successful audit is never evidence of an official review.
export const platformReviews: Record<string, PlatformReview> = {
  schwab: {
    checkedAt: "2026-12-14",
    scope: "国际账户申请所需的税号、身份证件和住址证明",
    sources: [
      { label: "嘉信国际开户材料清单", url: "https://international.schwab.com/open-account-intro" },
    ],
  },
  firstrade: {
    checkedAt: "2026-12-14",
    scope: "期权交易权限须经第一证券审核批准",
    sources: [
      { label: "第一证券交易与期权权限说明", url: "https://www.firstrade.com/zh-CN/trading/pricing" },
    ],
  },
  fosun: {
    checkedAt: "2026-12-14",
    scope: "星财富 App 入口与港股、美股、ETF 交易范围",
    sources: [
      { label: "复星财富股票交易介绍", url: "https://www.fosunwealth.hk/zhCn/stock" },
    ],
  },
  tengda: {
    checkedAt: "2026-12-14",
    scope: "GigaMoney 支持的港股、美股市场与交易品种",
    sources: [
      { label: "腾达证券可交易市场与产品", url: "https://gigamoney.com/zh-HK/support/marketdataandtrading/markets-and-products" },
    ],
  },
  chief: {
    checkedAt: "2026-12-14",
    scope: "美股交易佣金、平台费与市场费用的区别",
    sources: [
      { label: "致富美股交易收费说明", url: "https://www.chiefgroup.com.hk/cn/securities/us-stock" },
    ],
  },
  bbae: {
    checkedAt: "2026-12-14",
    scope: "Redbridge Securities 提供个人证券经纪服务，Apex Clearing 负责清算和托管",
    sources: [
      { label: "BBAE 证券经纪与清算常见问题", url: "https://www.bbae.com/faq/" },
    ],
  },
  galaxy: {
    checkedAt: "2026-12-14",
    scope: "沪 A、深 A 证券账户可交易的股票和上市基金范围",
    sources: [
      { label: "银河证券投教入市锦囊", url: "https://edu.chinastock.com.cn/yhwz/tzzjy/tzzsk_rsjn" },
    ],
  },
  "usmart-sg": {
    checkedAt: "2026-12-14",
    scope: "盈立新加坡与香港主体的区分及新加坡证券公司的法定名称",
    sources: [
      { label: "盈立新加坡公司介绍", url: "https://www.usmart.sg/about" },
    ],
  },
  "hsbc-hk": {
    checkedAt: "2026-12-14",
    scope: "HSBC One 低额结存服务费适用的开户日期、证件及连续三个月平均全面理财总值",
    sources: [
      { label: "汇丰香港 HSBC One 账户说明", url: "https://www.hsbc.com.hk/zh-hk/accounts/products/one/" },
    ],
  },
  bochk: {
    checkedAt: "2026-12-14",
    scope: "内地访港旅客手机开户的在港要求及电子出入境记录",
    sources: [
      { label: "中银香港手机开户指南", url: "https://www.bochk.com/dam/more/accountopening/tc.html" },
    ],
  },
  "za-bank": {
    checkedAt: "2026-12-14",
    scope: "访港旅客开户时的所在地、身份证件及出入境证明要求",
    sources: [
      { label: "众安银行访港旅客开户资格", url: "https://bank.za.group/faqs/Individuals/Account_opening/Open_an_account_for_a_visitor_in_HongKong/66503e51b359be4a195230e8" },
    ],
  },
  welab: {
    checkedAt: "2026-12-14",
    scope: "香港本地转数快跨行收付款与手机号码、电邮登记",
    sources: [
      { label: "汇立银行转数快指南", url: "https://www.welab.bank/zh/feature/fps/" },
    ],
  },
  "antbank-macau": {
    checkedAt: "2026-12-14",
    scope: "澳门个人银行账户的身份文件及审核通过后启用服务的条件",
    sources: [
      { label: "蚂蚁银行（澳门）个人银行服务协议第 3 条", url: "https://publicdoc.antbank.mo/file/agreement/mo_protocal_personal_bank_service_agreement.html" },
    ],
  },
  "ccb-asia": {
    checkedAt: "2026-12-14",
    scope: "e 账户最终审核、转数快入账与非香港居民第三方转账限制",
    sources: [
      { label: "建行亚洲手机开户指南", url: "https://www.asia.ccb.com/hongkong_tc/personal/accounts/eaccount.html" },
    ],
  },
  paob: {
    checkedAt: "2026-12-14",
    scope: "个人账户条款与香港存款保障计划对存款、股票及基金的保障区别",
    sources: [
      { label: "PAObank 个人条款", url: "https://www.paob.com.hk/asset/pdf/Retail_TermsConditions_SC.pdf#page=12" },
      { label: "香港存款保障委员会保障范围", url: "https://www.dps.org.hk/sc/for-depositors/features-of-dps/" },
    ],
  },
  elebank: {
    checkedAt: "2026-12-14",
    scope: "大象银行 App 申请账户的证件要求和办理步骤",
    sources: [
      { label: "大象银行开户指南", url: "https://www.elebank.com/zh-cn/open-account.html" },
    ],
  },
  "antbank-hk": {
    checkedAt: "2026-12-14",
    scope: "香港版 App 的储蓄账户申请及转数快收付款功能",
    sources: [
      { label: "蚂蚁银行（香港）官方 App 说明", url: "https://apps.apple.com/hk/app/%E8%9E%9E%E8%9F%BB%E9%8A%80%E8%A1%8C-%E9%A6%99%E6%B8%AF/id1494094567" },
    ],
  },
  gate: {
    checkedAt: "2026-12-21",
    scope: "Gate 服务地区、现货订单记录、交易所与 Gate Card 的邀请关系及计奖区别",
    sources: [
      { label: "Gate 现货订单查询指南", url: "https://www.gate.com/help/guide/deposit_withdrawa/16559" },
      { label: "Gate Card 邀请规则", url: "https://www.gate.com/zh/help/gatecard/basics/100948/gate-card-referral-program" },
      { label: "受限地区说明", url: "https://www.gate.com/zh/help/guide/faq/40959/restricted-locations?category=guide" },
    ],
  },
  safepal: {
    checkedAt: "2026-12-14",
    scope: "SafePal 提供入口，Fiat24 提供账户和卡片服务",
    sources: [
      { label: "SafePal 服务条款第 3.6 节", url: "https://www.safepal.com/en/about/terms" },
    ],
  },
  "uu-wallet": {
    checkedAt: "2026-12-14",
    scope: "虚拟卡和实体卡的用途区别",
    sources: [
      { label: "UU Wallet 支付卡介绍", url: "https://www.uuwallet.com/" },
    ],
  },
  bit: {
    checkedAt: "2026-12-14",
    scope: "美股证券账户需单独开通与认证，支持稳定币转入",
    sources: [
      { label: "BIT 美股交易产品上线公告", url: "https://helpcenter.matrixport.com/zh-CN/articles/13558154-美股交易产品正式上线公告" },
    ],
  },
  stockcoin: {
    checkedAt: "2026-12-14",
    scope: "港股 IPO Earn 策略的份额确认、锁定与赎回",
    sources: [
      { label: "StockCoin IPO 策略说明", url: "https://stockcoin.ai/zh-cn/ipo/earn" },
    ],
  },
  biyapay: {
    checkedAt: "2026-12-14",
    scope: "跨境汇款、虚拟支付卡与港美股交易的产品范围",
    sources: [
      { label: "BiyaPay 产品介绍", url: "https://www.biyapay.com/en" },
    ],
  },
  "mp-card": {
    checkedAt: "2026-12-14",
    scope: "MP Pay 余额与各卡余额的区别及消费前的划转流程",
    sources: [
      { label: "MPCard 资金管理说明", url: "https://help.mp.net/en/articles/16392629-mpcard-fund-management-top-up-transfer-out-spend" },
    ],
  },
  kraken: {
    checkedAt: "2026-12-21",
    scope: "Kraken 与 Pro 账户、身份验证材料、标准现货费率、法币提现状态及 Pro 邀请入口",
    sources: [
      { label: "Kraken 各版本对照", url: "https://support.kraken.com/articles/14984895395092-which-kraken-platform-is-best-for-me-?mode=consumerapp" },
      { label: "身份验证材料", url: "https://support.kraken.com/articles/201352206-verification-level-requirements" },
      { label: "Kraken Pro 费率表", url: "https://www.kraken.com/pro/fees" },
      { label: "Kraken 存取款状态说明", url: "https://support.kraken.com/articles/360000382543-what-does-the-status-of-my-deposit-or-withdrawal-mean-?mode=consumerapp" },
      { label: "Kraken Pro 邀请流程", url: "https://support.kraken.com/articles/kraken-pro-app-referrals" },
    ],
  },
  "gate-card": {
    checkedAt: "2026-12-14",
    scope: "Gate 蓝卡与 AI 尊卡分别列出的充值费及非美元消费外汇费",
    sources: [
      { label: "Gate Card 费率与限额", url: "https://www.gate.com/zh/help/gatecard/gc7/100745/gate-card-fees-limits-blue-ai-card" },
    ],
  },
  bitget: {
    checkedAt: "2026-12-21",
    scope: "Bitget 服务地区、链上充值网络、统一交易账户升级条件和可用保证金",
    sources: [
      { label: "中国大陆地区服务公告", url: "https://www.bitget.com/asia/support/articles/4413139123353" },
      { label: "受限地区条款", url: "https://www.bitget.com/terms/legal/12560603875153" },
      { label: "链上充值说明", url: "https://www.bitget.com/support/articles/12560603811800" },
      { label: "Bitget 统一交易账户常见问题", url: "https://www.bitget.com/support/articles/12560603895768" },
    ],
  },
  bybit: {
    checkedAt: "2026-12-21",
    scope: "Bybit 全球站服务地区、普通推荐码与联盟码补填条件、统一交易账户可用余额",
    sources: [
      { label: "全球站受限地区", url: "https://www.bybit.com/en/help-center/article/Service-Restricted-Countries" },
      { label: "账户与普通推荐码", url: "https://www.bybit.com/en/help-center/article/FAQ-Account-Settings" },
      { label: "联盟码的登记与补填限制", url: "https://www.bybit.com/en/help-center/article/How-to-Add-and-Check-Registered-Affiliate-Code" },
      { label: "Bybit 统一交易账户资产说明", url: "https://www.bybit.com/en/help-center/article/Unified-Trading-Account-Asset-Page" },
    ],
  },
  okx: {
    checkedAt: "2026-12-21",
    scope: "欧易普通邀请任务、资金账户划转和未成交限价单对现货余额的占用",
    sources: [
      { label: "欧易现货资产可用性说明", url: "https://www.okx.com/zh-hans/help/why-cant-we-sell-spot-assets" },
      { label: "欧易普通邀请计划", url: "https://www.okx.com/help/what-is-okx-referral-program" },
    ],
  },
  ibkr: {
    checkedAt: "2026-12-14",
    scope: "电汇存款通知的作用及另行发起银行转账的要求",
    sources: [
      { label: "盈透证券香港入金说明", url: "https://www.interactivebrokers.com.hk/cn/index.php?f=4185" },
    ],
  },
  wise: {
    checkedAt: "2026-12-14",
    scope: "美元收款资料的地区限制、美国境内收款与国际汇款的资料区别",
    sources: [
      { label: "Wise 美元收款指南", url: "https://wise.com/zh-cn/help/articles/2827506/如何使用美元账户详细信息收款" },
    ],
  },
  "bybit-card": {
    checkedAt: "2026-12-14",
    scope: "Bybit 卡的结算币种、资金账户及加密货币扣款顺序",
    sources: [
      { label: "Bybit 卡介绍", url: "https://www.bybit.com/zh-TW/help-center/article/Introduction-to-Bybit-Card" },
    ],
  },
  ifast: {
    checkedAt: "2026-12-14",
    scope: "SEPA 欧元收款所需的 IBAN 与 SWIFT 国际汇款入账渠道",
    sources: [
      { label: "iFAST 欧元收款说明", url: "https://www.ifastgb.com/zh/article-details/375681" },
      { label: "iFAST 国际电汇收款说明", url: "https://www.ifastgb.com/en/personal-banking/article-details/330602" },
    ],
  },
  starryblu: {
    checkedAt: "2026-12-14",
    scope: "多币种支付功能与 OCBC 监管账户的用途",
    sources: [
      { label: "StarryBlu 产品介绍", url: "https://www.starryblu.com/zh" },
      { label: "StarryBlu 资金保障说明", url: "https://www.starryblu.com/zh/security" },
    ],
  },
  binance: {
    checkedAt: "2026-12-21",
    scope: "币安身份认证资料、现货手续费查询、交易所与自托管钱包的区别",
    sources: [
      { label: "币安个人身份认证说明", url: "https://www.binance.com/zh-CN/support/faq/detail/360027287111" },
      { label: "币安现货手续费查询", url: "https://www.binance.com/zh-CN/support/faq/detail/e85d6e703b874674840122196b89780a" },
      { label: "币安入门指南", url: "https://www.binance.com/zh-CN/academy/articles/binance-beginner-s-guide" },
      { label: "一文读懂币安钱包", url: "https://www.binance.com/zh-CN/academy/articles/what-is-binance-web3-wallet-and-how-does-it-work" },
    ],
  },
  "bitget-wallet-card": {
    checkedAt: "2026-12-14",
    scope: "中国大陆新用户申请钱包卡的限制及对现有用户的影响",
    sources: [
      { label: "Bitget Wallet 发卡公告", url: "https://web3.bitget.com/zh-CN/helpCenter/article/802" },
    ],
  },
  benpay: {
    checkedAt: "2026-12-14",
    scope: "Delta Card 在中国内地及香港的发卡限制",
    sources: [
      { label: "BenPay 各卡种发卡地区清单", url: "https://support.benpay.com/eng/docs/Does-BenPay-Card-have-country-and-regional-restrictions-Does-it-require-KYC" },
    ],
  },
  sgb: {
    checkedAt: "2026-12-14",
    scope: "Singapore Gulf Bank 的牌照所在地及监管机构",
    sources: [
      { label: "SGB 官方常见问题", url: "https://www.sgb.com/faq" },
    ],
  },
};

export function getPlatformReview(slug: string): PlatformReview | undefined {
  return Object.hasOwn(platformReviews, slug) ? platformReviews[slug] : undefined;
}
