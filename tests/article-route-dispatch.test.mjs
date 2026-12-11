import 'next/dist/server/node-environment-baseline.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { adapter } from 'next/dist/server/web/adapter.js';
import nextServer from 'next/server.js';
import nextTesting from 'next/experimental/testing/server.js';
import { expectedArticlePath } from './helpers/current-article-paths.mjs';
import { createTsLoader, loadTsModule } from './helpers/load-ts-module.mjs';

const { NextRequest } = nextServer;
const { unstable_getResponseFromNextConfig } = nextTesting;
const { articleUrlRegistry, getArticleRoute, getArticlePaths } = loadTsModule('lib/article-routes.ts');
const taxonomy = loadTsModule('lib/article-taxonomy-data.json');
const { middleware } = loadTsModule('middleware.ts');
const origin = 'https://www.wise-invest.org';
const read = path => middleware(new NextRequest(new URL(path, origin)));
const query = '?series=crypto-basics&fromStage=basics&tag=x&tag=y';

test('the middleware adapter retains the browser loopback origin for historical links and login redirects', async () => {
  const config = loadTsModule('next.config.ts').default;
  const flag = '__NEXT_NO_MIDDLEWARE_URL_NORMALIZE';
  const previous = process.env[flag];
  if (config.skipMiddlewareUrlNormalize) process.env[flag] = 'true';
  else delete process.env[flag];
  try {
    const internal = 'http://localhost:3102';
    const local = 'http://127.0.0.1:3102';
    const redirect = async (path, host, transport = internal) => {
      const { response } = await adapter({
        page: '/middleware',
        handler: middleware,
        request: {
          method: 'GET', url: transport + path, nextConfig: {},
          headers: { host, 'x-forwarded-host': 'proxy.example' },
          signal: new AbortController().signal,
        },
      });
      return response.headers.get('location');
    };
    for (const id of Object.keys(articleUrlRegistry)) {
      const canonical = getArticleRoute({ id });
      for (const source of getArticlePaths({ id }).filter(path => path !== canonical)) {
        assert.equal(await redirect(source + query, '127.0.0.1:3102'), local + canonical + query, id);
      }
    }
    const alias = '/articles/crypto/GaM38JYk';
    const final = getArticleRoute({ id: 'biance-guide' });
    assert.equal(await redirect(alias, 'localhost:3102'), internal + final);
    assert.equal(await redirect(final, 'wise-invest.org'), origin + final);
    assert.equal(await redirect(final, 'www.wise-invest.org'), null);
    assert.equal(await redirect(alias, 'preview.example'), origin + final);
    assert.equal(await redirect(alias, 'localhost:99999'), origin + final);
    assert.equal(await redirect(alias, '127.0.0.1:3102', origin), origin + final);
    const login = new URL(await redirect('/account/favorites' + query, '127.0.0.1:3102'));
    assert.equal(login.origin + login.pathname, local + '/login');
    assert.equal(login.searchParams.get('callbackUrl'), '/account/favorites' + query);
  } finally {
    if (previous === undefined) delete process.env[flag];
    else process.env[flag] = previous;
  }
});

test('every registered historical path goes directly to its canonical article preserving query and browser fragment inheritance', () => {
  for (const id of Object.keys(articleUrlRegistry)) {
    const canonical = getArticleRoute({ id });
    assert.equal(read(canonical + query).headers.get('x-middleware-next'), '1', canonical);
    for (const alias of getArticlePaths({ id }).filter(path => path !== canonical)) {
      const response = read(alias + query);
      assert.equal(response.status, 308, alias);
      const location = response.headers.get('location');
      assert.equal(location, origin + canonical + query, alias);
      assert.ok(!location.includes('#'), 'an HTTP redirect must leave the browser-supplied fragment intact');
    }
  }
});

test('middleware admits the current canonical and redirects each reviewed V2 and older alias in one hop', () => {
  const plan = JSON.parse(readFileSync(new URL('../docs/content-upgrade/url-v2-plan.json', import.meta.url), 'utf8'));
  const known = new Set(plan.articles.flatMap(article => [article.after, expectedArticlePath(article), ...article.historicalPaths]));
  for (const article of plan.articles) {
    const canonical = expectedArticlePath(article);
    const final = read(canonical + query);
    assert.equal(final.status, 200, canonical);
    assert.equal(final.headers.get('x-middleware-next'), '1', canonical);
    for (const old of new Set([article.after, ...article.historicalPaths])) {
      if (old === canonical) continue;
      const response = read(old + query);
      assert.equal(response.status, 308, old);
      assert.equal(response.headers.get('location'), origin + canonical + query, old);
    }
    for (const alternate of Object.keys(plan.counts.byDomain)) {
      const misplaced = `/articles/${alternate}/${canonical.split('/').at(-1)}`;
      if (alternate !== article.domainId && !known.has(misplaced)) {
        assert.equal(read(misplaced).status, 404, misplaced);
      }
    }
  }
});

test('canonical directories and the VIP bridge are public, and retired entrances point directly to the correct directory', () => {
  for (const alias of taxonomy.categoryAliases) {
    const target = [...taxonomy.domains, ...taxonomy.topics].find(node => node.id === alias.destinationNodeId).entryPath;
    const response = read(alias.path + '?topic=crypto&tag=a&tag=b');
    assert.equal(response.status, 308, alias.path);
    assert.equal(response.headers.get('location'), origin + target + '?topic=crypto&tag=a&tag=b');
    assert.equal(read(target).headers.get('x-middleware-next'), '1');
  }
  for (const entry of taxonomy.legacyCategoryEntries) {
    const response = read(entry.legacyPath + '?subcategory=digital-bank&tag=a&tag=b');
    assert.equal(response.status, entry.statusCode, entry.legacyPath);
    if (entry.statusCode === 308) {
      const destination = new URL(response.headers.get('location'));
      assert.equal(destination.pathname, entry.destinationPath);
      assert.equal(destination.search, '?subcategory=digital-bank&tag=a&tag=b');
      assert.equal(read(destination.href).headers.get('x-middleware-next'), '1');
    } else {
      assert.equal(response.headers.get('x-middleware-next'), '1');
    }
  }
  for (const node of [...taxonomy.domains, ...taxonomy.topics.filter(topic => topic.standalonePage)]) {
    assert.equal(read(node.entryPath).headers.get('x-middleware-next'), '1', node.id);
  }
  assert.equal(read('/articles/categories').headers.get('x-middleware-next'), '1');
  assert.equal(read('/articles/categories/offers').headers.get('location'), origin + '/articles/offers');
  assert.equal(read('/articles/categories/unknown').status, 404);
  assert.equal(read('/articles/categories/banking/unknown').status, 404);
  assert.equal(read('/articles/series/unknown').status, 404);
  assert.equal(read('/articles/crypto/gam38jyk').status, 404);
  assert.equal(read('/articles/not-real/').status, 404);
  assert.equal(read('https://wise-invest.org/s/custom-token/').headers.get('x-middleware-next'), '1');
});

test('compatibility bridge identifies both destination topics and links the original articles with self-canonical noindex', async () => {
  const jsx = (type, props) => ({ type, props });
  const load = createTsLoader({
    'next/link': () => null,
    'react/jsx-runtime': { jsx, jsxs: jsx },
    '../articles-content': { ArticlesContent: () => null },
  });
  const page = load('app/articles/[categoryId]/page.tsx');
  const request = { params: Promise.resolve({ categoryId: 'VIP' }), searchParams: Promise.resolve({}) };
  const meta = await page.generateMetadata(request);
  assert.equal(meta.alternates.canonical, origin + '/articles/VIP');
  assert.deepEqual(meta.robots, { index: false, follow: true });
  const links = [];
  const walk = node => {
    if (Array.isArray(node)) node.forEach(walk);
    if (!node?.props) return;
    if (node.props.href) links.push(node.props.href);
    walk(node.props.children);
  };
  walk(await page.default(request));
  const bridge = taxonomy.legacyCategoryEntries.find(entry => entry.behavior === 'compatibility-bridge');
  const destinations = [...taxonomy.domains, ...taxonomy.topics].filter(node => bridge.destinationNodeIds.includes(node.id));
  assert.deepEqual(links.sort(), [...destinations.map(node => node.entryPath), ...bridge.articleIds.map(id => getArticleRoute({ id }))].sort());
});

test('Next config leaves article aliases to the exact middleware match including apex and trailing slash', async () => {
  const nextConfig = loadTsModule('next.config.ts').default;
  const alias = '/articles/crypto/GaM38JYk';
  const final = getArticleRoute({ id: 'biance-guide' });
  for (const url of [origin + alias + '/', 'https://wise-invest.org' + alias + '/', 'https://wise-invest.org' + final]) {
    const response = await unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } });
    assert.equal(response.headers.get('location'), null);
    assert.equal(read(url + query).headers.get('location'), origin + final + query);
  }
  for (const [url, destination] of [[origin + '/aboutme/', origin + '/aboutme'], ['https://wise-invest.org/aboutme', origin + '/aboutme']]) {
    const response = await unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } });
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), destination);
  }
});
