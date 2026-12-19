import assert from 'node:assert/strict';
import test from 'node:test';
import { searchFollowup } from '../scripts/gsc-followup.mjs';
import { loadTsModule } from './helpers/load-ts-module.mjs';

const { getArticlePaths } = loadTsModule('lib/article-routes.ts');
const [current, previous, ...others] = getArticlePaths({ id: 'biance-guide' });
const host = 'https://www.wise-invest.org';
const path = '/perk/broker';
const row = (page, clicks, impressions, position = 8) => ({ page, clicks, impressions, position });
function sample(start, end, pages, days = 7) {
  return { start, end, days, actual: days, totals: {}, pages, truncated: { pages: false, dates: false } };
}
function weekly(week, lastWeek) {
  return searchFollowup({ week, lastWeek, month: week, lastMonth: lastWeek }).近7天;
}

test('归并正式、历史、短链和参数页，排名按展示加权，排除其他域与静态资源', () => {
  const now = sample('2026-12-11', '2026-12-17', [
    row(host + current + '?series=private', 0, 20, 10), row('https://wise-invest.org' + previous + '#h-1', 1, 40, 6),
    row(host + others.at(-1), 0, 20, 10), row(host + '/_next/static/test', 0, 900),
    row('https://vip.wise-invest.org' + current, 0, 300), row(host + '/perk', 0, 400, 22),
    row(host + '/else', 1, 50), row(host + '/low', 0, 19),
  ]);
  const result = weekly(now, sample('2026-12-04', '2026-12-10', [row(host + current, 3, 30)]));
  assert.deepEqual(result.高展示低点击.map(r => r.网页), [host + current, host + '/perk']);
  assert.deepEqual(result.仍有旧址展示, result.点击下降);
  assert.deepEqual(result.点击下降[0], {
    网页: host + current, 类型: '文章', 展示: 80, 点击: 1, 点击变化: -2, 点击率: '1.25%', 平均排名: 8, 旧址展示: 60, 旧址点击: 1,
  });
  assert.ok(!JSON.stringify(result).includes('private'));
  assert.equal(result.高展示低点击[1].点击变化, null);
});

test('两期非连续、明细被截断、未取到指标和无对照页均不推算下降', () => {
  const now = sample('2026-12-11', '2026-12-17', [row(host + current, 0, 100)]);
  const prior = sample('2026-12-04', '2026-12-10', [row(host + current, 5, 100)]);
  for (const patch of [{ actual: 5 }, { truncated: { pages: true } }, { totals: null }, { end: '2026-12-08' },
    { pages: [row(host + current, null, 100)] }, { pages: [] }]) {
    const r = weekly(now, { ...prior, ...patch });
    assert.deepEqual(r.点击下降, []);
    assert.equal(r.高展示低点击[0].点击变化, null);
  }
  assert.deepEqual(weekly({ ...now, truncated: { pages: true } }, prior).高展示低点击, []);
});

test('券商福利避开部分观察日和跨版本对照，满两期后才显示点击变化', () => {
  const before = sample('2026-12-13', '2026-12-19', [row(host + path, 4, 500)]);
  const first = sample('2026-12-20', '2026-12-26', [row(host + path, 2, 500)]);
  const second = sample('2026-12-27', '2027-01-02', [row(host + path, 1, 500)]);
  const baseline = weekly(before, sample('2026-12-06', '2026-12-12', []));
  assert.equal(baseline.券商福利.状态, '等待完整观察期');
  assert.equal(baseline.券商福利.首个完整窗口截至, first.end);
  assert.deepEqual(baseline.高展示低点击, []);
  assert.equal(weekly(first, before).券商福利.当前窗口.点击变化, null);
  assert.equal(weekly(second, first).券商福利.当前窗口.点击变化, -1);
  assert.equal(weekly({ ...second, pages: [] }, first).券商福利.当前窗口, null);
});
