import { z } from 'zod';
import { defineTool, TICKS, WISE, ToolError, type ToolResult } from './core';

// Keep the units and cash-flow timing of the corresponding public calculators.
const range = (min: number, max: number) => z.number().finite().min(min).max(max);
const amount = range(1, 1e8);
const years = range(1, 60).int();
const monthlyContribution = range(0, 1e8).describe('每月追加金额（元）');
const rate = range(-99, 100);
const commissionPlan = z.object({
  perShare: range(0, 10).describe('每股佣金（美元）'),
  minimum: range(0, 1000).describe('每笔最低佣金（美元）'),
  other: range(0, 1000).describe('每笔其他费用（美元）'),
}).strict();

const scenario = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('dca'), initialPrincipal: range(0, 1e9).default(0), monthlyContribution, years,
    annualReturn: rate.describe('有效净年化回报（%），月末定投'),
    target: range(0.01, 1e10).optional().describe('期末目标金额（元），可倒推月投'),
  }).strict(),
  z.object({
    kind: z.literal('compound'), principal: range(0, 1e9), monthlyContribution: monthlyContribution.default(0), years,
    annualRate: rate.describe('名义年利率（%），按月复利，月初追加'),
  }).strict(),
  z.object({
    kind: z.literal('fx'), amount: amount.describe('期初美元本金'), growth: range(-100, 1000).describe('美元资产涨跌幅（%）'),
    start: range(0.01, 1000).describe('期初人民币/美元'), end: range(0.01, 1000).describe('期末人民币/美元'),
  }).strict(),
  z.object({
    kind: z.literal('fees'), amount: amount.describe('一次性本金（元）'), years: range(1, 30).int(),
    growth: range(-95, 100).describe('费前年收益率（%）'), feeA: range(0, 10), feeB: range(0, 10),
  }).strict(),
  z.object({
    kind: z.literal('entry'), amount: amount.describe('买入总预算（元）'),
    subscribe: range(0, 50).describe('场外申购费率（%）'), premium: range(-90, 100).describe('场内折溢价率（%）'),
    commission: range(0, 10).describe('场内佣金率（%）'), minimum: range(0, 1e5).describe('最低佣金（元）'),
  }).strict(),
  z.object({
    kind: z.literal('stocks'), price: range(0.01, 1e6).describe('每股成交价（美元）'),
    shares: range(1, 1e6).int(), planA: commissionPlan, planB: commissionPlan,
  }).strict(),
  z.object({
    kind: z.literal('crypto'), amount: range(0.01, 1e8).describe('报价币预算'),
    fee: range(0, 20).describe('现货手续费率（%）'), slippage: range(0, 50).describe('不利滑点（%）'),
    transfer: range(0, 1e6).describe('提币费（同一报价币）'),
  }).strict(),
  z.object({
    kind: z.literal('yield'), amount, mode: z.enum(['apr', 'apy']), rate: range(0, 100),
    periods: z.union([z.literal(1), z.literal(12), z.literal(365)]).describe('每年复利次数'),
  }).strict(),
]);

const labels = {
  dca: '月末定投', compound: '月初追加复利', fx: '汇率影响', fees: '长期费用比较',
  entry: '场内外买入成本', stocks: '美股交易成本', crypto: '加密现货成本', yield: 'APR / APY 换算',
};

function money(value: number) {
  if (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER / 100) {
    throw new ToolError('金额超出可可靠计分的范围，请调低金额、年限或利率。');
  }
  return Number(value.toFixed(2));
}
const precise = (value: number) => Number(value.toFixed(8));

function calculate(input: z.infer<typeof scenario>): ToolResult {
  const { kind } = input;
  const result = (summary: string, values: Record<string, number>, formula: string, note: string): ToolResult => ({
    summary, data: { assumptions: input, ...values, formula },
    warnings: ['仅按给定参数做数学试算，不预测收益。' + note],
    sources: [{
      title: labels[kind],
      url: kind === 'compound' ? `${WISE}/tools/compound-calculator` : `${TICKS}/tools?view=${kind === 'entry' ? 'cost' : kind}`,
    }],
  });
  switch (input.kind) {
    case 'dca':
    case 'compound': {
      const dca = input.kind === 'dca';
      const initial = dca ? input.initialPrincipal : input.principal;
      const { monthlyContribution, years } = input;
      if (!initial && !monthlyContribution && !(dca && input.target)) throw new ToolError('请提供本金、月投入或定投目标金额。');
      const months = years * 12;
      const logGrowth = dca ? Math.log1p(input.annualReturn / 100) / 12 : Math.log1p(input.annualRate / 1200);
      const r = Math.expm1(logGrowth);
      const principalEnd = initial * Math.exp(months * logGrowth);
      const factor = r ? Math.expm1(months * logGrowth) / r * (dca ? 1 : 1 + r) : months;
      const balance = principalEnd + monthlyContribution * factor;
      const invested = money(initial + monthlyContribution * months);
      const endBalance = money(balance);
      const gain = money(balance - invested);
      const values: Record<string, number> = { months, invested, endBalance, gain, monthlyRatePct: precise(r * 100) };
      const lines = [
        `${years} 年${labels[kind]}，投入 ${invested} 元，假设期末 ${endBalance} 元。`,
        `测算盈亏 ${gain} 元，月回报率 ${values.monthlyRatePct}%。`,
      ];
      if (dca && input.target) {
        // Round up to a cent, allowing for machine error at an exact match.
        const cents = Math.max(0, Math.floor((input.target - principalEnd) / factor * 100));
        const meets = principalEnd + (cents / 100) * factor >= input.target * (1 - 8 * Number.EPSILON);
        values.requiredMonthly = money((cents + (meets ? 0 : 1)) / 100);
        lines.push(`期末目标 ${input.target} 元，对应每月投入 ${values.requiredMonthly} 元。`);
      }
      const formula = dca
        ? '月回报率 r = (1 + 有效净年化回报率)^(1/12) − 1。每月末余额 = 上月末余额 × (1 + r) + 月投入。'
        : '月利率 r = 名义年利率 ÷ 12。每月末余额 = (上月末余额 + 月初追加) × (1 + r)。';
      return result(lines.join('\n'), values, formula, '假设回报率不变，未另扣税费或调整通胀。');
    }
    case 'fx': {
      const { amount, start, end, growth } = input;
      const initial = amount * start;
      const final = amount * (1 + growth / 100) * end;
      const totalPct = precise((final / initial - 1) * 100);
      const fxContributionCny = money(amount * (1 + growth / 100) * (end - start));
      return result(
        `期初 ${money(initial)} 元，期末 ${money(final)} 元，人民币收益率 ${totalPct}%。\n美元资产涨跌 ${growth}%，汇率变动合计影响 ${fxContributionCny} 元。`,
        { initialCny: money(initial), finalCny: money(final), totalPct, fxContributionCny, assetContributionCny: money(initial * growth / 100) },
        '人民币收益率 = (1 + 美元资产收益率) × 期末汇率 ÷ 期初汇率 − 1。汇率影响按期末美元资产计算，含交叉项。',
        '使用假设汇率，未计换汇点差和税费。',
      );
    }
    case 'fees': {
      const { amount, years, growth, feeA, feeB } = input;
      const afterFee = (fee: number) => amount * ((1 + growth / 100) * (1 - fee / 100)) ** years;
      const a = afterFee(feeA), b = afterFee(feeB);
      return result(
        `${years} 年后，按年费率 ${feeA}% 测算 A 为 ${money(a)} 元，按 ${feeB}% 测算 B 为 ${money(b)} 元。\nA 减 B 为 ${money(a - b)} 元，含复利影响。`,
        { endBalanceA: money(a), endBalanceB: money(b), differenceAminusB: money(a - b) },
        '期末金额 = 本金 × [(1 + 费前年收益率) × (1 − 年费率)]^年数。', '假设每年末扣费，实际计提频率可能不同。',
      );
    }
    case 'entry': {
      const { amount, subscribe, commission, minimum, premium } = input;
      const commissionCny = Math.max(amount * commission / 100, minimum);
      if (commissionCny >= amount) throw new ToolError('佣金须小于买入预算。');
      const fund = amount / (1 + subscribe / 100), etf = (amount - commissionCny) / (1 + premium / 100);
      return result(
        `预算 ${amount} 元，场外申购成本 ${money(amount - fund)} 元，场内折溢价与佣金合计影响 ${money(amount - etf)} 元。\n场内成本减场外成本为 ${money(fund - etf)} 元。`,
        { fundCost: money(amount - fund), etfCost: money(amount - etf), commissionCny: money(commissionCny), premiumCost: money(amount - commissionCny - etf), differenceEtfMinusFund: money(fund - etf) },
        '成本 = 总预算 − 参考净值金额。场外按预算 ÷ (1 + 申购费率)，场内按 (预算 − 佣金) ÷ (1 + 折溢价率)。佣金取预算 × 佣金率和最低佣金的较大值。',
        '折价可能带来负的成本估值，未计整手取整、税费、价差、持有及卖出费用。',
      );
    }
    case 'stocks': {
      const { shares, price, planA, planB } = input;
      const cost = (p: typeof planA) => 2 * (Math.max(shares * p.perShare, p.minimum) + p.other);
      const a = cost(planA), b = cost(planB);
      return result(
        `${shares} 股往返交易费用，A 为 ${money(a)} 美元，B 为 ${money(b)} 美元。\n对应保本卖价分别为每股 ${precise(price + a / shares)}、${precise(price + b / shares)} 美元。`,
        { roundTripUsdA: money(a), roundTripUsdB: money(b), breakEvenUsdA: precise(price + a / shares), breakEvenUsdB: precise(price + b / shares) },
        '往返成本 = 2 × [max(股数 × 每股佣金, 最低佣金) + 每笔其他费用]。保本卖价 = 买价 + 往返成本 ÷ 股数。',
        '假设买卖收费规则相同，仅含填入的费用。',
      );
    }
    case 'crypto': {
      const { amount, fee, slippage, transfer } = input;
      const tradingFee = amount * fee / 100;
      const net = (amount - tradingFee) / (1 + slippage / 100) - transfer;
      if (net <= 0) throw new ToolError('提币和成交成本已覆盖全部预算，请核对参数。');
      return result(
        `以同一报价币计，预算 ${amount}，扣除成本后参考价值 ${precise(net)}。\n总成本 ${precise(amount - net)}，占预算 ${precise((1 - net / amount) * 100)}%。`,
        { tradingFee: precise(tradingFee), slippageCost: precise(amount - tradingFee - transfer - net), net: precise(net), totalCost: precise(amount - net) },
        '净参考价值 = 预算 × (1 − 手续费率) ÷ (1 + 不利滑点) − 提币费。',
        '所有金额使用同一报价币，提币费含网络费时只计一次。',
      );
    }
    case 'yield': {
      const { amount, periods, mode, rate } = input;
      const apr = mode === 'apr' ? rate / 100 : periods * Math.expm1(Math.log1p(rate / 100) / periods);
      const apy = mode === 'apy' ? rate / 100 : Math.expm1(periods * Math.log1p(apr / periods));
      return result(
        `每年复利 ${periods} 次，APR 为 ${precise(apr * 100)}%，APY 为 ${precise(apy * 100)}%。\n本金 ${amount}，以同一单位计，一年复利收益为 ${money(amount * apy)}。`,
        { aprPct: precise(apr * 100), apyPct: precise(apy * 100), compoundInterest: money(amount * apy) },
        '有效年收益率 APY = (1 + 名义年利率 APR ÷ 每年复利次数)^每年复利次数 − 1。',
        '假设利率恒定、收益全部再投入，未扣税费。',
      );
    }
  }
}

export const investmentTool = defineTool(
  'calculate_investment', '投资情景计算',
  '本地试算定投及目标月投、复利、汇率、长期费用、ETF 买入、美股交易、加密现货成本和 APR/APY。用 scenario.kind 选择算法，所有利率和费率按百分数输入，6 表示 6%。不读账户或实时报价。',
  { scenario },
  { scenario: { kind: 'dca', monthlyContribution: 3000, years: 10, annualReturn: 6, initialPrincipal: 0 } },
  ({ scenario }) => calculate(scenario),
);
