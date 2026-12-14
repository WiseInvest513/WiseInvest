import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregate, analyze, classify, outputPath, report } from '../scripts/gsc-export-report.mjs';
import { createArticleModuleLoader } from '../scripts/lib/article-validation.mjs';

const load = createArticleModuleLoader(process.cwd());
const { getArticlePaths } = load('lib/article-routes.ts');
const [current, previous, ...others] = getArticlePaths({ id: 'biance-guide' });
const host = 'https://www.wise-invest.org';
const data = {
  过滤器: [['搜索类型', '网页']],
  图表: [['2025-01-01', 8, 30, 0.27, 9]],
  设备: [['桌面', 8, 30, 0.27, 9]],
  查询数: [['币安', 2, 5, 0.4, 3]],
  网页: [
    [host + previous + '?series=demo', 4, 24, 0.17, 10],
    [host + current + '#h-1', 2, 6, 0.33, 5],
    [host + '/platforms/kraken', 2, 4, 0.5, 4],
  ],
};

test('历史路径、短链和锚点按注册表归一，保留原始网址且不混入子域', () => {
  for (const path of [current, previous, ...others]) {
    const row = classify(host + path + '?series=one#h-2');
    assert.equal(row.key, host + current);
    assert.equal(row.legacy, path !== current);
    assert.equal(row.url, host + path + '?series=one#h-2');
  }
  assert.equal(classify('https://vip.wise-invest.org' + current).type, '其他主机');
  assert.equal(classify(host + '/articles/unknown').type, '主站其他页面');
  assert.equal(classify(host + '/_next/static/example.js').type, '静态资源');
});

test('按展示加权并重算点击率，不把查询点击归给同名专题或主教程', () => {
  const { products, days, pages, queries, articles } = analyze(data);
  assert.equal(aggregate(days).impressions, 30);
  assert.equal(aggregate(pages).impressions, 34);
  assert.equal(aggregate(queries).impressions, 5);
  assert.equal(articles.length, 1);
  const p = products.find(item => item.key.endsWith('/binance'));
  assert.equal(p.landing, undefined);
  assert.equal(p.tutorial.position, 9);
  assert.equal(p.tutorial.clicks, 6);
  assert.equal(p.tutorial.ctr, 0.2);
  assert.equal(p.tutorial.canonicalPresent, false);
  assert.equal(p.tutorial.variants, 2);
  assert.equal(aggregate([]).ctr, null);
  assert.equal(aggregate([]).position, null);
});

test('识别异常指标、重复维度和仓库内输出', () => {
  assert.throws(() => analyze({ ...data, 网页: [...data.网页, data.网页[0]] }), /重复/);
  assert.throws(() => analyze({ ...data, 查询数: [['abc', null, 1, 0, 3]] }), /缺失/);
  assert.throws(() => outputPath('./report.md'), /仓库外/);
});

test('索引明细区分旧路径、标准页和不同日期，查询文本不会变成链接', () => {
  const md = report({
    data: { ...data, 查询数: [['[链接](url)|字', 1, 1, 1, 1]] }, files: [],
    detail: {
      元数据: [['问题名称', '已抓取 - 尚未编入索引']],
      图表: [['2025-01-02', 2]],
      表格: [[host + previous, '2025-01-03'], [host + current + '?series=one', '2025-01-02']],
    },
  });
  assert.match(md, /2025-01-02 的图表/);
  assert.match(md, /最晚抓取日期为 2025-01-03/);
  assert.match(md, /0 行直接指向当前标准地址/);
  assert.ok(md.includes('| 文章 | 2 | 2 | 1 |'));
  assert.ok(!md.includes('[链接](url)'));
});
