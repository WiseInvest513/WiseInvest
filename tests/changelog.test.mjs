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
