import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({ './changelog.module.css': {} });
const { changelogEntries, getChangelogPath } = load('lib/changelog.ts');
const { siteConfig } = load('lib/config.ts');
const { getArticleIdByPath } = load('lib/article-routes.ts');
const detail = load('app/changelog/[slug]/page.tsx');
const sitemap = load('app/sitemap.ts').default().map(entry => entry.url);

test('六家交易所版本保留专题、注册教程、问答和财富中心入口', async () => {
  const release = changelogEntries.find(item => item.version === '1.15.0');
  assert.equal(release.date, '2026-12-21');
  assert.equal(release.track, 'main');
  const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: release.slug }) }));
  const paths = release.changes.flatMap(item => item.link?.href ?? []);
  assert.ok(paths.some(path => getArticleIdByPath(path) === 'kraken-guide'));
  for (const path of ['/platforms/crypto-exchanges', '/platforms/questions', '/wealth']) assert.ok(paths.includes(path));
  for (const path of paths) {
    assert.ok(html.includes('href="' + path + '"'), path);
    assert.ok(sitemap.includes(siteConfig.url(path)), path);
  }
});

test('更新历史首页默认展示最新主线版本，站点地图保留每个历史版本', () => {
  const home = load('app/changelog/page.tsx');
  const latest = changelogEntries.find(item => item.track === 'main');
  assert.ok(renderToStaticMarkup(home.default()).includes('<h2 id="changelog-release-title">' + latest.title + '</h2>'));
  const actual = sitemap.filter(url => new URL(url).pathname.startsWith('/changelog'));
  const expected = ['/changelog', ...changelogEntries.map(entry => getChangelogPath(entry.slug))];
  assert.deepEqual(actual.sort(), expected.map(path => siteConfig.url(path)).sort());
});

test('更新历史保留同日多次发布，每个版本都有独立网址和摘要', async () => {
  assert.equal(new Set(changelogEntries.map(item => item.slug)).size, changelogEntries.length);
  assert.equal(new Set(changelogEntries.map(item => item.version)).size, changelogEntries.length);
  assert.deepEqual(detail.generateStaticParams(), changelogEntries.map(({ slug }) => ({ slug })));
  for (const [index, entry] of changelogEntries.entries()) {
    if (index > 0) assert.ok(entry.date <= changelogEntries[index - 1].date);
    const metadata = await detail.generateMetadata({ params: Promise.resolve({ slug: entry.slug }) });
    assert.equal(metadata.alternates.canonical, siteConfig.url(getChangelogPath(entry.slug)));
    assert.equal(metadata.description, entry.summary);
  }
});

test('产品对比版本与同日市场日历版本分别展示，新增教程指向正确文章', async () => {
  const release = changelogEntries.find(item => item.version === '1.10.0');
  const previous = changelogEntries.find(item => item.version === '1.9.0');
  assert.equal(release.date, previous.date);
  assert.ok(changelogEntries.indexOf(release) < changelogEntries.indexOf(previous));
  for (const entry of [release, previous]) {
    const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: entry.slug }) }));
    assert.ok(html.includes('<h2 id="changelog-release-title">' + entry.title + '</h2>'));
    for (const { link } of entry.changes) if (link) assert.ok(html.includes('href="' + link.href + '"'), link.href);
  }
  const links = release.changes.flatMap(change => change.link?.href ?? []);
  assert.ok(links.includes('/platforms/questions'));
  assert.ok(links.includes('/platforms/crypto-exchanges#compare=kraken,binance'));
  const articleIds = links.map(href => getArticleIdByPath(href)).filter(Boolean);
  assert.ok(articleIds.includes('crypto-exchange-app-download'));
  assert.ok(articleIds.includes('kobeissi-top-1-percent-thinking'));
  for (const href of links) assert.ok(sitemap.includes(siteConfig.url(href.split('#')[0])), href);
});

test('市场手记版本的入口分别指向日历、独立手记、问答、申请和文章目录', async () => {
  const release = changelogEntries.find(item => item.version === '1.11.0');
  assert.equal(release.track, 'main');
  const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: release.slug }) }));
  const paths = release.changes.map(change => change.link.href);
  assert.deepEqual(paths, ['/market-calendar', '/questions/ppi', '/daily/oracle-fy2027-q2', '/daily', '/questions/free-cash-flow', '/vip/apply', '/articles']);
  for (const path of paths) {
    assert.ok(html.includes('href="' + path + '"'), path);
    if (path !== '/vip/apply') assert.ok(sitemap.includes(siteConfig.url(path)), path);
  }
});

test('新股和持仓版本分别链接主站服务和 WiseTicks 对应数据页', async () => {
  const release = changelogEntries.find(item => item.version === '1.12.0');
  const { getTicksHref } = load('lib/home-journeys.ts');
  const paths = release.changes.map(change => change.link.href);
  assert.deepEqual(paths, [
    getTicksHref('/ipo'), getTicksHref('/ipo/history'), getTicksHref('/hold'),
    '/anthology', '/witness', '/ipo',
    getTicksHref('/stocks?view=sectors'), getTicksHref('/crypto?view=analysis&asset=BTC'),
  ]);
  const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: release.slug }) }));
  for (const path of paths) assert.ok(html.includes('href="' + path.replaceAll('&', '&amp;') + '"'), path);
});

test('个人中心网站动态可打开更新历史，问答与福利主线保留匿名汇总说明', async () => {
  const account = createTsLoader({
    './account-site-updates.module.css': {},
    '@/lib/account-site-updates': { getAccountSiteUpdates: () => ({
      recent: [{ kind: 'updated', href: '/questions', title: '问答中心' }], upcoming: [], benefit: null, vip: null,
    }) },
  })('app/account/account-site-updates.tsx');
  const panel = renderToStaticMarkup(account.AccountUpdatesPanel({ copyHref: '/account/invitations#invitation-copy' }));
  assert.match(panel, /网站动态[\s\S]*href="\/changelog"[^>]*>查看更新历史/);
  const release = changelogEntries.find(entry => entry.version === '1.16.0');
  assert.equal(release.date, '2026-12-29');
  assert.equal(release.track, 'main');
  const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: release.slug }) }));
  for (const label of ['Gate', 'WEEX', '匿名汇总', '点击注册链接不代表注册或开户成功']) assert.ok(html.includes(label), label);
  for (const path of ['/questions', '/perk/crypto']) assert.ok(html.includes('href="' + path + '"'));
});

test('十二月下旬各日更新的文章、工具和项目入口与站点地图一致', async () => {
  const releases = changelogEntries.filter(item => item.date >= '2026-12-23' && item.date <= '2026-12-29');
  for (const [i, version] of ['1.15.1', '1.15.2', '1.15.3', '1.15.4', '1.15.5', '1.15.6', '1.16.0'].entries()) {
    const release = releases.find(item => item.version === version);
    assert.equal(release.date, '2026-12-' + (23 + i));
    const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: release.slug }) }));
    for (const {link} of release.changes) if (link) {
      const [path, hash] = link.href.split('#');
      assert.ok(html.includes('href="' + link.href + '"'), link.href);
      assert.ok(sitemap.includes(siteConfig.url(path)), path);
      if (path.startsWith('/articles/')) assert.ok(getArticleIdByPath(path), path);
      if (hash === 'h-6') assert.equal(getArticleIdByPath(path), 'us-stock-platform-comparison');
    }
  }
});

test('WiseTicks 历史按实际日期补入，主站旧版本、同日次序和工具链接保留', async () => {
  const { getTicksHref } = load('lib/home-journeys.ts');
  const display = changelogEntries.filter(entry => entry.date <= '2026-12-29' && entry.date >= '2026-12-04');
  const records = display.filter(entry => entry.slug === entry.date + '-wiseticks');
  assert.deepEqual(records.map(row => row.date.slice(-2)), ['29','28','27','25','23','22','20','14','09','07','06','04']);
  assert.equal(display.find(row => row.version === '1.16.0').slug, '2026-12-29-questions-and-perks');
  assert.equal(display.find(row => row.version === '1.13.1').slug, '2026-12-19-wiseticks-sources');
  const compare = new Intl.Collator('en', {numeric:true});
  for (let i=1;i<display.length;i++) assert.ok(compare.compare(display[i-1].version,display[i].version)>0,display[i].version);
  const paths = new Set();
  for (const entry of records) {
    assert.equal(entry.track,'maintenance');
    const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: entry.slug }) }));
    assert.ok(html.includes('WiseTicks · '));
    for (const {link} of entry.changes) if (link) {
      assert.equal(new URL(link.href).origin,new URL(getTicksHref('/')).origin);
      assert.ok(html.includes('href="' + link.href.replaceAll('&','&amp;') + '"'),link.href);
      paths.add(new URL(link.href).pathname);
    }
  }
  for (const target of ['/etf/513300','/today/qdii-limits','/stocks/earnings','/stocks/companies/NVDA','/crypto/btc','/ipo/history','/stocks/macro']) assert.ok(paths.has(target),target);
});

test('六篇教程和市场历史版本可从主站直达，旧版消息策略不变', async () => {
  const { readFileSync } = await import('node:fs');
  const { resolveArticleReadingLocation } = load('lib/article-reading-location.ts');
  const { getTicksHref } = load('lib/home-journeys.ts');
  const entry = changelogEntries.find(item => item.slug === '2026-12-29-guides-and-market-history');
  assert.equal(entry.track, 'main');
  assert.equal(entry.notice, undefined);
  const html = renderToStaticMarkup(await detail.default({ params: Promise.resolve({ slug: entry.slug }) }));
  const paths = entry.changes.map(item => item.link.href);
  for (const href of paths) {
    assert.ok(html.includes('href="' + href.replaceAll('&', '&amp;') + '"'), href);
    if (href.startsWith('/')) assert.ok(sitemap.includes(siteConfig.url(href.split('#')[0])), href);
  }
  const articles = paths.filter(href => href.startsWith('/articles/'));
  assert.deepEqual(articles.map(href => getArticleIdByPath(href.split('#')[0])), [
    'nasdaq-sp500-bluebook-guide', 'nasdaq-investment-guide', 'etf-historical-drawdowns',
    'bit-comparison', 'claude-how-to-subscribe', 'kraken-guide',
  ]);
  for (const [i, path, title] of [
    [2, 'index/etf-learning/historical-drawdowns.md', '四、纳指历史上跌得最深'],
    [3, 'broker/BIT/bit-comparison.md', '三、入金和长期定投'],
    [4, 'ai/claude-how-to-subscribe/claude-how-to-subscribe.md', '六、提交付款后'],
    [5, 'crypto/Kraken/kraken.md', '三、USDT／USDC'],
  ]) {
    const body = readFileSync(new URL('../content/articles/' + path, import.meta.url), 'utf8');
    assert.ok(resolveArticleReadingLocation(body, articles[i]).heading?.startsWith(title), articles[i]);
  }
  for (const path of ['/stocks/macro/pce', '/etf?sort=premium&direction=desc', '/fund/017730', '/changelog#2026-12-29'])
    assert.ok(paths.includes(getTicksHref(path)), path);
});
