import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, readFile, readdir, rm, stat, symlink, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dailyReport } from '../scripts/gsc-daily.mjs';

const date = (label, n) => new Date(Date.parse(label) + n * 86400000).toISOString().slice(0, 10);
const row = (keys, clicks = 1, impressions = 80, position = 8) => ({ keys, clicks, impressions, ctr: clicks/impressions, position });

async function workspace(t) {
  const config = await mkdtemp(join(tmpdir(), 'gsc-test-'));
  t.after(() => rm(config, { recursive: true, force: true }));
  return config;
}

function simulate({ latest = '2024-03-12', clicks = 2, missing = false, truncate = false } = {}) {
  const requests = new Set();
  return async body => {
    assert.equal(body.type, 'web');
    assert.equal(body.dataState, 'final');
    assert.ok(!requests.has(JSON.stringify(body)), '重复调用');
    requests.add(JSON.stringify(body));
    const { startDate: start, endDate: end, dimensions, rowLimit } = body;
    const prior = end !== latest;
    if (rowLimit === 90 && dimensions[0] === 'date') return { rows: [row([latest]), row([date(latest, -1)])] };
    if (prior && missing) return {};
    const n = prior ? 6 : clicks;
    switch (dimensions.join(',')) {
      case 'date': {
        const rows = [];
        for (let d = start; d <= end; d = date(d, 1)) rows.push(row([d], n));
        return { rows };
      }
      case 'page': return { rows: [row(['https://example.org/test'], n), row(['https://example.org/rank'], 3, 13, 4)] };
      case 'query': return { rows: [
        row(['示例词'], n), ...prior ? [] : [row(['新增词'], 0, 500, 21)],
        ...truncate ? Array.from({ length: rowLimit }, (_, i) => row(['词' + i], 1, 2, 1)) : [],
      ] };
      case 'query,page': return { rows: [row(['示例词', 'https://example.org/test'], n)] };
      case '': return { rows: [row([], n, 200, 14)] };
      default: assert.fail('未知维度');
    }
  };
}

test('只读定稿数据按真实日期跨夏令时比较，快照保存全量明细', async t => {
  const config = await workspace(t);
  const result = await dailyReport(simulate(), config);
  assert.equal(result.数据截止日, '2024-03-12');
  assert.equal(result.时区, 'America/Los_Angeles');
  assert.equal(result.相比上次.状态, '首次记录');
  assert.equal(result.最新日对上周同日.对照期.起止, '2024-03-05');
  assert.equal(result.最近7天.本期.起止, '2024-03-06 至 2024-03-12');
  assert.equal(result.最近28天.对照期.起止, '2024-01-17 至 2024-02-13');
  assert.equal(result.最近7天.变化.点击, -4);
  assert.ok(result.主推交易所.最近7天.分组.kraken);
  assert.equal(result.候选.网页[0].点击变化, -4);
  assert.ok(result.候选.网页[1].原因.includes('排名第4至15'));
  assert.equal(result.候选.搜索词[1].点击变化, null);
  assert.ok(result.候选.搜索词[1].原因.includes('展示多、点击率低'));
  assert.equal((await stat(result.快照)).mode & 0o777, 0o600);
  assert.equal((await stat(join(config, 'daily'))).mode & 0o777, 0o700);
  const snapshot = JSON.parse(await readFile(result.快照, 'utf8'));
  for (const key of ['day','lastDay','week','lastWeek','month','lastMonth']) {
    assert.deepEqual(snapshot[key].queryPages[0].query, '示例词');
    assert.equal(snapshot[key].dates.length, snapshot[key].days);
    assert.equal(snapshot[key].totals.position, 14);
  }
});

test('重复执行不重复落盘，同日修订、跨日变化与接口回退分开处理', async t => {
  const config = await workspace(t);
  const initial = await dailyReport(simulate(), config);
  const next = await dailyReport(simulate(), config);
  assert.equal(initial.快照, next.快照);
  assert.equal(next.相比上次.状态, '无新数据');
  const corrected = await dailyReport(simulate({ clicks: 0 }), config);
  assert.equal(corrected.相比上次.状态, '同日修订');
  assert.equal(corrected.相比上次.单日变化.点击, -2);
  const latest = await dailyReport(simulate({ latest: '2024-03-13', clicks: 5 }), config);
  assert.equal(latest.相比上次.状态, '新增数据');
  assert.equal(latest.相比上次.单日变化.点击, 5);
  await assert.rejects(dailyReport(simulate(), config), /早于/);
  assert.deepEqual((await readdir(join(config, 'daily'))).sort(), ['2024-03-12.json', '2024-03-13.json']);
});

test('缺失历史不补零，截断维度明确标记，接口失败不覆盖旧快照', async t => {
  const config = await workspace(t);
  assert.equal((await dailyReport(async () => ({}), config)).快照, null);
  assert.deepEqual(await readdir(config), []);
  const partial = await dailyReport(simulate({ missing: true, truncate: true }), config);
  assert.equal(partial.最近28天.变化, null);
  assert.equal(partial.最近28天.对照期.点击, null);
  assert.ok(partial.候选.网页.every(r => r.点击变化 === null));
  assert.ok(partial.截断明细.some(name => name.endsWith('queries')));
  const content = await readFile(partial.快照, 'utf8');
  const base = simulate();
  await assert.rejects(dailyReport(async body => {
    if (body.dimensions[0] === 'page') throw Error('API 异常');
    return base(body);
  }, config), /API 异常/);
  assert.equal(await readFile(partial.快照, 'utf8'), content);
});

test('拒绝把快照写到目录软链接中', async t => {
  const config = await workspace(t);
  const elsewhere = join(config, 'elsewhere');
  await mkdir(elsewhere, {mode: 0o700});
  await symlink(elsewhere, join(config,'daily'));
  await assert.rejects(dailyReport(simulate(), config), /私有目录/);
  assert.deepEqual(await readdir(elsewhere), []);
});

test('日检查同时生成不含原始查询的两个主站复盘窗口', async t => {
  const result = await dailyReport(simulate(), await workspace(t));
  assert.equal(result.主站复盘.近7天.周期, result.最近7天.本期.起止);
  assert.equal(result.主站复盘.近28天.周期, result.最近28天.本期.起止);
  assert.ok(!JSON.stringify(result.主站复盘).includes('示例词'));
});

test('离线周报复用最新定稿快照，不导出搜索词、不联网、不改变快照', async t => {
  const { weeklyReport } = await import('../scripts/gsc-weekly.mjs');
  const config = await workspace(t);
  const data = await dailyReport(simulate({ latest: '2026-12-17' }), config);
  const before = await readFile(data.快照, 'utf8');
  const text = await weeklyReport(config);
  assert.match(text, /Wise Invest 搜索周报 · 2026-12-17/);
  assert.match(text, /2026-12-11 至 2026-12-17/);
  assert.match(text, /主推交易所近 7 天/);
  for (const name of ['币安 Binance', 'OKX 欧易', 'Bitget 交易所', 'Bybit 交易所', 'Kraken 海妖', 'Gate 交易所'])
    assert.ok(text.split('## 本周优先检查')[0].includes('| ' + name + ' |'), name);
  assert.match(text, /产品与主教程核对清单/);
  assert.doesNotMatch(text, /示例词|新增词|example.org/);
  assert.equal(await readFile(data.快照, 'utf8'), before);
  await symlink(data.快照, join(config, 'daily', '2026-12-18.json'));
  await assert.rejects(weeklyReport(config), /私有目录/);
});
