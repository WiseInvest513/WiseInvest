import { getArticleRoute } from "./article-routes";
import { channelBenefitPolicies, type WealthTier } from "./registration-benefits";
import { registrationChannels, type ChannelId } from "./registration-channels";
import type { WealthItem } from "./wealth";

type Notes = {
  steps: [string, string][];
  caution: string;
  tiers?: WealthTier[];
  question?: string;
  initial?: number;
  rules?: string;
  apply?: string;
};

const notes: Record<string, Notes> = {
  "kraken-apac-2026-12": {
    question: "按最终名次，个人能分到多少？", initial: 3,
    rules: "https://www.kraken.com/legal/vipsuite-10kusdg-futures-trading-competition-12-26-terms",
    apply: "https://pro.kraken.com/app/promos/trading-competitions/vipsuite-10kusdg-futures-trading-competition-12-26",
    tiers: [
      { label: "1–5 名", value: "700 USDG", detail: "每人 700 USDG。前三名另有演唱会门票安排，需留意邮件确认。" },
      { label: "6–10 名", value: "300 USDG", detail: "这一档有 5 个名额，满足领取条件后每人可得 300 USDG。" },
      { label: "11–20 名", value: "150 USDG", detail: "例如最终排名第 18 名，满足资格后可得 150 USDG。" },
      { label: "21–50 名", value: "35 USDG", detail: "例如最终排名第 30 名且通过核验，可得 35 USDG。仅达到成交额门槛无法确定名次。" },
      { label: "51 名及以后", value: "平分 2,450 USDG", detail: "按本档合资格人数平分。例如本档有 100 人时，每人获 24.5 USDG。" },
    ],
    caution: "1 万美元指累计成交额。假设综合费率为 0.05%，成交 1 万美元约产生 5 美元手续费。实际费率、滑点、资金费用和亏损都要单独核算。",
    steps: [
      ["确认资格后报名", "居住地须支持期货，且账户内能看到该活动。报名成功后的合格期货成交才计入。"],
      ["核对活动页的累计成交额", "按实际成交的美元名义价值统计，主账户与子账户合并。代币化股票相关合约不计入。对敲、自成交或操纵成交量可能被取消资格。"],
      ["查看最终排名和发奖记录", "12 月 21 日前须满足至少中级身份验证等条件，符合要求的 USDG 奖励最迟于 12 月 28 日发放。"],
    ],
  },
  "kraken-prop-2026-12": {
    apply: "https://pro.kraken.com/app/promos/overview/propsweeps1226",
    question: "免费参与和购买考核有什么区别？",
    rules: "https://www.kraken.com/legal/pro-prop-eval-sweepstakes-12-26-terms",
    tiers: [
      { label: "免费通道", value: "$0 参与费", detail: "从官方规则第 4(c) 条进入 Sweeppea，有效提交最多计 3 次机会。免费参加无需先开海妖账户。" },
      { label: "购买考核", value: "每次购买 1 次", detail: "先报名，再确认购买符合要求的考核，费用按所选方案收取。最多计 3 次，免费或使用抵用券的考核不计入。" },
    ],
    caution: "两种方式合计最多 6 次机会。交易表现不增加中奖概率，购买考核也不保证中奖。",
    steps: [
      ["核对年龄和地区", "先阅读第 2 条和第 8 条，确认居住地、当地法定年龄以及产品可用范围。"],
      ["完成报名并保留记录", "100 个名额中，90 人各得 100 美元，6 人各得 1,000 美元，3 人各得 5,000 美元，1 人得 20,000 美元。"],
      ["查看邮箱并按时核验", "最迟于 12 月 21 日抽取。一般须于通知后 14 天内回应并满足核验要求。免费参加且没有账户的中奖者有 30 天完成回应、开户和验证。"],
    ],
  },
  "chief-2026-12": {
    initial: 1, question: "入金、留存和交易加起来，能领多少券？",
    caution: "券面值不能直接提现。交易会产生费用和亏损风险，按自己的投资计划核对即可，无需为领券交易期权。",
    steps: [
      ["活动期内成功开户", "确认个人账户符合新客条件，记下开户成功日期。页面上的活动截止日用于核对开户资格。"],
      ["开户后 30 天内完成净入金", "按券商确认的净入金核算档位，核对银行费用和最终入账金额。"],
      ["核对资产留存", "维持对应档位 30 天。留存券分月生效，查看每张券的有效期。"],
      ["按市场核对成交笔数", "从开户当天至 2027 年 1 月 31 日 23:59，美股、港股、美股期权各自计算。每个市场满 10 笔有效交易可领 200 港币该市场专用券，三项合计最高 600 港币。"],
    ],
  },
  "gigamoney-2026-12": {
    question: "按净入资档位，合计可领多少赠股？",
    caution: "每天都要维持相应门槛。各档是累计数量，不能相加。赠股市价会变化。",
    steps: [
      ["核对活动与资金", "查看活动页的新客身份及累计净入资档位，保留到账凭证。"],
      ["分别核对第 30 天和第 90 天", "两次各发一半。留存期间先核对出金对档位的影响。"],
      ["到「我的卡券」领取", "查看卡券是否已发放、可领取的期限和实际股票到账记录。"],
    ],
  },
  "fosun-2026-12-boost": {
    question: "这次加码可以领什么？",
    caution: "其他免佣、交易任务与本期加码的资格和期限分别计算。",
    steps: [
      ["核对新客和渠道资格", "开户前确认活动入口和邀请关系，开户及净入资都要落在本期规定的窗口内。"],
      ["查看入账与留存", "以券商确认的净入资为准，连续留存 5 个工作日，注意节假日。"],
      ["核对现金券", "在账户内查找奖励记录、使用条件和到期日，未显示时凭开户和入金记录联系平台。"],
    ],
  },
  "bit-2026-12": {
    question: "不同净入金档位对应哪张股票现金卡？",
    caution: "达标后留存 30 天。主动出金导致跌破门槛会取消该档资格，重新入金也不恢复。卡券不可直接提现。",
    steps: [
      ["核对首次入金时间", "首次入金须在活动期内，记录平台显示的到账日期。"],
      ["14 个自然日内达到净入金要求", "按最高达标档位核算，从达标日起另算留存期。开户抵扣卡和交易礼分别计算。"],
      ["核对卡券", "按本期规则完成留存后 14 个工作日内发放入金券，有效期 60 天，请在账户内确认。"],
    ],
  },
  "superteam-earn": {
    caution: "先核对个人奖金、获选名额和交付工时，预估未获选时的时间成本。",
    steps: [["选择任务", "按写作、设计或开发技能筛选，核对语言、交付物、名额和截止时区。"], ["提交并跟踪", "保留提交时间和作品链接，按主办方公布的评审与结算流程查询结果。"]],
  },
  "ethereum-grants": {
    caution: "资助须经评审，提交申请不代表获批。",
    steps: [["选资助方向", "对照开放计划的技术方向、申请主体和提交窗口。"], ["准备可验证的成果", "列出原型、预算、里程碑和验收条件，再确认付款节点。"]],
  },
  "ethereum-contributing": {
    caution: "社区贡献通常用于积累经验和作品，参与本身没有报酬保证。",
    steps: [["找一个具体问题", "从熟悉的语言和文档中选择需要翻译或修订的段落，先查阅贡献指南。"], ["跟进审阅", "按项目要求提交修改，处理反馈，保留合并记录和公开作品链接。"]],
  },
};

export function wealthDetails(item: WealthItem) {
  const channel = item.channel ? registrationChannels[item.channel as ChannelId] : undefined;
  const policy = channel && channelBenefitPolicies[channel.name]?.find(p => p.id === item.id);
  const extra = notes[item.id];
  const rules = extra?.rules ?? (policy?.sourceHref.startsWith("https://") ? policy.sourceHref : undefined);
  const tutorials = item.topic === "broker" ? [
    ["hk-bank-comparison", "香港银行卡怎么选"], ["bank-broker-funding-details", "银行转账到券商"], ["bank-fx-transfer-cost", "换汇与汇款成本"],
  ] : item.topic === "exchange" ? [
    ["crypto-spot-futures", "现货与合约的区别"], ["crypto-cost-and-profit", "手续费与实际盈亏"],
  ] : [["crypto-wallet-permissions", "钱包授权与签名检查"], ["usdt-transfer-fees", "链上转账成本"]];
  return {
    channel, rules, apply: extra?.apply,
    tiers: policy?.wealth?.tiers ?? extra?.tiers ?? [],
    question: extra?.question ?? "参与条件与奖励",
    initial: extra?.initial ?? 0,
    caution: extra?.caution ?? policy?.benefits.note ?? "核对参与资格、留存期限和实际使用条件。",
    steps: extra?.steps ?? policy?.benefits.items.map(i => [i.label, i.condition]) ?? [],
    tutorials: tutorials.map(([id, title]) => ({ title, href: getArticleRoute({ id }) })),
  };
}
