import { createArticleModuleLoader } from '../scripts/lib/article-validation.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { deployment, inspectPage, readingProbes, review } from '../scripts/seo-review.mjs';

test('规范链接必须唯一且在初始 head，脚本中的标签不计入', () => {
  const url = 'https://www.wise-invest.org/articles/etf/demo';
  const tag = '<link href="' + url + '" rel="canonical">';
  const check = (head, body) => inspectPage('<html><head>' + head + '</head><body>' + body + '</body></html>', new Headers(), url);
  assert.equal(check(tag, '<script>' + tag + '</script>'), undefined);
  assert.deepEqual(check('', tag).规范标签数, { head: 0, total: 1 });
  assert.deepEqual(check(tag, tag).规范标签数, { head: 1, total: 2 });
  assert.deepEqual(check(tag + tag, '').规范标签数, { head: 2, total: 2 });
  assert.equal(check(tag + '<meta name="robots" content="noindex">', '').noindex, true);
  assert.equal(inspectPage('<head>' + tag + '</head>', new Headers({'x-robots-tag':'noindex'}), url).noindex, true);
});

test('系列参数只作入口，文集年份属于规范网址，加载提示不算正文', async () => {
  const origin = 'https://www.wise-invest.org';
  const article = '/articles/etf/demo';
  const doc = '/anthology?person=buffett&file=a&year=2022';
  const probes = [{ path: article + '?series=a', canonical: article }, { path: doc, canonical: doc, document: true }];
  const xml = s => s.replaceAll('&', '&amp;');
  const check = body => deployment(['/platforms'], async url => {
    if (url.endsWith('sitemap.xml')) return new Response(['/platforms', article, doc]
      .map(path => '<loc>' + origin + xml(path) + '</loc>').join(''));
    return new Response('<head><link rel="canonical" href="' + xml(url.split('?series')[0]) + '"></head>' + body);
  }, probes);
  assert.deepEqual((await check('<article><div data-large="false"><p>原文</p></div></article>')).阅读入口异常, []);
  const failure = (await check('<article><p>正在打开…</p></article>')).阅读入口异常;
  assert.equal(failure.length, 1);
  assert.equal(failure[0].缺少初始正文, true);
});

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
    if (url.endsWith('/other')) return new Response('<head><link rel="canonical" href="' + origin + '/platforms"></head>');
    return new Response('<head><link href="' + url + '" rel="canonical">' +
      (url.endsWith('/questions') ? '<meta content="noindex, follow" name="robots">' : '') + '</head>');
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
    : new Response('<head><link rel="canonical" href="' + url + '"></head>'));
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
    videos: async () => ({ 未在公开列表: ['removed'], 日期变化: [] }),
    market: async () => ({异常数:0}),
    browser: async (origin, catalog) => {
      assert.equal(origin, 'https://www.wise-invest.org');
      assert.ok(catalog.has('/roadmap/fund-flow'));
      return { 异常页数: 0 };
    },
    test: files => {
      order.push(files[0]);
      if (files[0] === 'platforms') throw Error('目录异常');
      if (files[0] === 'platform-questions') assert.ok(files.includes('question-directory'));
      return { 通过: 1 };
    },
    checkSite: async (paths, request, probes) => {
      assert.equal(probes.length, 9);
      assert.equal(probes.filter(p => p.document).length, 3);
      assert.ok(probes.some(p => p.path.includes('?series=') && !p.canonical.includes('?')));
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
  assert.equal(result.步骤[2].无脚本浏览器.异常页数, 0);
  assert.match(result.步骤.at(-3).异常, /视频/);
  assert.equal(result.步骤.at(-2).数据截止日, '2026-12-12');
  assert.equal(result.步骤.at(-1).通过, 1);
});

test('默认只做本地检查，不联网或读写搜索快照', async () => {
  let calls = 0;
  const online = () => { calls++; };
  const result = await review({test: () => ({ 通过: 1 }), google: online, checkSite: online, videos: online});
  assert.equal(calls, 0);
  assert.deepEqual(result.步骤.map(item => item.项目.slice(0, 2)), ['P0','P0','P1','P1','P1','P2']);
  assert.match(result.步骤.at(-2).状态, /离线/);
});

test('阅读抽检从已登记的文章 ID 生成普通和系列链接', () => {
  const load = createArticleModuleLoader(process.cwd());
  const probes = readingProbes(load);
  const hsbc = '/articles/cross-border/hsbc-account';
  assert.deepEqual(probes.filter(p => p.canonical === hsbc).map(p => p.path),
    [hsbc, hsbc + '?series=us-stock-zero-to-one']);
  assert.throws(() => readingProbes(path => path === 'lib/article-routes.ts'
    ? { ...load(path), articleUrlRegistry: {} } : load(path)), /文章 ID 未登记/);
});
