import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPublic, inspectBody, localOrigin, publicCatalog, summarize } from '../scripts/geo-review.mjs';
import { deployment, inspectPage } from '../scripts/seo-review.mjs';

const text = '<h1>开户材料</h1><p>按银行要求核对身份证明及签署地点。</p><a href="/witness">查看网点</a>';
const main = body => '<main>' + body + '</main>';

test('脚本、隐藏副本和模板里的内容不能替代可读正文', () => {
  for (const content of [
    '<script type="application/ld+json">' + text + '</script>',
    '<template>' + text + '</template>', '<div hidden id="S:0">' + text + '</div>',
    '<div aria-hidden="true">' + text + '</div>', '<div class="hidden">' + text + '</div>',
    '<div style="color: blue; display: none !important">' + text + '</div>',
    '<div style="visibility:hidden">' + text + '</div>',
  ]) {
    const report = inspectBody(main('加载中...' + content));
    assert.ok(report.issue);
    assert.equal(report.links, 0);
  }
  assert.ok(inspectBody('<div hidden>' + main(text) + '</div>').issue);
  assert.ok(inspectBody(main('<h1>路线中心</h1><nav>查看全部其他市场数据和市场故事</nav>正在加载…')).issue);
  assert.ok(inspectBody(main('加载中...') + '<div hidden id="S:0">' + text + '</div>').issue);
  assert.ok(inspectBody(main('<h1></h1><p>没有标题也不应该被当作正常的页面。</p>')).issue);
});

test('允许图像替代标题和小部件等待状态，保留真实文本与链接', () => {
  const report = inspectBody(main(text + '<p>行情正在加载中</p><div hidden>' + text + '</div>'));
  assert.equal(report.links, 1);
  assert.equal(report.issue, undefined);
  assert.equal(inspectBody(main(text.replace('开户材料', '<img alt="Wise Invest">'))).issue, undefined);
});

test('有导航和导读仍需验证实际文章、文集段落或语录列表', () => {
  const doc = '<article><section data-large="false"><ol><li>可读语录</li></ol></section></article>';
  const url = 'https://www.wise-invest.org/anthology';
  const head = '<head><link rel="canonical" href="' + url + '"></head>';
  const hidden = '<div hidden>' + doc + '</div>';
  assert.ok(inspectBody(main(text + hidden), { document: true }).issue);
  assert.ok(inspectPage(head + main(text + hidden), new Headers(), url, true).缺少初始正文);
  assert.equal(inspectBody(main(text + doc), { document: true }).issue, undefined);
  assert.ok(inspectBody(main(text + '<div data-reading-body hidden>文章</div>'), { article: true }).issue);
  assert.ok(inspectBody(main(text), { video: '开户材料' }).issue);
});

test('站点地图、文章、银行、视频直达与问答都被覆盖，排除私人和操作接口', () => {
  const paths = publicCatalog();
  for (const path of ['/', '/articles', '/questions/cpi', '/witness', '/perk/bank', '/roadmap/fund-flow', '/tools', '/mcp']) {
    assert.ok(paths.has(path), path);
  }
  assert.ok(paths.get('/articles/cross-border/account-opening-by-attestation').article);
  assert.ok([...paths.values()].some(item => item.document));
  assert.ok([...paths.values()].some(item => item.video));
  assert.ok(![...paths.keys()].some(path => /^\/(?:api|account|admin|dev|login|oauth|register|test)(?:\/|$)/.test(path)));
  assert.equal(localOrigin('3002'), 'http://127.0.0.1:3002');
  for (const port of ['0','65536','//example.com','80@host']) assert.throws(() => localOrigin(port));
});

test('HTTP 验收区分可读页、隐藏正文、跳转和网络失败', async () => {
  const result = await fetchPublic(new Map(['/','/hidden','/redirect','/error'].map(p => [p, {}])), async path => {
    if (path === '/error') throw Error('failed');
    if (path === '/redirect') return new Response(null, { status: 307 });
    return new Response(main(path === '/' ? text : '加载中...'));
  });
  assert.equal(summarize(result).异常页数, 3);
  assert.equal(summarize(result).可读页数, 1);
});

test('每日 SEO 联网流程复用已抓取的页面，其他检查失败也保留 GEO 结果', async () => {
  const hits = [];
  const report = await deployment(['/platforms'], async url => {
    const path = new URL(url).pathname;
    hits.push(path);
    if (path === '/sitemap.xml') return new Response('<loc>https://www.wise-invest.org/platforms</loc><loc>https://other.invalid/account</loc>');
    return new Response(main(path === '/platforms' ? text : '加载中...'));
  }, [], new Map([['/platforms',{}],['/witness',{}]]));
  assert.deepEqual(hits, ['/sitemap.xml','/platforms','/witness']);
  assert.equal(report.公开正文.可读页数, 1);
  assert.equal(report.公开正文.异常示例[0][0], '/witness');
});
