import { z } from 'zod';
import { defineTool, TICKS, ToolError, type ToolResult } from './core';
import { ticks } from './ticks';
import { investmentTool } from './fund-calculations';

const code = z.string().regex(/^\d{6}$/, '请填写六位基金代码，保留开头的 0。');
const query = {
  view: z.enum(['premium', 'quota', 'channels', 'premium_history', 'subscription_history'])
    .describe('场内 ETF 折溢价、场外 QDII 申购限额、代销渠道、同日折溢价历史、代销额度历史。'),
  code: code.optional().describe('精确匹配公开看板上的份额代码。查历史时必填。'),
  keyword: z.string().trim().min(1).max(40).optional().describe('按名称或跟踪指数筛选，例如“标普500”。'),
  limit: z.number().int().min(1).max(90).default(10).describe('最多返回的产品数或最近的记录数。'),
};
type Query = z.infer<z.ZodObject<typeof query>>;

// Only read the public board. Never pass through the raw response or request a
// holdings / valuation endpoint, even when a fund code is known.
const day = z.string().date();
const date = day.or(z.string().datetime({ offset: true })).nullish().catch(null);
const numeric = z.number().finite().nullish().catch(null);
const positive = z.number().finite().positive().nullish().catch(null);
const status = z.enum(['open', 'limited', 'suspended', 'unknown']).default('unknown').catch('unknown');
const freshness = z.enum(['fresh', 'stale', 'misaligned', 'unavailable']).default('unavailable').catch('unavailable');
const agency = z.object({
  channel: z.literal('agency'), as_of: date, snapshot_status: freshness,
  status, daily_limit_cny: numeric,
});
const product = z.object({
  code, name: z.string().min(1).max(120), tracking_index: z.string().max(120).nullish(),
  fee_rate: numeric, market_price: positive, nav: positive, premium: numeric,
  premium_quote_as_of: date, quote_as_of: date, premium_nav_as_of: date, nav_as_of: date, nav_date: date,
  premium_snapshot_status: freshness, premium_status: freshness,
  premium_alignment: z.enum(['aligned', 'expected_lag', 'misaligned']).nullish().catch(null),
  subscription_as_of: date, subscription_snapshot_status: freshness,
  subscription_status: status, daily_limit_cny: numeric,
  subscription_caliber: z.string().nullish(),
  subscription_channels: z.object({ agency: agency.optional() }).nullish(),
});
type Product = z.infer<typeof product>;
const sectionSchema = z.object({ data: z.array(product), status: z.string().optional(), count: z.number().int().nonnegative().optional() });
const boardSchema = z.object({
  expected: z.object({ fund_subscription_date: date, etf_close_date: date }).optional(),
  etfs: z.unknown(), funds: z.unknown(),
});

const quotaNote = '东方财富代销平台快照仅覆盖所列份额，基金公司直销及其他平台的额度请向对应渠道核实。';
const premiumNote = '折溢价率为（收盘价 ÷ 公布净值 − 1）× 100%，跨日数据仅供对照，非盘中报价。';
const quotaLabels = { open: '开放申购', limited: '限额申购', suspended: '暂停申购', unknown: '待确认' };
const snapshotLabels = { fresh: '看板最新快照', stale: '历史参考', misaligned: '日期错位，仅供参考', unavailable: '待确认' };

function productSource(kind: 'etf' | 'fund', { code, name }: Pick<Product, 'code' | 'name'>) {
  return { title: `WiseTicks · ${code} ${name}`, url: `${TICKS}/${kind}/${code}` };
}

function quotaValues(state: z.infer<typeof status>, amount?: number | null) {
  const dailyLimitCny = state === 'limited' && amount && amount > 0 ? amount : null;
  return {
    status: state, dailyLimitCny,
    label: dailyLimitCny ? `每日限额 ${dailyLimitCny} 元` : quotaLabels[state],
  };
}

function snapshot(row: Product, isEtf: boolean, expected?: string | null) {
  const identity = {
    code: row.code, name: row.name, trackingIndex: row.tracking_index ?? null,
    annualFeePct: row.fee_rate ?? null,
  };
  if (isEtf) {
    const quoteAsOf = row.premium_quote_as_of ?? row.quote_as_of ?? null;
    const navAsOf = row.premium_nav_as_of ?? row.nav_as_of ?? row.nav_date ?? null;
    const asOf = quoteAsOf?.slice(0, 10) ?? null;
    const crossDate = Boolean(asOf && navAsOf && asOf !== navAsOf.slice(0, 10));
    let state = row.premium_snapshot_status;
    if (!asOf || !navAsOf || row.premium == null || !row.nav || !row.market_price
      || Math.abs(100 * (row.market_price / row.nav - 1) - row.premium) > 0.011) state = 'unavailable';
    else if (state !== 'unavailable') {
      if (navAsOf.slice(0, 10) > asOf || row.premium_alignment === 'misaligned' || row.premium_status === 'misaligned') state = 'misaligned';
      else if (state === 'fresh' && ((expected && asOf !== expected)
        || (crossDate && row.premium_alignment !== 'expected_lag') || row.premium_status === 'stale')) state = 'stale';
    }
    return {
      ...identity, kind: 'etf' as const, asOf, freshness: state, quoteAsOf, navAsOf, crossDate,
      alignment: row.premium_alignment ?? null,
      marketPriceCny: row.market_price ?? null, navCny: row.nav ?? null,
      premiumPct: state === 'unavailable' ? null : row.premium,
    };
  }
  const channel = row.subscription_channels?.agency;
  const asOf = (channel ? channel.as_of : row.subscription_as_of)?.slice(0, 10) ?? null;
  const subscription = channel?.status ?? row.subscription_status;
  let state = row.subscription_snapshot_status;
  if (!asOf || subscription === 'unknown' || channel?.snapshot_status === 'unavailable'
    || (row.subscription_channels && !channel)
    || (row.subscription_caliber && row.subscription_caliber !== 'eastmoney_agency')) state = 'unavailable';
  else if (state === 'fresh' && ((expected && asOf !== expected) || (channel && channel.snapshot_status !== 'fresh'))) state = 'stale';
  return {
    ...identity, kind: 'fund' as const, asOf, freshness: state, channel: 'agency',
    ...quotaValues(state === 'unavailable' ? 'unknown' : subscription, channel ? channel.daily_limit_cny : row.daily_limit_cny),
  };
}

const archiveSchema = z.object({
  source: z.enum(['live', 'cache', 'lkg', 'reference', 'empty']),
  code: code.optional(),
  data: z.array(z.object({
    full_date: date, date: z.string().optional(), premium: numeric, market_price: positive, nav: positive,
    basis: z.string().optional(), channel: z.string().optional(), status, daily_limit_cny: numeric,
  })),
});

async function history(product: Product, isEtf: boolean, limit: number): Promise<ToolResult> {
  const { code, name } = product;
  const path = `/api/${isEtf ? 'premium_history' : 'subscription_history'}/${code}`;
  const archive = archiveSchema.safeParse(await ticks(path));
  if (!archive.success || (archive.data.code && archive.data.code !== code)) {
    throw new ToolError('历史数据暂时无法核实，请稍后重试。');
  }
  const { source, data } = archive.data;
  const points = source === 'reference' || source === 'empty' ? [] : data.map(point => {
    const asOf = point.full_date || point.date;
    if (!asOf || !day.safeParse(asOf).success) return null;
    if (isEtf) {
      if (point.basis !== 'same_day_close_vs_same_day_nav' || point.premium == null || !point.nav || !point.market_price) return null;
      return { asOf, premiumPct: point.premium, marketPriceCny: point.market_price, navCny: point.nav };
    }
    if (point.channel !== 'agency' || point.status === 'unknown') return null;
    return { asOf, channel: 'agency', ...quotaValues(point.status, point.daily_limit_cny) };
  }).filter(point => point !== null).sort((a, b) => b.asOf.localeCompare(a.asOf)).slice(0, limit);
  const last = points[0];
  const basis = isEtf ? '同日收盘价与净值的折溢价' : '代销申购额度';
  const summary = last
    ? `${code} ${name}，最近 ${points.length} 条${basis}记录。\n${last.asOf} ${'premiumPct' in last ? `折溢价率 ${last.premiumPct}%` : last.label}。`
    : `${code} ${name} 暂无可核实的${basis}历史记录。`;
  return {
    summary, asOf: last?.asOf ?? null, data: { code, name, basis, source, points },
    sources: [productSource(isEtf ? 'etf' : 'fund', product)],
    warnings: [
      '仅展示有存档的历史记录，缺失日期不补值。历史数据不表示当前交易或申购状态。',
      ...(source === 'lkg' ? ['当前使用上次成功取得的历史存档。'] : []),
      ...(isEtf ? [] : [quotaNote]),
    ],
  };
}

async function getFundData({ view, code, keyword, limit }: Query): Promise<ToolResult> {
  const historical = view === 'premium_history' || view === 'subscription_history';
  if (historical && !code) throw new ToolError('查询历史记录请指定六位基金代码 code。');
  const isEtf = view === 'premium' || view === 'premium_history';
  const board = boardSchema.safeParse(await ticks('/api/daily-board'));
  if (!board.success) throw new ToolError('WiseTicks 公开快照暂时不可用，请稍后重试。');
  const section = sectionSchema.safeParse(isEtf ? board.data.etfs : board.data.funds);
  if (!section.success) throw new ToolError('WiseTicks 产品清单暂时不可用，请稍后重试。');
  const { data: records, status: sectionStatus, count } = section.data;
  if (!records.length || new Set(records.map(row => row.code)).size !== records.length)
    throw new ToolError('公开看板缺少有效数据或份额重复，暂时无法核实。');
  const partial = (count != null && count !== records.length) || sectionStatus === 'partial';
  const normalize = (value: string) => value.toLowerCase().replace(/\s/g, '').replace(/纳指|nasdaq/g, '纳斯达克');
  const products = section.data.data.filter(row => (!code || row.code === code)
    && (!keyword || normalize(`${row.name} ${row.tracking_index || ''}`).includes(normalize(keyword))));
  if (!products.length) throw new ToolError(`公开看板中未找到该${isEtf ? '场内 ETF' : '场外 QDII 份额'}，请核对代码或关键词。`);
  if (historical) return history(products[0], isEtf, limit);

  const expected = isEtf ? board.data.expected?.etf_close_date : board.data.expected?.fund_subscription_date;
  if (sectionStatus === 'unavailable') throw new ToolError('该类产品的公开快照暂不可用。');
  const rows = products.map(item => {
    const row = snapshot(item, isEtf, expected);
    if (row.freshness === 'fresh' && (!expected || sectionStatus === 'stale')) row.freshness = 'stale';
    return row;
  }).sort((a, b) => {
    const order = { fresh: 0, stale: 1, misaligned: 2, unavailable: 3 };
    const rank = order[a.freshness] - order[b.freshness];
    if (rank) return rank;
    if (a.kind === 'etf' && b.kind === 'etf') return (b.premiumPct ?? -Infinity) - (a.premiumPct ?? -Infinity);
    if (a.kind === 'fund' && b.kind === 'fund') {
      const states = { open: 0, limited: 1, suspended: 2, unknown: 3 };
      return states[a.status] - states[b.status] || (b.dailyLimitCny ?? 0) - (a.dailyLimitCny ?? 0);
    }
    return 0;
  }).slice(0, limit).map(row => ({ ...row, sourceUrl: productSource(row.kind, row).url }));
  const first = rows[0];
  const dateNote = first.kind === 'etf' && first.crossDate
    ? first.freshness === 'fresh' && first.alignment === 'expected_lag'
      ? '（跨日对照，符合看板预期的净值披露节奏）' : '（跨日对照）'
    : '';
  const label = first.kind === 'etf'
    ? `折溢价率 ${first.premiumPct == null ? '待确认' : first.premiumPct + '%'}，收盘日 ${first.asOf || '未知'}，净值日 ${first.navAsOf || '未知'}${dateNote}`
    : `${first.asOf || '日期未知'} 代销快照，${first.label}`;
  const fresh = rows.filter(row => row.freshness === 'fresh').length;
  const summary = [
    `${first.code} ${first.name}（${snapshotLabels[first.freshness]}）`,
    `${label}。`,
    ...(products.length > 1 ? [`匹配 ${products.length} 只，展示 ${rows.length} 只，其中 ${fresh} 只符合看板更新日期。`] : []),
    ...(view === 'channels' ? ['仅有代销平台数据，直销额度未知。'] : []),
  ].join('\n');
  const sources = [{
    title: isEtf ? 'WiseTicks · 场内 ETF 折溢价' : 'WiseTicks · QDII 代销额度',
    url: `${TICKS}/tools?view=query&kind=${isEtf ? 'etfs' : 'funds'}`,
  }];
  if (products.length === 1) sources.unshift(productSource(first.kind, first));
  if (view === 'channels') sources.push({ title: 'WiseTicks · 购买渠道', url: `${TICKS}/tools?view=paths&category=indices` });
  return {
    summary, sources, asOf: rows.every(row => row.asOf === first.asOf) ? first.asOf : null,
    data: {
      view, expectedDate: expected ?? null, partial, matched: products.length, fresh, rows,
      ...(view === 'channels' ? { agency: '东方财富基金接口，代销或平台展示', direct: null } : {}),
    },
    warnings: [
      isEtf ? premiumNote : quotaNote,
      ...(partial ? ['公开看板覆盖不完整，仅列出已取得的份额。'] : []),
      ...(!expected ? ['缺少看板目标日期，无法判断数据是否为最新。'] : []),
      ...(fresh < rows.length ? ['部分记录为历史、日期错位或待确认，请逐项核对 freshness 和日期。'] : []),
    ],
  };
}

export const fundTools = [
  defineTool(
    'get_etf_data', 'ETF 折溢价与 QDII 限购',
    '查 WiseTicks 公开看板和单只基金历史。场内折溢价按收盘价和公布净值计算，场外仅含代销渠道。仅 fresh 表示符合看板更新日期，历史记录不可用来确认当前申购状态。',
    query, { view: 'premium', code: '513100' }, getFundData,
  ),
  investmentTool,
];
