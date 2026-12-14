import assert from 'node:assert/strict';
import test from 'node:test';
import { deployment, review } from '../scripts/seo-review.mjs';

test('官网检查分别识别未列、已列但打不开、跳转、规范地址错误与禁止索引', async () => {
  const origin = 'https://www.wise-invest.org';
  const paths = ['/platforms', '/platforms/old', '/platforms/new', '/platforms/questions',
    '/platforms/other', '/platforms/redirect', '/platforms/timeout'];
  const requests = [];
  const site = await deployment(paths, async (url, options) => {
    assert.equal(options.redirect, 'manual');
    requests.push(url);
    if (url === origin + '/sitemap.xml') return new Response(
      ['https://elsewhere.invalid/platforms/new', ...[paths[0], paths[1], paths[3], paths[4], '/platforms/extra'].map(s => origin+s)]
        .map(loc => '<url><loc>' + loc + '</loc></url>').join(''));
    if (url.endsWith('/timeout')) throw Error('timeout');
    if (url.endsWith('/redirect')) return new Response(null, {status: 301});
    if (url.endsWith('/old')) return new Response(null, {status: 404});
    if (url.endsWith('/other')) return new Response('<link rel="canonical" href="' + origin + '/platforms">');
    return new Response('<link href="' + url + '" rel="canonical">' +
      (url.endsWith('/questions') ? '<meta content="noindex, follow" name="robots">' : ''));
  });
  assert.deepEqual(requests, ['/sitemap.xml', ...paths].map(path => origin + path));
  assert.equal(site.官网返回200数量, 4);
  assert.deepEqual(site.已上线但地图未列, ['/platforms/new']);
  assert.deepEqual(site.官网返回404, ['/platforms/old']);
  assert.deepEqual(site.仅官网地图列出, ['/platforms/extra']);
  assert.deepEqual(site.需复查, [['/platforms/redirect', 301], ['/platforms/timeout', null]]);
  assert.deepEqual(site.规范网址或索引标记异常, [
    ['/platforms/questions', { canonical: origin + '/platforms/questions', noindex: true }],
    ['/platforms/other', { canonical: origin + '/platforms', noindex: false }],
  ]);
});

test('站点地图加载失败或格式不匹配时不推断整站 404', async () => {
  await assert.rejects(deployment(['/platforms'], async () => new Response(null, {status: 502})), /HTTP 502/);
  await assert.rejects(deployment(['/platforms'], async () => new Response('<html>')), /未识别/);
});

test('问答中心只检查独立页面，搜索和筛选参数不计入站点地图', async () => {
  const origin = 'https://www.wise-invest.org';
  const paths = ['/platforms', '/questions', '/questions/crs', '/questions/c2c'];
  const report = await deployment(paths, async url => url.endsWith('/sitemap.xml')
    ? new Response([...paths, '/questions?q=binance'].map(path => '<loc>' + origin + path + '</loc>').join(''))
    : new Response('<link rel="canonical" href="' + url + '">'));
  assert.equal(report.官网返回200数量, paths.length);
  assert.equal(report.官网地图产品相关网址数, 1);
  assert.equal(report.官网地图问答中心网址数, 3);
  assert.deepEqual(report.已上线但地图未列, []);
  assert.deepEqual(report.仅官网地图列出, []);
});

test('按优先级执行，某项出错时保留错误并继续每日 API 检查和问答验证', async () => {
  const order = [];
  const result = await review({
    live: true,
    test: files => {
      order.push(files[0]);
      if (files[0] === 'platforms') throw Error('目录异常');
      if (files[0] === 'platform-questions') assert.ok(files.includes('question-directory'));
      return { 通过: 1 };
    },
    checkSite: async paths => {
      order.push('site');
      assert.equal(new Set(paths).size, paths.length);
      assert.ok(paths.includes('/platforms/questions'));
      for (const path of ['/questions', '/questions/crs', '/questions/c2c']) assert.ok(paths.includes(path));
      return { 官网返回404: [] };
    },
    google: async args => { order.push(...args); return { 数据截止日: '2026-12-12' }; },
  });
  assert.deepEqual(order, ['platforms', 'site', 'platform-reading-links', 'platform-compare',
    'platform-review', 'daily', 'platform-questions']);
  assert.equal(result.步骤[0].异常, '目录异常');
  assert.deepEqual(result.步骤[1].官网返回404, []);
  assert.equal(result.步骤.at(-2).数据截止日, '2026-12-12');
  assert.equal(result.步骤.at(-1).通过, 1);
});

test('默认只做本地检查，不联网或读写搜索快照', async () => {
  let calls = 0;
  const online = () => { calls++; };
  const result = await review({test: () => ({ 通过: 1 }), google: online, checkSite: online});
  assert.equal(calls, 0);
  assert.deepEqual(result.步骤.map(item => item.项目.slice(0, 2)), ['P0','P0','P1','P1','P1','P2']);
  assert.match(result.步骤.at(-2).状态, /离线/);
});
