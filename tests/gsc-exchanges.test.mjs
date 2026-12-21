import assert from 'node:assert/strict';
import test from 'node:test';
import { exchangeReport } from '../scripts/gsc-exchanges.mjs';
import { exchangeTargets } from '../scripts/gsc-pages.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { getArticlePaths, getArticleRoute } = loadTsModule('lib/article-routes.ts');
const host = 'https://www.wise-invest.org';
const [path, old] = getArticlePaths({ id: 'biance-guide' });
const row = (page, clicks, impressions, position, query) => ({ page: host + page, clicks, impressions, position, query });
const now = { start: '2026-12-13', end: '2026-12-19', days: 7, actual: 7, totals: {}, truncated: {},
  pages: [row(path, 1, 70, 10), row(old + '?from=sidebar', 0, 30, 5), row('/platforms/gate-card', 1, 20, 4),
    row(getArticleRoute({ id: 'okx-to-bitget-usdt' }), 1, 10, 3), row('/platforms/kraken', 0, 7, 9)],
  queryPages: [row(path, 0, 6, 5, '币安注册'), row(old, 0, 1, 12, '币安注册'),
    row('/platforms/kraken', 0, 3, 5, '海妖积分'), row('/platforms/gate-card', 1, 9, 4, 'Gate Card')],
};
const prior = { ...now, start: '2026-12-06', end: '2026-12-12', pages: [row(path, 4, 80, 11)],
  queryPages: [row(old, 1, 5, 10, '币安注册')] };
const report = (week = now, lastWeek = prior) => exchangeReport({
  day: { ...week, days: 1, actual: 1, start: week.end }, lastDay: { ...lastWeek, days: 1, actual: 1, start: lastWeek.end },
  week, lastWeek, month: week, lastMonth: lastWeek,
});

test('six product hubs with one landing per task, no wallet/card overlap or double counting shared tutorials', () => {
  const targets = [...exchangeTargets().values()];
  for (const brand of ['binance', 'bitget', 'okx', 'gate', 'bybit', 'kraken']) {
    for (const task of ['专题', '注册', '邀请码', '评测', '手续费']) {
      assert.equal(targets.filter(t => t.brand === brand && t.task === task).length, 1, brand + task);
    }
  }
  const r = report();
  assert.equal(r.最新日对上周同日.页面可比, true);
  const groups = r.最近7天.分组;
  assert.equal(groups.跨平台.页面.length, 1);
  for (const brand of ['gate', 'okx', 'bitget']) assert.equal(groups[brand].页面.length, 0);
  assert.ok(groups.gate.缺少明细.includes('注册'));
  assert.equal(groups.gate.主要搜索.length, 0);
  assert.deepEqual(groups.binance.页面[0].关注, ['展示多、点击少', '点击下降', '旧址仍有展示']);
  assert.equal(groups.binance.页面[0].平均排名, 8.5);
  assert.deepEqual(groups.binance.页面[0].变化, { 点击: -3, 展示: 20, 点击率百分点: -4, 排名数值: -2.5 });
  assert.equal(groups.binance.主要搜索[0].展示, 7);
  assert.equal(groups.binance.主要搜索[0].变化.点击, -1);
  assert.equal(groups.kraken.新增组合[0].词, '海妖积分');
  assert.equal(r.最近7天.积分与活动[0].网页, host + '/platforms/kraken');
  assert.ok(!JSON.stringify(r).includes('sidebar'));
});

test('partial periods and missing query pairs do not invent drops or newly acquired queries', () => {
  for (const patch of [{ actual: 4 }, { end: '2026-12-11' }, { truncated: { pages: true } }, { totals: null }]) {
    const weekly = report(now, { ...prior, ...patch }).最近7天;
    assert.equal(weekly.分组.binance.页面[0].变化, null);
    assert.equal(weekly.搜索组合可比, false);
  }
  const weekly = report(now, { ...prior, truncated: { queryPages: true } }).最近7天;
  assert.equal(weekly.页面可比, true);
  assert.equal(weekly.分组.kraken.主要搜索[0].本期新见组合, null);
  assert.deepEqual(weekly.分组.kraken.新增组合, []);
  assert.equal(weekly.分组.kraken.页面[0].变化, null);
});
