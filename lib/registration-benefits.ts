import { registrationChannels } from "./registration-channels";
import type { WealthTerm } from "./wealth";

export type RegistrationBenefits = {
  kind?: "invitation";
  updatedAt?: string;
  rebate?: string;
  highlightValue?: string;
  sourceLabel?: string;
  sourceHref?: string;
  summaryText?: string;
  title: string;
  period?: string;
  items: { value: string; label: string; condition: string }[];
  note?: string;
  detailsHref?: string;
};

// User-confirmed presentation for invitations without a specified reward.
// This is invitation copy, not evidence of a discount or cash reward.
export const exclusiveInvitationBenefits: RegistrationBenefits = {
  kind: "invitation",
  title: "独家福利",
  items: [{ value: "", label: "专属邀请入口", condition: "注册并绑定邀请关系，关注平台活动与权益更新。" }],
};

// Extracted from the current tutorials. Keep the reward's basis and conditions;
// a purchase discount, fee refund or voucher is not a trading commission rebate.
export const articleRegistrationBenefits: Record<string, RegistrationBenefits> = {
  // User-confirmed account referral terms and checkout examples, 2026-11-21.
  BeeSIM: {
    title: "商城推荐优惠",
    summaryText: "注册绑定推荐码，eSIM 流量套餐统一减免 10%",
    items: [
      { value: "10%", label: "eSIM 流量套餐减免", condition: "注册时填写推荐码 7ARAN2JJ，绑定后后续购买 eSIM 流量套餐统一享九折。" },
      { value: "$3", label: "单张工具卡减免示例", condition: "BeeSIM Pro 单卡活动码示例为 19.90 美元减至 16.90 美元；不代表每份 eSIM 都减 3 美元。" },
    ],
    note: "结算时核对推荐码、优惠与合计金额；不同商品折扣分别计算，不默认与其他活动叠加。",
  },
  // Author-provided Kraken channel terms, 2026-11-20; higher tiers require contact and activation.
  "Kraken 海妖": {
    title: "Wise 专属返佣与奖励",
    summaryText: "默认 20% 返佣，联系 Wise 升级至 40%",
    items: [
      { value: "20%", label: "默认交易返佣", condition: "注册时填写 htsqfhfq，绑定 Wise 邀请关系。" },
      { value: "40%", label: "联系升级返佣", condition: "注册后将 UID 私信 Wise，完成标记并开通升级。" },
      { value: "10 USDC", label: "邀请现金奖励", condition: "填写邀请码注册，充值 100 USDC 并完成 100 USDC 交易。" },
      { value: "50%", label: "推广合作比例", condition: "联系 Wise 开通推广合作，可分配 20% 或 30% 给受邀用户。" },
    ],
    note: "40% 升级与 50% 推广合作均需联系开通，不是注册后自动叠加。",
  },
  // Updated from the user's explicit channel confirmation on 2026-11-05.
  Predict: {
    title: "交易手续费减免",
    items: [{ value: "10%", label: "交易费折扣", condition: "通过邀请链接注册并填写 05JQU，可享交易手续费减免。" }],
  },
  GamsGo: exclusiveInvitationBenefits,
  SGB: exclusiveInvitationBenefits,
  Wise: exclusiveInvitationBenefits,
  "汇立银行": exclusiveInvitationBenefits,
  "盈透证券": {
    title: "开户支持",
    items: [{ value: "快速通过", label: "协助完成开户审核", condition: "提交完整资料；审核结果与处理时间由券商决定。" }],
  },
  // 2026-07 campaign figures are historical samples in the tutorial; card no longer treats them as current.
  "腾达证券": exclusiveInvitationBenefits,
  "致富证券": {
    title: "Wise 开户权益", summaryText: "入金等值 1 万港币，解锁美股免佣",
    items: [{ value: "免佣", label: "美股交易", condition: `填写 ${registrationChannels.chief.code}，入金等值 HK$10,000；平台费与其他费用另计。` }],
  },
  "复星证券": {
    title: "Wise 开户权益", summaryText: "入金等值 1 万港币，解锁免佣",
    items: [{ value: "免佣", label: "入金达标解锁", condition: "填写 AGVPK3，入金等值 HK$10,000；平台费与其他费用另计。" }],
  },
  BBAE: exclusiveInvitationBenefits,
  BIT: exclusiveInvitationBenefits,
  "银河证券": { title: "Wise 开户权益", summaryText: "入金 1.5 万元并留存 2 个月，ETF / LOF 可申请永久免五", items: [{ value: "ETF 免五", label: "渠道开户权益", condition: "通过对应开户指引办理，入金 1.5 万元并留存 2 个月后申请；适用 ETF / LOF，股票及其他费用分别计算。" }] },
  // March 2026 deposit-gift tiers are historical samples; card uses exclusive invitation copy.
  "蚂蚁银行澳门": exclusiveInvitationBenefits,
  // Original article excerpts retained in docs/reviews/article-referral-review.json.
  // Restored at the user's request to display the article's stated figures.
  StableStock: {
    title: "邀请返现",
    items: [{ value: "20%", label: "原文返现比例", condition: "填写 WISE666 注册；返还基数、适用交易与领取方式待补充。" }],
    note: "原文未说明返还基数，不代表交易本金返还 20%。",
  },
  StockCoin: {
    title: "邀请交易返佣",
    items: [{ value: "35%", label: "现货与合约返佣", condition: "使用 OQTACJ 注册；返佣有效期及适用地区待补充。" }],
  },
  // content/articles/OnChain/Biyapay/stablestock.md:69–71
  BiyaPay: {
    title: "邀请专属福利",
    items: [
      { value: "10U", label: "入金返现", condition: "通过邀请码注册，30 日内完成入金。" },
      { value: "2U", label: "交易奖励", condition: "注册一周内首次入金，三个月内完成两笔美股整股交易。" },
      { value: "8 折", label: "美港股交易费用", condition: "完成首笔美股或港股交易后，享美股交易费及港股佣金优惠。" },
    ],
  },
  // content/articles/vcard/Bybit/bybit.md:30,69,89
  "Bybit Card": {
    title: "消费返现",
    items: [{ value: "10%", label: "卡片消费返现", condition: "充值至少 100U 解锁；原文单次返现上限为 75U。" }],
  },
  // content/articles/vcard/Bitget/bitget.md:81–89
  "Bitget Wallet": {
    title: "卡片消费权益",
    items: [{ value: "自选资产", label: "返现可选 BTC 等", condition: "完成开卡后选择返现资产；正文未写明具体返现比例。" }],
  },
  // content/articles/vcard/Gate/Gate.md:90–91
  "Gate Card": {
    title: "卡片消费权益",
    items: [{ value: "积分返还", label: "消费可获积分", condition: "消费后返还对应积分；正文未写明积分比例与兑换规则。" }],
  },
  // August lottery ended; keep the tutorial's stated 5U channel reward but require live-page confirmation.
  MPCard: {
    title: "Wise 开卡奖励",
    items: [{ value: "5U", label: "原文现金奖励", condition: "填写 61298139；是否仍发放及领取方式以开卡页实时规则为准，非注册即到账。" }],
    note: "帖下开卡报销 / AI 订阅抽奖已于 2026-08-31 结束，与本项开卡奖励分开。",
  },
  // content/articles/vcard/BenPay/BenPay.md:123–125
  BenPay: {
    title: "Wise 消费奖励",
    items: [{ value: "2U", label: "消费返现", condition: "绑定邀请码 9WJVG9，消费满 50U 后领取。" }],
  },
  // content/articles/vcard/SafePal/safepal.md:82,162–168
  SafePal: {
    title: "Wise 开户礼",
    items: [{ value: "X1 冷钱包", label: "免费领取", condition: "填写 884823 并完成开户激活，到礼品页领取；约 ¥35 邮费自付。" }],
  },
  // content/articles/vcard/StarryBlu/StarryBlu.md:71–75,191
  StarryBlu: {
    title: "Wise 新户优惠券",
    items: [{ value: "20 SGD", label: "含邀请额外 10 SGD", condition: "两张 10 SGD 券，用于转账或消费随机抵扣，非现金。" }],
  },
  // content/articles/vcard/UUWallet/BenPay.md:60,102–104,120
  "UU Wallet": {
    title: "Wise 开卡费返还",
    items: [
      { value: "100%", label: "虚拟卡开卡费", condition: "原开卡费 10U；渠道开卡后回传表单领取。" },
      { value: "50%", label: "实体卡开卡费", condition: "适用塑料卡和金属卡；填写 d1wvsq 并回传表单。" },
    ],
    note: "返还基数为开卡费，不是消费金额。",
  },
  // content/articles/bank/ifast/Ifast.md:69
  iFAST: {
    title: "邀请入金奖励",
    items: [{ value: "£5", label: "现金奖励", condition: "通过邀请入口开户，存入 £500 并持有超过三个月；双方各得 £5。" }],
  },
  // content/articles/bank/众安介绍/zhongan.md: general card benefits, not the expired invitation bundle.
  "众安银行": {
    title: "账户消费权益",
    items: [{ value: "1.5%", label: "StockBack 股票回赠", condition: "ZA Card 选择股票回赠，按合资格消费金额计算；非邀请码专属现金奖。" }],
    note: "外币消费另有 1.95% 手续费。",
  },
  // Dual-8% deposit and undated investment voucher records are historical; card uses exclusive invitation copy.
  "平安数字银行": exclusiveInvitationBenefits,
  // content/articles/ai/translation/trans.md:130 retains the original offer.
  "沉浸式翻译": {
    title: "渠道购买优惠",
    items: [{ value: "9 折", label: "原稿渠道优惠", condition: "通过邀请入口购买；适用套餐和有效期在购买页核对。" }],
  },
  // content/articles/simcard/xesim/xesim.mdx:42–44
  XeSIM: {
    title: "专属购买优惠",
    items: [{ value: "9 折", label: "购买折扣", condition: "按教程购买 X2 Pro，结算时输入优惠码 WISE666。" }],
  },
};

// Missing details remain visible and are listed in the local benefits review.
export const registrationBenefitGaps: Record<string, string> = {
  StableStock: "原文列 20% 返现，返还基数、适用交易与领取方式待补充。",
  StockCoin: "原稿 OQTACJ 对应现货与合约 35% 返佣；有效期及适用地区待补充。",
  "复星证券": "原海报高档交易任务的期限与有效交易细则须确认。",
  BBAE: "本期渠道门槛已更新；本人资格、留存与领取期限须确认。",
  "Kraken 海妖": "邀请奖励的参与期限、老账户资格与发放时间须确认。",
  "蚂蚁银行澳门": "2026 年 3 月入资赠股与高档实物、以及 4–6 月交易加赠均为历史示例；现行入资礼待在 App 核对。",
  "众安银行": "当前邀请专属奖励及 StockBack 上限待补充；旧邀请券包已于 2026 年 5 月 27 日结束。",
  "平安数字银行": "双 8% 存款迎新已结束；投资户券包门槛、兑换条件与是否仍开放待在 App 核对。",
  "Bitget Wallet": "消费返现比例、上限与适用条件待补充。",
  "Gate Card": "消费积分比例、兑换规则及邀请额外奖励待补充。",
  StarryBlu: "额外 10 SGD 充值奖励的统计币种和奖励形式待补充。",
  BiyaPay: "10U 入金奖最低金额、活动期限与各项奖励能否叠加待补充。",
  iFAST: "奖励发放时间及活动截止日期待补充。",
  "沉浸式翻译": "当前适用套餐及九折活动截止日期待补充。",
  XeSIM: "其他商品是否适用及优惠截止日期待补充。",
};

export const exchangeBenefits: RegistrationBenefits = {
  summaryText: "永久 20% 交易手续费返佣", rebate: "20%", title: "Wise 专属返佣", period: "永久有效",
  items: [{ value: "20%", label: "交易手续费返佣", condition: "通过 Wise 邀请渠道注册，确认邀请关系已绑定。" }],
};

// Maintain channel rewards here. Campaign end dates are admission deadlines,
// not deadlines for existing participants' retention or redemption tasks.
export type WealthTier = { label: string; value: string; detail: string };
export type ChannelBenefitPolicy = {
  wealth?: {
    term: WealthTerm;
    mode: string;
    artwork?: string;
    condition: string;
    reward: string;
    rewardNote: string;
    tiers: WealthTier[];
  };
  id: string;
  updatedAt: string;
  startsOn: string;
  endsOn?: string;
  sourceLabel: string;
  sourceHref: string;
  benefits: RegistrationBenefits;
};
export const monthlyExchangeChannels = ["Binance 币安", "Bitget", "OKX 欧易", "Gate"] as const;
const decemberArticle = "/articles/offers/account-rewards-2026-12";
export const channelBenefitPolicies: Record<string, ChannelBenefitPolicy[]> = {
  // Add only verified monthly extras here; the permanent rebate is combined automatically.
  "Binance 币安": [], Bitget: [], "OKX 欧易": [], Gate: [],
  "致富证券": [{
    id: "chief-2026-12", updatedAt: "2026-12-21", startsOn: "2026-12-01", endsOn: "2026-12-31",
    wealth: {
      term: "short", mode: "入金留存",
      condition: "开户后 30 天内净入金 1 万港币，留存 30 天，三个市场各满 10 笔有效交易",
      reward: "最高 HK$888", rewardNote: "1 万档股票现金券",
      tiers: [
        { label: "开户礼", value: "约 HK$100", detail: "12 月符合条件的新客成功开立个人投资账户，可获一张 SpaceX 股票券。下列各档单算股票现金券，均未计入开户礼。" },
        { label: "净入金 1 万港币", value: "HK$288–888", detail: "入金券 88 港币，留存 30 天再得 200 港币。美股、港股、美股期权各自满 10 笔有效交易，每项加 200 港币。达标一项合计 488，两项 688，三项 888。另有约 100 港币开户股票券。" },
        { label: "净入金 10 万港币", value: "HK$1,188–1,788", detail: "满足两档入金和 30 天留存条件，累计入金券 388 港币、留存券 800 港币。三类交易全部达标可再得 600 港币，开户股票券另计。" },
      ],
    },
    sourceLabel: "致富官方开户活动", sourceHref: "https://www.chiefgroup.com.hk/cn/account/Index",
    benefits: {
      title: "12 月迎新奖励", period: "2026.12.01—12.31",
      summaryText: "开户后 30 天内净入金 1 万港币并留存 30 天得 HK$288，加上三个市场各 10 笔有效交易，合计最高 HK$888 股票现金券",
      items: [
        { value: "最高 HK$888", label: "1 万港币档股票现金券", condition: "开户后 30 天内净入金 1 万港币得 88，留存 30 天再得 200。美股、港股、美股期权各满 10 笔有效交易，每项加 200 港币，三项可叠加。" },
      ],
      note: "新客另享约 100 港币开户股票券。交易任务截至 2027 年 1 月 31 日 23:59。",
      detailsHref: `${decemberArticle}#h-2`,
    },
  }],
  "腾达证券": [{
    id: "gigamoney-2026-12", updatedAt: "2026-12-03", startsOn: "2026-12-01", endsOn: "2026-12-31",
    wealth: {
      term: "short", mode: "分期领取",
      condition: "净入资 2 万港币起，留存满 30 天、90 天各领一半",
      reward: "1 / 2 / 4 股 ANT.US", rewardNote: "赠股",
      tiers: [
        { label: "2 万港币", value: "合计 1 股", detail: "满 30 天领取 0.5 股，满 90 天再领 0.5 股。" },
        { label: "10 万港币", value: "合计 2 股", detail: "满 30 天领取 1 股，满 90 天再领 1 股。" },
        { label: "30 万港币", value: "合计 4 股", detail: "满 30 天领取 2 股，满 90 天再领 2 股。" },
      ],
    },
    sourceLabel: "用户提供的 12 月活动海报与渠道说明", sourceHref: `${decemberArticle}#h-13`,
    benefits: {
      title: "12 月圣诞开户礼", period: "2026.12.01—12.31",
      summaryText: "净入资 2 万／10 万／30 万港币，留存 30 天、90 天分领 1／2／4 股 ANT.US",
      items: [
        { value: "1／2／4 股", label: "ANT.US 赠股", condition: "净入资 2 万／10 万／30 万港币，分别在留存 30 天、90 天后领取一半；每天维持对应金额，各档累计数不叠加。" },
      ],
      detailsHref: `${decemberArticle}#h-13`,
    },
  }],
  "复星证券": [{
    id: "fosun-2026-12-channel", updatedAt: "2026-12-03", startsOn: "2026-12-03",
    sourceLabel: "用户提供的渠道海报，完整期限待确认", sourceHref: `${decemberArticle}#h-8`,
    benefits: {
      title: "渠道免佣与任务奖励", period: "12 月渠道资料 · 完整期限待确认",
      summaryText: "首次入金等值 1 万港币免佣；2 万档完成独立交易与留存任务，可解锁 HK$300 券",
      items: [
        { value: "免佣", label: "港股、美股及美股期权", condition: "首次入金等值 HK$10,000，填写 AGVPK3；免佣不等于所有交易费用全免。" },
        { value: "HK$300", label: "2 万港币档现金券", condition: "20／30／50／200 港币四组券，分别完成 1／额外 2／额外 5／额外 16 笔有效交易；末组另需留存 30 天。" },
      ],
      note: "各券独立解锁；参加窗口、有效交易与卡券期限须在入金前确认，不把更高档宣传额度计入基础奖励。",
      detailsHref: `${decemberArticle}#h-8`,
    },
  }, {
    id: "fosun-2026-12-boost", updatedAt: "2026-12-06", startsOn: "2026-12-04", endsOn: "2026-12-20",
    wealth: {
      term: "short", mode: "入金留存",
      condition: "新客净入资 1 万港币，连续留存 5 个工作日",
      reward: "HK$188", rewardNote: "现金券",
      tiers: [{ label: "限时加码", value: "HK$188 现金券", detail: "活动期内开户并净入资 1 万港币，连续留存 5 个工作日。其他交易任务的券单独核算。" }],
    },
    sourceLabel: "Wise 渠道确认的复星限时加码", sourceHref: `${decemberArticle}#h-8`,
    benefits: {
      title: "12 月开户加码", period: "2026.12.04—12.20",
      summaryText: "新客开户并净入资 1 万港币，连续留存 5 个工作日，可领 HK$188 现金券",
      items: [{ value: "HK$188", label: "加码现金券", condition: "新客开户并净入资 1 万港币，资金连续留存 5 个工作日即可领取。" }],
      detailsHref: `${decemberArticle}#h-8`,
    },
  }],
  BIT: [{
    id: "bit-2026-12", updatedAt: "2026-12-03", startsOn: "2026-12-01", endsOn: "2027-01-03",
    wealth: {
      term: "short", mode: "入金留存",
      condition: "净入金 1,500 美元起，留存 30 天，奖励取最高档",
      reward: "$50 / $100 / $200", rewardNote: "股票现金卡",
      tiers: [
        { label: "$1,500", value: "$50", detail: "净入金达到 1,500 美元并完成留存，可得 50 美元股票现金卡。" },
        { label: "$3,000", value: "$100", detail: "净入金达到 3,000 美元并完成留存，按此档领取，不再叠加 50 美元档。" },
        { label: "$10,000", value: "$200", detail: "净入金达到 10,000 美元并完成留存，入金礼只计最高一档。" },
      ],
    },
    sourceLabel: "12 月 3 日整理的 BIT 官方规则（12 月 2 日版本）", sourceHref: "https://www.bit.com/zh/helpcenter/articles/18557248",
    benefits: {
      title: "12 月新人礼", highlightValue: "$50 起", period: "2026.12.01—2027.01.03",
      summaryText: "净入金 $1,500／$3,000／$10,000，对应 $50／$100／$200 股票现金卡",
      items: [
        { value: "$50／100／200", label: "入金股票现金卡", condition: "首次入金后 14 天内净入金达 $1,500／3,000／10,000，再留存 30 天；取最高档不叠加，主动出金跌破门槛后不恢复。" },
      ],
      detailsHref: `${decemberArticle}#h-18`,
    },
  }],
  BBAE: [{
    id: "bbae-2026-12-channel", updatedAt: "2026-12-03", startsOn: "2026-12-03",
    sourceLabel: "用户本期确认的 Wise 渠道口径", sourceHref: `${decemberArticle}#h-19`,
    benefits: {
      title: "渠道入金奖励", highlightValue: "$20",
      summaryText: "绑定邀请码 stiibsmu3，入金等值 1 万港币，可领 20 美元",
      items: [{ value: "", label: "", condition: "注册时填写邀请码 stiibsmu3，完成邀请绑定，入金等值 1 万港币，可领取 20 美元渠道奖励。" }],
      detailsHref: `${decemberArticle}#h-19`,
    },
  }],
  "Kraken 海妖": [{
    id: "kraken-channel-2026-12", updatedAt: "2026-12-03", startsOn: "2026-12-03",
    sourceLabel: "用户确认的 Wise 渠道说明", sourceHref: `${decemberArticle}#h-20`,
    benefits: {
      rebate: "20%", title: "Wise 渠道福利",
      summaryText: "绑定邀请并完成身份审核，充值和交易各 100 USDC，可领 10 USDC",
      items: [
        { value: "10 USDC", label: "邀请奖励", condition: "填写 htsqfhfq 绑定邀请关系，完成身份审核、充值 100 USDC 及 100 USDC 交易。" },
      ],
      detailsHref: `${decemberArticle}#h-20`,
    },
  }],
};

export function channelBenefitDate(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Select by start date first, including expired policies so an older offer never resurfaces.
export function latestStartedChannelPolicy(name: string, today: string): ChannelBenefitPolicy | undefined {
  const started = (channelBenefitPolicies[name] ?? []).filter(policy => policy.startsOn <= today);
  return started.sort((a, b) => b.startsOn.localeCompare(a.startsOn) || b.updatedAt.localeCompare(a.updatedAt))[0];
}

export function getChannelBenefits(name: string, now: Date = new Date()): RegistrationBenefits | undefined {
  const today = channelBenefitDate(now);
  const previous = latestStartedChannelPolicy(name, today);
  if (previous && (!previous.endsOn || previous.endsOn >= today)) return policyBenefits(name, previous);
  const base = baseChannelBenefits(name);
  if (!previous) return base;
  return {
    ...(base ?? exclusiveInvitationBenefits),
    period: `上期报名已结束（${previous.endsOn}）`,
    updatedAt: previous.updatedAt,
    note: `上期活动报名已于 ${previous.endsOn} 结束。已参与者按原活动规则完成后续任务；新的限时奖励确认后再更新。${base?.note ? ` ${base.note}` : ""}`,
    detailsHref: previous.benefits.detailsHref,
    sourceLabel: previous.sourceLabel, sourceHref: previous.sourceHref,
  };
}

export function resolveRegistrationBenefits(defaults: RegistrationBenefits | undefined, text?: string, coupon = false) {
  return !text || text === defaults?.summaryText
    ? defaults ?? (coupon ? undefined : exclusiveInvitationBenefits)
    : undefined;
}

function baseChannelBenefits(name: string): RegistrationBenefits | undefined {
  return (monthlyExchangeChannels as readonly string[]).includes(name) ? exchangeBenefits : articleRegistrationBenefits[name];
}

function policyBenefits(name: string, policy: ChannelBenefitPolicy): RegistrationBenefits {
  const base = (monthlyExchangeChannels as readonly string[]).includes(name) ? exchangeBenefits : undefined;
  return {
    ...base, ...policy.benefits,
    items: [...(base?.items ?? []), ...policy.benefits.items],
    summaryText: base && policy.benefits.summaryText ? `${base.summaryText}；${policy.benefits.summaryText}` : policy.benefits.summaryText,
    updatedAt: policy.updatedAt, sourceLabel: policy.sourceLabel, sourceHref: policy.sourceHref,
  };
}

// An explicitly selected policy stays on that version in monthly archives.
export function getRegistrationBenefitSnapshot(name: string, id: string, now: Date = new Date()): RegistrationBenefits | undefined {
  const policy = channelBenefitPolicies[name]?.find(item => item.id === id);
  if (!policy) return undefined;
  const benefits = policyBenefits(name, policy);
  return policy.endsOn && policy.endsOn < channelBenefitDate(now)
    ? { ...benefits, period: `${benefits.period ?? ""} · 报名已结束`, note: `历史活动记录，已参与者按原期规则完成后续任务。${benefits.note ?? ""}` }
    : benefits;
}
