import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { platforms, platformCategories, getPlatformArticleIds, getPlatformsForArticle, getRoadmapPlatform, searchPlatforms } = load('lib/platforms.ts');
const { platformCollections, getCollectionPlatforms } = load('lib/platform-collections.ts');
const { getBrandSiblings, getParentCollection } = load('lib/platform-navigation.ts');
const { getPlatformTags } = load('lib/platform-tags.ts');
const { platformProfiles } = load('lib/platform-profiles.ts');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'lib/article-url-registry.json'), 'utf8'));
const entries = registry.articles ?? registry;
function articleIdsIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return articleIdsIn(file);
    if (!entry.name.endsWith('.md')) return [];
    const id = fs.readFileSync(file, 'utf8').match(/^id:\s*["']?([^\n"']+)/m)?.[1]?.trim();
    return id ? [id] : [];
  });
}
const publishedIds = new Set(articleIdsIn(path.join(root, 'content/articles')));

test('all product pages have unique stable slugs, real published tutorials, local icons and valid related products', () => {
  const slugs = new Set(platforms.map(item => item.slug));
  assert.equal(slugs.size, platforms.length);
  for (const platform of platforms) {
    assert.match(platform.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(platformCategories.some(category => category.id === platform.categoryId));
    assert.ok(fs.existsSync(path.join(root, 'public', platform.icon)), platform.icon);
    assert.ok(publishedIds.has(platform.mainArticleId), platform.mainArticleId);
    assert.ok(getPlatformArticleIds(platform).includes(platform.mainArticleId));
    assert.ok(getPlatformsForArticle(platform.mainArticleId).includes(platform), platform.slug);
    assert.equal(new Set(platform.sections.map(section => section.id)).size, platform.sections.length);
    const membership = platform.sections.flatMap(section => section.articleIds);
    assert.equal(new Set(membership).size, membership.length, `${platform.slug}: duplicate reading card`);
    for (const id of membership) {
      assert.ok(publishedIds.has(id), `${platform.slug}: unpublished article ${id}`);
      assert.ok(entries[id]?.slug, `${platform.slug}: missing canonical URL for ${id}`);
    }
    for (const related of platform.related ?? []) assert.ok(slugs.has(related) && related !== platform.slug, related);
  }
});

test('broker regions, onchain accounts, exchanges and cards have distinct categories', () => {
  const expected = {
    'us-brokers': ['ibkr', 'bbae', 'schwab', 'firstrade'], 'hk-brokers': ['chief', 'fosun', 'tengda'],
    'sg-brokers': ['usmart-sg'], 'cn-brokers': ['galaxy'], onchain: ['bit', 'biyapay', 'stockcoin'],
    exchanges: ['binance', 'bitget', 'okx', 'kraken', 'gate', 'bybit'],
    cards: ['bitget-wallet-card', 'bybit-card'], banks: ['elebank', 'ccb-asia'], transfers: ['starryblu'],
  };
  assert.deepEqual(new Set(platformCategories.map(item => item.id)), new Set(Object.keys(expected)));
  for (const [category, slugs] of Object.entries(expected)) {
    for (const slug of slugs) assert.equal(platforms.find(item => item.slug === slug)?.categoryId, category);
  }
  for (const category of platformCategories) assert.ok(platforms.some(item => item.categoryId === category.id));
});

test('roadmap product nodes point to the right account and non-tutorial nodes stay unlinked', () => {
  const expected = {
    starryblu: 'StarryBlu-vcard', firstrade: 'diyi', galaxy: 'galaxy-etf-guide', usmart: 'usmart-sg',
    bit: 'bit-account-guide', biyapay: 'biyapay', stockcoin: 'StockCoin', bybit: 'bybit-guide',
    'bitget-exchange': 'bitget-exchange', 'bitget-wallet': 'bitget-vcard', airstar: 'tianxing-register',
    'binance-stock': 'biance-guide', fosun: 'futu-broker',
  };
  for (const [node, id] of Object.entries(expected)) {
    const platform = getRoadmapPlatform(node);
    assert.equal(platform?.mainArticleId, id, node);
    assert.equal(getPlatformsForArticle(id).some(item => item.slug === platform.slug), true);
  }
  for (const node of ['alipay', 'wechat', 'meituan', 'taobao', 'domestic-hub', 'cross-border-pay',
    'ccb', 'cib', 'cmb', 'hsbc-us', 'east-west', 'futu', 'tiger', 'longbridge', 'neverless', 'ipo-pool']) {
    assert.equal(getRoadmapPlatform(node), undefined, node);
  }
});

test('the rendered overview and route variants keep each clickable logo on its own hub', () => {
  const params = new URLSearchParams();
  const server = createTsLoader({
    'next/navigation': { usePathname: () => '/roadmap', useRouter: () => ({}), useSearchParams: () => params },
    'next/image': ({ alt }) => alt,
    'next/link': () => null,
    '@/components/content-access-gate': {
      useContentAccessGate: () => ({}),
      ProtectedContentLink: ({ href, children, tabIndex }) => tabIndex === -1 ? null : createElement('a', { href }, children),
    },
    '@/components/roadmap-learning': { RoadmapLearning: () => null },
    '@/components/vip-discovery-card': { VipDiscoveryCard: () => null },
    './capital-flow-map.module.css': {},
  });
  const MapView = server('components/CapitalFlowMap.tsx').default;
  const links = route => {
    params.set('route', route);
    const html = renderToStaticMarkup(createElement(MapView));
    return [...html.matchAll(/<a href="([^"]+)">(.*?)<\/a>/gs)].map(([, url, label]) => [url, label.replace(/<[^>]+>/g, '')]);
  };
  const overview = links('overview');
  assert.equal(overview.length, 27);
  assert.equal(new Set(overview.map(([url]) => url)).size, overview.length);
  for (const [url] of overview) assert.ok(platforms.some(p => url === '/platforms/' + p.slug), url);
  const stocks = links('onchain-us-stocks');
  const cards = links('crypto-u-card-consume');
  for (const [url, label, route] of [
    ['/platforms/bit', 'BIT美股账户', stocks], ['/platforms/bitget', 'Bitget交易所', stocks],
    ['/platforms/bybit', 'Bybit交易所', cards], ['/platforms/bitget-wallet-card', 'Bitget Wallet虚拟 U 卡', cards],
  ]) {
    for (const nodes of [overview, route]) assert.ok(nodes.some(([href, text]) => href === url && text.endsWith(label)), label);
  }
  assert.ok(links('a-share-ipo').some(([url]) => url === '/ipo'));
});

test('published product hubs have a canonical sitemap URL, main tutorial and matching structured data', async () => {
  const server = createTsLoader({ './vip-benefits-card.module.css': {}, './vip-entry.module.css': {}, './overview.module.css': {}, '../platform-detail': { PlatformDetail: () => null }, '../platform-detail.module.css': {}, './platform-collection.module.css': {} });
  const page = server('app/platforms/[slug]/page.tsx');
  const { siteConfig } = server('lib/config.ts');
  const { getArticleRoute } = server('lib/article-routes.ts');
  const sitemap = (await server('app/sitemap.ts').default()).map(row => row.url);
  assert.equal(sitemap.filter(value => value === siteConfig.url('/perk/broker')).length, 1);
  const titles = new Set();
  const routes = [...platforms, ...platformCollections].map(({ slug }) => ({ slug }));
  assert.deepEqual(page.generateStaticParams(), routes);
  assert.equal(new Set(routes.map(route => route.slug)).size, routes.length);
  for (const { slug, mainArticleId } of platforms) {
    const { description } = platformProfiles[slug];
    const input = { params: Promise.resolve({ slug }) };
    const url = siteConfig.url('/platforms/' + slug);
    assert.equal(sitemap.filter(value => value === url).length, 1, slug);
    const metadata = await page.generateMetadata(input);
    assert.equal(metadata.alternates.canonical, url);
    assert.equal(metadata.robots.index, true);
    assert.equal(metadata.description, description);
    if (slug === 'kraken') assert.match(metadata.title, /海妖交易所.*Kraken Pro/);
    if (slug === 'gate-card') assert.match(metadata.title, /Gate Card.*开卡资格/);
    titles.add(metadata.title);
    const children = (await page.default(input)).props.children;
    const tutorial = getArticleRoute({ id: mainArticleId });
    assert.equal(children.find(child => child.props.mainHref)?.props.mainHref, tutorial);
    const script = children.find(child => child.props.type === 'application/ld+json');
    const [collection, breadcrumb] = JSON.parse(script.props.dangerouslySetInnerHTML.__html);
    assert.equal(collection.url, url);
    assert.equal(collection.description, description);
    assert.equal(collection.about.description, description);
    assert.equal(breadcrumb.itemListElement.at(-1).item, url);
    assert.ok(collection.mainEntity.itemListElement.some(item => item.url === siteConfig.url(tutorial)), slug);
  }
  assert.equal(titles.size, platforms.length);
  for (const c of platformCollections) {
    const input = { params: Promise.resolve({ slug: c.slug }) };
    const meta = await page.generateMetadata(input);
    const url = siteConfig.url('/platforms/' + c.slug);
    assert.equal(meta.alternates.canonical, url);
    assert.equal(meta.robots.index, true);
    assert.equal(sitemap.filter(value => value === url).length, 1, c.slug);
    assert.equal(meta.description, c.description);
    assert.equal((await page.default(input)).props.collection.slug, c.slug);
    titles.add(meta.title);
  }
  assert.equal(titles.size, routes.length);
});

test('product tags use brand, product type and field, with one optional distinguishing trait', () => {
  const tags = slug => getPlatformTags(platforms.find(p => p.slug === slug)).map(t => t.name);
  assert.deepEqual(tags('binance'), ['Binance', '加密交易所', 'Web3']);
  assert.deepEqual(tags('starryblu'), ['StarryBlu', '支付账户', '跨境支付', '多币种']);
  assert.deepEqual(Object.keys(platformProfiles).sort(), platforms.map(p => p.slug).sort());
  for (const p of platforms) {
    const profile = platformProfiles[p.slug];
    for (const field of ['description','audience','question','answer']) assert.ok(profile[field]?.trim(), p.slug);
    assert.ok(profile.description !== p.description && profile.question.endsWith('？'));
    const productTags = getPlatformTags(p);
    assert.deepEqual(productTags.slice(0,3).map(t=>t.kind), ['brand','type','field']);
    assert.ok(productTags.length <= 4);
    assert.doesNotMatch(tags(p.slug).join(' '), /手续费|开户|注册|充值|入金|认证|KYC|返佣/);
    for (const t of productTags.slice(1)) assert.ok(searchPlatforms(t.name).includes(p), p.slug + ' ' + t.name);
  }
  assert.deepEqual(getBrandSiblings(platforms.find(p => p.slug === 'bitget')).map(p=>p.slug), ['bitget-wallet-card']);
  assert.deepEqual(getBrandSiblings(platforms.find(p => p.slug === 'antbank-hk')).map(p=>p.slug), ['antbank-macau']);
});

test('curated comparisons only contain real products, existing tutorials and reachable related pages', () => {
  const categories = platformCollections.map(c=>c.slug);
  for (const c of platformCollections) {
    const entries = getCollectionPlatforms(c);
    assert.ok(entries.length >= 2 && c.guides.length > 0, c.slug);
    assert.equal(new Set(entries.map(p=>p.slug)).size, entries.length);
    assert.ok(c.comparisons.every(row=>row.focus && row.check));
    assert.ok(c.guides.every(g=>publishedIds.has(g.articleId) && g.question && g.answer));
    assert.ok(c.related.every(slug=>slug !== c.slug && categories.includes(slug)));
  }
  for (const p of platforms) {
    const parent = getParentCollection(p);
    if (parent) assert.ok(parent.comparisons.some(item=>item.slug===p.slug));
    if (p.categoryId === 'banks') {
      assert.equal(parent?.slug, ['sgb','antbank-macau'].includes(p.slug) ? undefined : 'hong-kong-banks');
    }
  }
  for (const [article, slugs] of [['binance-first-deposit',['binance']], ['hsbc-fee',['hsbc-hk']], ['okx-to-bitget-usdt',['okx','bitget']], ['gate-fee',['gate']]]) {
    assert.deepEqual(getPlatformsForArticle(article).map(p=>p.slug), slugs);
  }
});

test('search recognizes Chinese and English names, casing and blank or unknown queries', () => {
  assert.deepEqual(searchPlatforms('  kRaKeN  ').map(item => item.slug), ['kraken']);
  assert.deepEqual(searchPlatforms('盈透').map(item => item.slug), ['ibkr']);
  for (const [name, slug] of [['香港银行','hong-kong-banks'],['美股券商','us-brokers'],['加密货币交易所','crypto-exchanges'],['U卡','crypto-cards']]) {
    const expected = platformCollections.find(c => c.slug === slug).comparisons.map(p => p.slug);
    assert.deepEqual(new Set(searchPlatforms(name).map(p => p.slug)), new Set(expected), name);
  }
  assert.deepEqual(searchPlatforms('Bitget Wallet').map(item => item.slug), ['bitget-wallet-card']);
  const { matchSearchPlatforms } = load('lib/site-search.ts');
  for (const [query, slug] of Object.entries({ 'ＢＩＴ': 'bit', 'Bybit': 'bybit', 'Bybit Card': 'bybit-card',
    '盈立新加坡': 'usmart-sg', '银河证券': 'galaxy', '第一证券': 'firstrade', 'Biya Pay': 'biyapay', 'StockCoin': 'stockcoin' })) {
    for (const search of [searchPlatforms, matchSearchPlatforms]) {
      assert.deepEqual(search(query).map(item => item.slug), [slug], query);
    }
  }
  // iFAST is listed under transfers but also has the bank account tag.
  assert.deepEqual(new Set(searchPlatforms('银行').map(item => item.slug)),
    new Set([...platforms.filter(item => item.categoryId === 'banks').map(item => item.slug), 'ifast']));
  assert.equal(searchPlatforms('').length, platforms.length);
  assert.equal(searchPlatforms('does-not-exist').length, 0);
});

test('directory and global brand search distinguish card slugs from exchanges and preserve multiword labels', () => {
  const { matchSearchPlatforms } = load('lib/site-search.ts');
  for (const search of [searchPlatforms, matchSearchPlatforms]) {
    for (const { slug } of platforms) assert.deepEqual(search(slug).map(p => p.slug), [slug], slug);
    for (const name of ['Gate卡', 'Gate U卡', 'Gate U 卡', 'Gate虚拟卡']) {
      assert.deepEqual(search(name).map(p => p.slug), ['gate-card'], name);
    }
  }
  assert.deepEqual(searchPlatforms('A 股').map(p => p.slug), ['galaxy']);
  assert.deepEqual(searchPlatforms('U 卡'), searchPlatforms('U卡'));
});

test('article backlinks keep exchanges and wallet cards separate and do not attach generic lessons to every brand', () => {
  const slugs = id => getPlatformsForArticle(id).map(item => item.slug);
  assert.deepEqual(slugs('bitget-exchange'), ['bitget']);
  assert.deepEqual(slugs('bitget-vcard'), ['bitget-wallet-card']);
  assert.deepEqual(slugs('gate-exchange-guide'), ['gate']);
  assert.deepEqual(slugs('Gate-vcard'), ['gate-card']);
  assert.deepEqual(slugs('crypto-transfer-basics'), []);
  assert.deepEqual(slugs('futu-broker'), ['fosun']);
  assert.deepEqual(slugs('bbae-schwab-ibkr-comparison'), ['ibkr', 'bbae', 'schwab']);
});

test('brand tags lead to siblings, curated category links lead to members and generic filters stay out of the index', async () => {
  const server = createTsLoader({
    'next/link': ({href, children}) => createElement('a', { href: typeof href === 'string' ? href : href.pathname + '?' + new URLSearchParams(href.query) }, children),
    './platform-tags.module.css': {}, './platforms.module.css': {}, './directory-intro.module.css': {},
  });
  const { PlatformTags } = server('components/platform-tags.tsx');
  const { getBrandWallet } = server('lib/platform-navigation.ts');
  const directory = server('app/platforms/page.tsx');
  const { siteConfig } = server('lib/config.ts');
  const directoryHtml = renderToStaticMarkup(await directory.default({ searchParams: Promise.resolve({}) }));
  for (const params of [{}, {q:''}, {q:['', 'Gate']}, {q:'海妖'}]) {
    const meta = await directory.generateMetadata({searchParams:Promise.resolve(params)});
    assert.equal(meta.robots.index, !('q' in params));
    assert.equal(meta.alternates.canonical, siteConfig.url('/platforms'));
  }
  for (const c of platformCollections) assert.ok(directoryHtml.includes('href="/platforms/'+c.slug+'"'), c.slug);
  for (const platform of platforms) {
    const html = renderToStaticMarkup(createElement(PlatformTags, {platform, linked:true}));
    assert.equal(html.includes('href="#same-brand"'), Boolean(getBrandSiblings(platform).length || getBrandWallet(platform)), platform.slug);
    for (const [,slug] of html.matchAll(/href="\/platforms\/([a-z-]+)"/g)) {
      const c = platformCollections.find(c=>c.slug===slug);
      assert.ok(c?.comparisons.some(item=>item.slug===platform.slug), platform.slug+' -> '+slug);
    }
    for (const [,value] of html.matchAll(/href="\/platforms\?q=([^"]+)"/g)) {
      const q = new URLSearchParams('q='+value).get('q');
      const meta = await directory.generateMetadata({ searchParams: Promise.resolve({q}) });
      assert.equal(meta.robots.index,false);
      assert.equal(meta.alternates.canonical,siteConfig.url('/platforms'));
      assert.ok(searchPlatforms(q).includes(platform), platform.slug+' -> '+q);
    }
  }
});
