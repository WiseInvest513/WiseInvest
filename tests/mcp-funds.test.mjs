import assert from 'node:assert/strict';
import test from 'node:test';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const today = '2026-12-18';
const previous = '2026-12-17';
const etf = {
  code: '513100', name: '国泰纳斯达克100ETF', tracking_index: '纳斯达克100',
  market_price: 2.145, nav: 1.8307, premium: 17.17,
  premium_quote_as_of: today + 'T15:34:58+08:00', premium_nav_as_of: previous,
  premium_snapshot_status: 'fresh', premium_alignment: 'expected_lag',
  privateHoldings: 'VIP_ONLY',
};
const fund = {
  code: '017091', name: '示例联接A', code_c: '017093', subscription_as_of: today,
  subscription_snapshot_status: 'fresh', subscription_status: 'limited', daily_limit_cny: 500,
  subscription_channels: {
    agency: { channel: 'agency', as_of: today, snapshot_status: 'fresh', status: 'limited', daily_limit_cny: 500, note: 'VIP_ONLY' },
    direct: { status: 'VIP_ONLY', daily_limit_cny: 123456 },
  },
};
function load({ etfs = [etf], funds = [fund], archive, etfMeta = {} } = {}) {
  const paths = [];
  const loader = createTsLoader({
    './ticks': { ticks: async path => {
      paths.push(path);
      if (path === '/api/daily-board') return {
        expected: { fund_subscription_date: today, etf_close_date: today },
        etfs: { data: etfs, status: 'fresh', ...etfMeta }, funds: { data: funds, status: 'fresh' },
        vip: 'VIP_ONLY',
      };
      assert.ok(archive, 'unexpected external request');
      return archive;
    } },
  });
  const [query, calculator] = loader('lib/mcp/funds.ts').fundTools;
  return { paths, query, calculator, calc: scenario => calculator.run({ scenario }) };
}

test('ETF rows use individual dates, alignment and freshness, including an actual zero premium', async () => {
  const { query, paths } = load({ etfs: [
    { ...etf, code: '513101', premium_alignment: 'misaligned' },
    { ...etf, code: '513102', premium_quote_as_of: previous, market_price: etf.nav, premium: 0, premium_alignment: 'aligned' },
    { ...etf, code: '513103', premium_nav_as_of: null },
    etf,
  ] });
  const result = await query.run({ view: 'premium', keyword: '纳斯达克 100' });
  assert.deepEqual(paths, ['/api/daily-board']);
  assert.equal(result.asOf, null, 'mixed dates must not inherit a common timestamp');
  assert.deepEqual(result.data.rows.map(r => [r.freshness, r.premiumPct]), [
    ['fresh', 17.17], ['stale', 0], ['misaligned', 17.17], ['unavailable', null],
  ]);
  assert.equal(result.data.rows[0].crossDate, true);
  assert.match(result.summary, /17.17%.*2026-12-18.*2026-12-17/);
  assert.doesNotMatch(JSON.stringify(result), /VIP_ONLY/);
});

test('single matches lead with the matching share, even for a keyword; a truncated list still leads with comparison', async () => {
  const { query } = load({ etfs: [etf, { ...etf, name: '示例ETF', code: '159941' }] });
  for (const args of [{ code: '159941' }, { keyword: '示例' }]) {
    const result = await query.run({ view: 'premium', ...args });
    assert.equal(result.sources[0].url, 'https://www.wise-etf.com/etf/159941');
    assert.match(result.sources[0].title, /159941 示例ETF/);
    assert.equal(result.data.rows[0].sourceUrl, result.sources[0].url);
    assert.match(result.summary, /2026-12-18.*2026-12-17.*跨日对照.*净值披露节奏/);
  }
  const channels = await query.run({ view: 'channels', code: fund.code });
  assert.equal(channels.sources[0].url, 'https://www.wise-etf.com/fund/017091');
  assert.ok(channels.sources.some(item => item.url.includes('view=paths')));
  for (const limit of [1, 2]) {
    const list = await query.run({ view: 'premium', limit });
    assert.match(list.sources[0].url, /view=query&kind=etfs/);
    assert.equal(list.data.matched, 2);
    for (const row of list.data.rows) assert.equal(row.sourceUrl, 'https://www.wise-etf.com/etf/' + row.code);
  }
});

test('only the board can confirm an expected lag for a fresh snapshot with an earlier NAV', async () => {
  for (const [changes, expected] of [
    [{ premium_alignment: undefined }, 'stale'],
    [{ premium_snapshot_status: 'stale' }, 'stale'],
    [{ premium_nav_as_of: '2026-12-19' }, 'misaligned'],
    [{ premium_status: 'misaligned' }, 'misaligned'],
    [{ premium: null }, 'unavailable'],
    [{ premium_nav_as_of: today, premium_alignment: 'aligned' }, 'fresh'],
  ]) {
    const result = await load({ etfs: [{ ...etf, ...changes }] }).query.run({ view: 'premium' });
    assert.equal(result.data.rows[0].freshness, expected);
    assert.doesNotMatch(result.summary, /符合看板预期/);
  }
});

test('quota and channel results retain only the public agency, with no cross-share inference', async () => {
  const stale = { ...fund, code: '017092', subscription_snapshot_status: 'stale' };
  const unavailable = { ...fund, code: '017094', subscription_as_of: null, subscription_channels: null };
  const { query, paths } = load({ funds: [stale, unavailable, fund] });
  const result = await query.run({ view: 'channels' });
  assert.equal(result.data.direct, null);
  assert.deepEqual(result.data.rows.map(row => [row.freshness, row.dailyLimitCny]), [
    ['fresh', 500], ['stale', 500], ['unavailable', null],
  ]);
  assert.doesNotMatch(JSON.stringify(result), /VIP_ONLY|123456/);
  const old = await query.run({ view: 'quota', code: '017092' });
  assert.match(old.summary, /历史参考/);
  await assert.rejects(query.run({ view: 'quota', code: '017093' }), /未找到/);
  assert.deepEqual(paths, Array(3).fill('/api/daily-board'));
});

test('histories require a matching public product and reject path/parameter injection', async () => {
  const { paths, query } = load();
  for (const args of [
    { view: 'premium_history' }, { view: 'premium_history', code: '../017091' },
    { view: 'premium_history', code: '513100', refresh: true },
    { view: 'quota', limit: 10000 }, { view: 'quota', code: 17091 }, { view: 'holdings' },
  ]) await assert.rejects(query.run(args));
  assert.deepEqual(paths, []);
  await assert.rejects(query.run({ view: 'premium_history', code: fund.code }), /未找到/);
  assert.deepEqual(paths, ['/api/daily-board']);
});

test('unknown channels or malformed source dates cannot produce current values', async () => {
  const { query } = load({
    funds: [
      { ...fund, subscription_channels: { direct: fund.subscription_channels.direct } },
      { ...fund, code: '017092', subscription_caliber: 'direct' },
    ],
    etfs: [{ ...etf, premium_nav_as_of: '2026-02-31' }],
  });
  const channels = await query.run({ view: 'channels' });
  assert.equal(channels.data.fresh, 0);
  assert.ok(channels.data.rows.every(row => row.status === 'unknown' && row.dailyLimitCny === null));
  const premium = await query.run({ view: 'premium', keyword: '纳指 100' });
  assert.equal(premium.data.rows[0].freshness, 'unavailable');
  assert.equal(premium.data.rows[0].premiumPct, null);
});

test('premium history uses full dates and same-day NAV, sorted and bounded', async () => {
  const point = { full_date: previous, premium: 15.15, nav: 1.8307, market_price: 2.108, basis: 'same_day_close_vs_same_day_nav' };
  const { query, paths } = load({ archive: {
    source: 'cache', data: [
      { ...point, full_date: '2026-12-16' }, { ...point, full_date: today, basis: 'unknown' },
      { ...point, full_date: null, date: '12/19' }, point,
    ],
  } });
  const result = await query.run({ view: 'premium_history', code: etf.code, limit: 1 });
  assert.deepEqual(paths, ['/api/daily-board', '/api/premium_history/513100']);
  assert.equal(result.asOf, previous);
  assert.equal(result.sources[0].url, 'https://www.wise-etf.com/etf/513100');
  assert.deepEqual(result.data.points, [{ asOf: previous, premiumPct: 15.15, marketPriceCny: 2.108, navCny: 1.8307 }]);
  const reference = load({ archive: { source: 'reference', data: [point] } });
  assert.equal((await reference.query.run({ view: 'premium_history', code: etf.code })).data.points.length, 0);
});

test('subscription history skips direct sales and does not synthesize a suspended quota', async () => {
  const { query, paths } = load({ archive: {
    source: 'lkg', code: fund.code, events: ['VIP_ONLY'], data: [
      { date: today, channel: 'direct', status: 'open', daily_limit_cny: 123456 },
      { date: previous, channel: 'agency', status: 'suspended', daily_limit_cny: 800 },
    ],
  } });
  const result = await query.run({ view: 'subscription_history', code: fund.code });
  assert.deepEqual(paths, ['/api/daily-board', '/api/subscription_history/017091']);
  assert.equal(result.asOf, previous);
  assert.equal(result.data.points[0].dailyLimitCny, null);
  assert.match(result.summary, /暂停申购/);
  assert.doesNotMatch(JSON.stringify(result), /VIP_ONLY|123456/);
});

test('DCA uses effective annual growth and month-end deposits, including zero and negative rates', async () => {
  const { calc, calculator, paths } = load();
  const example = await calculator.run(calculator.example);
  assert.equal(example.data.endBalance, 487420.33);
  const base = { kind: 'dca', monthlyContribution: 100, years: 1, annualReturn: 0 };
  const zero = await calc({ ...base, target: 1200.01 });
  assert.equal(zero.data.endBalance, 1200);
  assert.equal(zero.data.requiredMonthly, 100.01);
  const negative = await calc({ ...base, monthlyContribution: 0, initialPrincipal: 1000, annualReturn: -10, target: 900 });
  assert.equal(negative.data.endBalance, 900);
  assert.equal(negative.data.requiredMonthly, 0);
  assert.equal(negative.data.gain, -100);
  assert.deepEqual(paths, []);
});

test('compound, fee, currency and entry costs match their stated conventions', async () => {
  const { calc, paths } = load();
  const compound = await calc({ kind: 'compound', principal: 1000, monthlyContribution: 100, years: 1, annualRate: 12 });
  let balance = 1000;
  for (let month = 0; month < 12; month++) balance = (balance + 100) * 1.01;
  assert.equal(compound.data.endBalance, Number(balance.toFixed(2)));
  const fees = await calc({ kind: 'fees', amount: 1000, years: 2, growth: 0, feeA: 0, feeB: 1 });
  assert.equal(fees.data.differenceAminusB, 19.9);
  const fx = await calc({ kind: 'fx', amount: 10000, start: 7.2, end: 7, growth: 10 });
  assert.equal(fx.data.finalCny, 77000);
  assert.equal(fx.data.fxContributionCny, -2200);
  const entry = await calc({ kind: 'entry', amount: 10000, subscribe: 0.1, premium: 1, commission: 0.03, minimum: 5 });
  assert.equal(entry.data.commissionCny, 5);
  assert.equal(entry.data.fundCost, 9.99);
  assert.equal(entry.data.etfCost, 103.96);
  assert.deepEqual(paths, []);
});

test('stocks, crypto and APR conversion are local math only', async () => {
  const { calc, paths } = load();
  const plan = { perShare: 0.005, minimum: 1, other: 0.2 };
  const stocks = await calc({ kind: 'stocks', price: 100, shares: 100, planA: plan, planB: { ...plan, minimum: 0 } });
  assert.equal(stocks.data.roundTripUsdA, 2.4);
  assert.equal(stocks.data.breakEvenUsdB, 100.014);
  const crypto = await calc({ kind: 'crypto', amount: 1000, fee: 0.1, slippage: 0, transfer: 2 });
  assert.equal(crypto.data.totalCost, 3);
  const apy = await calc({ kind: 'yield', amount: 1000, mode: 'apr', rate: 12, periods: 12 });
  const apr = await calc({ kind: 'yield', amount: 1000, mode: 'apy', rate: apy.data.apyPct, periods: 12 });
  assert.equal(apy.data.apyPct, 12.68250301);
  assert.equal(apr.data.aprPct, 12);
  assert.deepEqual(paths, []);
});

test('invalid, oversized and cross-scenario inputs fail without reading the network', async () => {
  const { calc, calculator, paths } = load();
  const valid = calculator.example.scenario;
  for (const input of [
    { ...valid, years: 1.25 }, { ...valid, annualReturn: Infinity }, { ...valid, years: 61 },
    { ...valid, years: 60, annualReturn: 100 }, { ...valid, annualRate: 1 },
    { kind: 'fx', amount: 1, start: 0, end: 7, growth: 1 },
    { kind: 'crypto', amount: 1, fee: 1, slippage: 0, transfer: 2 },
    { kind: 'entry', amount: 1, subscribe: 0, premium: 0, commission: 0, minimum: 5 },
  ]) await assert.rejects(calc(input));
  assert.deepEqual(paths, []);
});

test('看板不完整、不可用或重复时不会把旧行情算成当前完整覆盖', async () => {
  const query = { view:'premium' };
  const stale = await load({etfMeta:{status:'stale',count:2}}).query.run(query);
  assert.equal(stale.data.fresh,0);
  assert.equal(stale.data.partial,true);
  assert.ok(stale.sources.some(item=>item.url.endsWith('/etf/513100')));
  await assert.rejects(load({etfMeta:{status:'unavailable'}}).query.run(query),/不可用/);
  await assert.rejects(load({etfs:[etf,etf]}).query.run(query),/重复/);
  const invalid = await load({etfs:[{...etf,premium:0}]}).query.run(query);
  assert.equal(invalid.data.rows[0].premiumPct,null);
  assert.equal(invalid.data.rows[0].freshness,'unavailable');
});
