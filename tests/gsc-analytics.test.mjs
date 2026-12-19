import assert from 'node:assert/strict';
import test from 'node:test';
import { getSearchReport } from '../scripts/gsc-analytics.mjs';

const page = 'https://example.org/CaseSensitive?a=1&b=2';
const query = 'StarryBlu 转账';
const row = (keys, clicks = 3) => ({ keys, clicks, impressions: 20, ctr: clicks / 20, position: 4.75 });
const period = { start: '2024-02-28', end: '2024-03-01' };

test('默认按太平洋日期探测全站已定稿日，跨夏令时仍比较两个独立的 28 天', async () => {
  const calls = [];
  const report = await getSearchReport(async body => {
    calls.push(body);
    if (calls.length === 1) return { rows: [row(['2026-03-12']), row(['2026-03-10'])] };
    if (!body.dimensions.length) return { rows: [row([], calls.length === 2 ? 19 : 0)] };
    switch (body.dimensions.join(',')) {
      case 'date': return { rows: [row(['2026-03-12']), row(['2026-03-07'], 0)] };
      case 'query': return { rows: [row([query])] };
      case 'page': return { rows: [row([page])] };
      case 'query,page': return { rows: [row([query, page])] };
      default: assert.fail('unexpected dimension');
    }
  }, { now: new Date('2026-03-16T06:59:59Z') });
  assert.equal(calls.length, 7);
  assert.deepEqual(calls[0].dimensions, ['date']);
  assert.equal(calls[0].endDate, '2026-03-15');
  assert.equal(report.latest, '2026-03-12');
  assert.ok(calls.every(body => body.dataState === 'final' && body.type === 'web'));
  assert.equal(report.limit, 15);
  assert.deepEqual(report.current, {
    start: '2026-02-13', end: '2026-03-12', days: 28,
    totals: { clicks: 19, impressions: 20, ctr: 0.95, position: 4.75 },
  });
  assert.deepEqual(report.previous, {
    start: '2026-01-16', end: '2026-02-12', days: 28,
    totals: { clicks: 0, impressions: 20, ctr: 0, position: 4.75 },
  });
  assert.deepEqual(report.dates.map(d => d.date), ['2026-03-07', '2026-03-12']);
  assert.equal(report.dates[0].clicks, 0);
  assert.equal(report.pages[0].page, page);
  assert.equal(report.queries[0].query, query);
  assert.deepEqual(report.queryPages[0], { query, page, clicks: 3, impressions: 20, ctr: 0.15, position: 4.75 });
  assert.deepEqual(JSON.parse(JSON.stringify(report)), report);
  for (const body of calls) {
    assert.equal(body.aggregationType, body.dimensions.includes('page') ? 'auto' : 'byProperty');
    assert.ok(!body.dimensionFilterGroups);
  }
});

test('明确给出闰年起止日时跳过探测，精确筛选对每条请求都生效', async () => {
  const calls = [];
  const report = await getSearchReport(async body => {
    calls.push(body);
    if (!body.dimensions.length) return {};
    if (body.dimensions[0] === 'date') return { rows: [row(['2024-02-28']), row(['2024-02-29']), row(['2024-03-01'])] };
    const keys = body.dimensions.map(key => key === 'query' ? query : page);
    return { rows: body.dimensions[0] === 'page' ? [row(keys)] : [row(keys), row(keys, 1)] };
  }, { ...period, page, query, limit: '1' });
  assert.equal(calls.length, 6);
  assert.ok(calls.every(body => body.aggregationType === 'auto'));
  for (const body of calls) assert.deepEqual(body.dimensionFilterGroups, [{ groupType: 'and', filters: [
    { dimension: 'page', operator: 'equals', expression: page },
    { dimension: 'query', operator: 'equals', expression: query },
  ] }]);
  assert.equal(report.latest, null);
  assert.equal(report.current.days, 3);
  assert.equal(report.current.totals, null);
  assert.deepEqual(report.previous, { start: '2024-02-25', end: '2024-02-27', days: 3, totals: null });
  assert.deepEqual(report.truncated, { pages: false, queries: true, dates: false, queryPages: true });
  assert.equal(report.queries.length, 1);
  assert.equal(report.queryPages.length, 1);
  assert.equal(report.dates.length, 3);
});

test('搜索词没有数据时仍以站点日期为准，不伪造零值', async () => {
  const calls = [];
  const report = await getSearchReport(async body => {
    calls.push(body);
    return calls.length === 1 ? { rows: [{ keys: ['2026-11-03'] }] } : { rows: [] };
  }, { days: '7', query, now: new Date('2026-11-06T07:59:59Z') });
  assert.equal(calls[0].endDate, '2026-11-05');
  assert.ok(!calls[0].dimensionFilterGroups);
  assert.ok(calls.slice(1).every(body => body.dimensionFilterGroups[0].filters[0].expression === query));
  assert.equal(report.current.start, '2026-10-28');
  assert.equal(report.current.totals, null);
  assert.equal(report.previous.totals, null);
  assert.deepEqual(report.dates, []);
});

test('全站探测为空时不生成虚构日期，显式日期仍可单独查询', async () => {
  let calls = 0;
  const empty = await getSearchReport(async () => { calls++; return {}; });
  assert.equal(calls, 1);
  assert.equal(empty.latest, null);
  assert.equal(empty.current, null);
  assert.equal(empty.previous, null);
  const explicit = await getSearchReport(async () => ({}), { end: '2026-03-01', days: 1 });
  assert.equal(explicit.current.start, '2026-03-01');
  assert.equal(explicit.previous.start, '2026-02-28');
  assert.equal(explicit.previous.totals, null);
});

test('非法筛选或日期不会发送请求，接口错误不会变成零流量', async () => {
  let calls = 0;
  for (const options of [
    { start: '2026-02-29' }, { end: '13/02/2026' }, { start: '2026-04-01', end: '2026-03-01' },
    { page: '/path' }, { page: 'ftp://example.org/' }, { query: ' ' }, { query: 'x'.repeat(4097) },
    { limit: 25001 }, { limit: 0 }, { days: -2 }, { days: 1.5 },
  ]) await assert.rejects(getSearchReport(async () => { calls++; return {}; }, options));
  assert.equal(calls, 0);
  await assert.rejects(getSearchReport(async () => { throw new Error('quota'); }), /quota/);
  await assert.rejects(getSearchReport(async () => ({ error: {} })), /无效/);
  await assert.rejects(getSearchReport(async () => ({ rows: [{}] })), /维度/);
  await assert.rejects(getSearchReport(async () => ({ rows: [{ clicks: NaN }] }), period), /指标/);
});

test('列表达到单次请求上限时再探测一行，不请求超过上限的行数', async () => {
  const calls = [];
  const report = await getSearchReport(async body => {
    calls.push(body);
    if (body.dimensions.join() !== 'query') return {};
    return body.startRow ? { rows: [row(['last'])] } : { rows: Array(25_000).fill(row([query])) };
  }, { ...period, limit: 25_000 });
  assert.ok(calls.every(body => body.rowLimit <= 25_000));
  assert.equal(calls.find(body => body.startRow === 25_000).rowLimit, 1);
  assert.equal(report.queries.length, 25_000);
  assert.equal(report.truncated.queries, true);
});

test('指定网页和查询的设备对比共用精确筛选，保留指标和缺失设备', async () => {
  const calls = [];
  const result = await getSearchReport(async body => {
    if (body.dimensions[0] !== 'device') return {};
    calls.push(body);
    return body.startDate === period.start ? { rows: [row(['MOBILE'], 0), row(['DESKTOP'], 2)] } : {};
  }, { ...period, page, query, devices: true });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls.map(b => b.startDate), [period.start, result.previous.start]);
  for (const body of calls) {
    assert.equal(body.dataState, 'final');
    assert.equal(body.aggregationType, 'auto');
    assert.deepEqual(body.dimensionFilterGroups[0].filters.map(f => f.expression), [page, query]);
  }
  assert.deepEqual(result.devices.current[0], { device: 'MOBILE', clicks: 0, impressions: 20, ctr: 0, position: 4.75 });
  assert.equal(result.devices.current[1].clicks, 2);
  assert.deepEqual(result.devices.previous, []);
});
