import test from 'node:test';
import assert from 'node:assert/strict';
import { createArticleModuleLoader } from '../scripts/lib/article-validation.mjs';
import { fileURLToPath } from 'node:url';
import { inspectBody, publicCatalog } from '../scripts/geo-review.mjs';
import { mapPaths, reverseLinks, urlReport } from '../scripts/lib/public-urls.mjs';

const main = 'https://www.wise-invest.org';
const ticks = 'https://www.wise-etf.com';
const xml = (...links) => '<urlset>' + links.map(url => '<url><loc>' + url + '</loc></url>').join('') + '</urlset>';
const page = (path, extra = '') => '<head><link rel="canonical" href="' + main + path + '">' + extra + '</head><main><h1>计算器</h1>输入金额后查阅完整结果与说明</main>';
const listed = { listed: true, path: '/tools/compound-calculator' };

test('地图包含每个福利分类及公开路线，不收录预览、申请、外站启动器或未发布工具', () => {
  const load = createArticleModuleLoader(fileURLToPath(new URL('../', import.meta.url)));
  const catalog = publicCatalog(load);
  const has = path => Boolean(catalog.get(path)?.listed);
  for (const {slug} of load('app/perk/data.ts').perkSections) assert.ok(has('/perk/' + slug));
  const { requiresLoginForContent } = load('lib/content-access.ts');
  for (const {id} of load('lib/roadmaps-data.ts').roadmaps)
    assert.equal(has('/roadmap/' + id), !requiresLoginForContent('/roadmap/' + id));
  for (const path of ['/tools/asset-growth','/tools/god-mode/crypto-yields','/tools/roi-calculator']) assert.ok(has(path));
  for (const path of ['/vip','/guide/exchange-referral',listed.path,'/perk/bank']) assert.ok(has(path));
  for (const path of ['/vip/apply','/account','/point','/article513','/tools/token-scanner','/tools/values-corrector'])
    assert.equal(has(path), false);
});

test('一处首选网址，分享地址匹配，检查 HTML 和 HTTP 禁止索引指令', () => {
  const check = (html, headers) => inspectBody(html, listed, headers).urlErrors;
  assert.deepEqual(check(page(listed.path)), []);
  for (const html of [page('/tools'), page(listed.path, '<meta name="robots" content="noindex">'),
    page(listed.path, '<meta property="og:url" content="'+main+'">'), page(listed.path)+'<link rel="canonical" href="/">'])
    assert.ok(check(html).length);
  assert.ok(check(page(listed.path), new Headers({'x-robots-tag':'noindex'})).length);
});

test('地图核对识别缺失、新增、重复和越界网址，保留文集合法参数', async () => {
  const doc = '/anthology?person=duan&file=2025';
  assert.ok(mapPaths(xml(main + doc.replace('&','&amp;'))).has(doc));
  for (const map of [xml(main, main+'/'), xml(ticks), xml(main + '/login'), xml(main + doc), xml(main + '/questions?q=abc'), xml(main + '/vip#intro')])
    assert.throws(() => mapPaths(map));
  const report = await urlReport([], new Map([[listed.path,listed]]), xml(main+'/daily'), {ticksMap:xml(ticks+'/')});
  assert.deepEqual(report.地图缺少, [listed.path]);
  assert.deepEqual(report.仅地图列出, ['/daily']);
  assert.equal(report.异常数, 2);
});

test('跨站入口核对正式路径，保留交互参数，不请求网页中提供的外链', async () => {
  const macro = path => inspectBody(page(listed.path) + '<a href="' + ticks + path + '">日历</a>', listed).urlErrors;
  assert.deepEqual(macro('/stocks/macro'), []);
  assert.equal(macro('/stocks?view=macro').length, 1);
  const input = ['/hold/companies/MU','/hold?symbol=MU','/tools?view=cost','/etf?sort=premium&direction=desc',
    '/today/etf-premium','/hold/companies/MISSING','/api/premium_history/159941'];
  const html = page(listed.path) + input.map(path => '<a href="'+ticks+path+'">查看</a>').join('');
  const row = { path: listed.path, ...inspectBody(html, listed) };
  const calls = [];
  const report = await urlReport([row],new Map([[listed.path,listed]]),xml(main+listed.path),{
    live: true, request: async url => {
      calls.push(url);
      if (!url.endsWith('sitemap.xml')) return new Response('<head><link rel="canonical" href="'+url+'"></head><a href="'+main+listed.path+'">工具</a>');
      return new Response(xml(...['/hold/companies/MU','/hold','/etf'].map(path => ticks+path)));
    },
  });
  assert.equal(calls[0], ticks+'/sitemap.xml');
  assert.ok(calls.every(url => url.startsWith(ticks + '/') && !/MISSING|159941|symbol=/.test(url)));
  assert.equal(report.回链抽检目标, 1);
  assert.equal(report.跨站页面链接, 6);
  assert.ok(report.异常示例.some(([p]) => p.endsWith('/MISSING')));
  assert.equal(row.urlErrors.length, 2);
});

test('反向链接检测旧教程、失效文集及跳错页面的首选网址', async () => {
  const source = '<head><link rel="canonical" href="'+ticks+'/learn/etf"></head>';
  const check = path => reverseLinks(async () => source+'<a href="'+main+path+'">阅读</a>',
    new Set(['/articles/etf/qdii-premiums','/anthology']), ['/learn/etf']);
  assert.equal((await check('/articles/etf/qdii-premiums?series=nasdaq-investing#h-1')).errors.length, 0);
  assert.equal((await check('/articles/index/ammF22zK')).errors.length, 1);
  assert.equal((await check('/anthology?person=unknown')).errors.length, 1);
});
