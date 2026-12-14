import assert from 'node:assert/strict';
import test from 'node:test';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const base = 'https://www.wise-invest.org';
const shortRequest = (GET, id, search = '') =>
  GET(new Request(base + '/s/' + id + search), { params: Promise.resolve({ id }) });

test('article access is registry-based, keeps old bookmark keys and retains fragments on login', async () => {
  let meterChecks = 0;
  const load = createTsLoader({
    '@/lib/article-reading-meter-server': { requiresReadingRegistration: async () => { meterChecks++; return true; } },
    '@/lib/identity/content-viewer': { getContentViewerTier: () => assert.fail('A public catalog must not require identity') },
    '@/lib/content-permission-cache': { getCachedContentPermissions: () => assert.fail('Article and directory access must not query saved overrides') },
  });
  const { GET } = load('app/api/content-access/check/route.ts');
  const { resolveContentItem, isPublicArticleHref } = load('lib/content-access.ts');
  const { articleUrlRegistry, getArticleRoute } = load('lib/article-routes.ts');
  const { genUid } = load('lib/article-uid.ts');
  const request = async (href) => {
    const nextUrl = new URL('/api/content-access/check', base);
    nextUrl.searchParams.set('href', href);
    return (await GET({ nextUrl })).json();
  };

  for (const href of ['/articles', '/articles/all', '/articles/offers', '/articles/categories/crypto',
    '/articles/categories/crypto/wallets', '/articles/tags/concept-cardpay', '/articles/series/crypto-basics',
    '/platforms/binance', '/articles/us-stocks/buy-bitcoin', '/articles/banking/how-to-buy-bitcoin', '/articles/crypto/not-published',
    'https://other.example/articles/crypto/how-to-buy-bitcoin', '//other.example/articles/crypto/how-to-buy-bitcoin']) {
    assert.equal(resolveContentItem(href), undefined, href);
    assert.equal(isPublicArticleHref(href), false, href);
    assert.equal((await request(href)).access, 'PUBLIC', href);
  }
  assert.equal(meterChecks, 0);

  const id = 'how-to-buy-bitcoin';
  const canonical = getArticleRoute({ id });
  assert.equal(canonical, '/articles/crypto/buy-bitcoin');
  assert(articleUrlRegistry[id].legacyPaths.includes('/articles/crypto/how-to-buy-bitcoin'));
  const suffix = '?series=crypto-basics&tag=one&tag=two&from=/articles/series/foo#h-11';
  for (const href of [canonical, ...articleUrlRegistry[id].legacyPaths, '/s/' + genUid(id)]) {
    const item = resolveContentItem(base + href + suffix);
    assert.equal(item.contentKey, articleUrlRegistry[id].storageKey);
    const result = await request(href + suffix);
    assert.equal(result.allowed, false);
    assert.equal(new URL(result.loginHref, base).searchParams.get('callbackUrl'), canonical + suffix);
  }
  assert.equal(meterChecks, articleUrlRegistry[id].legacyPaths.length + 2);
});

test('each published deterministic short URL reaches its own final article in one 308', async () => {
  const load = createTsLoader({
    '@/lib/short-url': { isRedisConfigured: () => assert.fail('Deterministic short links work without Redis') },
    '@/lib/ratelimit': {},
  });
  const { GET } = load('app/s/[id]/route.ts');
  const { articleUrlRegistry, getArticleRoute } = load('lib/article-routes.ts');
  const { genUid } = load('lib/article-uid.ts');
  const query = '?fromSeries=crypto-basics&tag=a&tag=b';
  assert.equal(genUid('huifeng-register'), 'WoxUXncV');
  assert.equal(articleUrlRegistry['huifeng-register'].storageKey, '/articles/bank/WoxUXncV');
  const hsbc = await shortRequest(GET, 'WoxUXncV', query);
  assert.equal(hsbc.status, 308);
  assert.equal(hsbc.headers.get('Location'), base + '/articles/cross-border/hsbc-account' + query);
  for (const id of Object.keys(articleUrlRegistry)) {
    const response = await shortRequest(GET, genUid(id), query);
    assert.equal(response.status, 308, id);
    assert.equal(response.headers.get('Location'), base + getArticleRoute({ id }) + query);
  }
});

test('the intermediate ChatGPT Plus URL keeps the subscription guide’s original reader identity', () => {
  const load = createTsLoader();
  const { resolveContentItem } = load('lib/content-access.ts');
  const { getArticleIdByPath } = load('lib/article-routes.ts');
  const intermediate = '/articles/ai/chatgpt-plus-subscription';
  const current = '/articles/ai/chatgpt-subscription';
  const suffix = '?fromSeries=ai-tools#h-2';
  const previous = resolveContentItem(intermediate + suffix);
  const active = resolveContentItem(current + suffix);
  assert.equal(getArticleIdByPath(intermediate), 'chatgpt-how-to-subscribe');
  assert.equal(previous.href, current + suffix);
  assert.equal(previous.contentKey, '/articles/ai/AvKolCFm');
  assert.deepEqual(previous, active);
});

test('stored short links normalize only known site articles and merge the current series with the stored fragment', async () => {
  let stored;
  const load = createTsLoader({
    '@/lib/short-url': { isRedisConfigured: () => true, getOriginalUrl: async () => stored },
    '@/lib/ratelimit': { getRedirectLimit: () => ({ limit: async () => ({ success: true }) }), getClientIp: () => 'local' },
  });
  const { GET } = load('app/s/[id]/route.ts');
  const { getArticleRoute } = load('lib/article-routes.ts');
  const { genUid } = load('lib/article-uid.ts');
  const canonical = getArticleRoute({ id: 'how-to-buy-bitcoin' });
  for (const original of ['/articles/how-to-buy-bitcoin', '/articles/crypto/how-to-buy-bitcoin', canonical, '/s/' + genUid('how-to-buy-bitcoin')]) {
    stored = 'https://wise-invest.org' + original + '?stage=wallet&tag=old&utm_source=qr#h-11';
    const response = await shortRequest(GET, 'custom', '?stage=exchange&tag=a&tag=b');
    const location = new URL(response.headers.get('Location'));
    assert.equal(response.status, 308);
    assert.equal(location.origin + location.pathname, base + canonical);
    assert.deepEqual(location.searchParams.getAll('stage'), ['exchange']);
    assert.deepEqual(location.searchParams.getAll('tag'), ['a', 'b']);
    assert.equal(location.searchParams.get('utm_source'), 'qr');
    assert.equal(location.hash, '#h-11');
  }
  for (stored of ['https://other.example/articles/how-to-buy-bitcoin?via=qr#here', base + '/articles/categories/crypto', base + '/articles/crypto/no-such-article']) {
    const response = await shortRequest(GET, 'custom', '?tag=a');
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('Location'), stored);
  }
  stored = undefined;
  assert.equal((await shortRequest(GET, 'unknown')).status, 404);
});

test('proxied short links use the trusted visitor origin for articles and relative site targets', async () => {
  let stored;
  const load = createTsLoader({
    '@/lib/short-url': { isRedisConfigured: () => true, getOriginalUrl: async () => stored },
    '@/lib/ratelimit': { getRedirectLimit: () => ({ limit: async () => ({ success: true }) }), getClientIp: () => 'local' },
  });
  const { GET } = load('app/s/[id]/route.ts');
  const { getArticleRoute } = load('lib/article-routes.ts');
  const { genUid } = load('lib/article-uid.ts');
  const articleId = 'how-to-buy-bitcoin';
  const canonical = getArticleRoute({id: articleId});
  const request = (id, host) => GET(
    new Request('http://localhost:3102/s/' + id + '?tag=a&tag=b', { headers: { host } }),
    { params: Promise.resolve({ id }) },
  );
  for (const [host, origin] of [['127.0.0.1:3102', 'http://127.0.0.1:3102'], ['wise-invest.org', base], ['www.wise-invest.org', base]]) {
    const deterministic = await request(genUid(articleId), host);
    assert.equal(deterministic.status, 308);
    assert.equal(deterministic.headers.get('Location'), origin + canonical + '?tag=a&tag=b');
    for (stored of ['/articles/how-to-buy-bitcoin#h-11', base + '/articles/how-to-buy-bitcoin#h-11', base + '/articles/crypto/how-to-buy-bitcoin#h-11']) {
      const article = await request('custom', host);
      assert.equal(article.status, 308);
      assert.equal(article.headers.get('Location'), origin + canonical + '?tag=a&tag=b#h-11');
    }
    stored = '/articles/categories/crypto?sort=recent#topic';
    const catalog = await request('custom', host);
    assert.equal(catalog.status, 302);
    assert.equal(catalog.headers.get('Location'), origin + stored);
    stored = 'https://other.example/articles/how-to-buy-bitcoin?from=share#h-1';
    const external = await request('custom', host);
    assert.equal(external.status, 302);
    assert.equal(external.headers.get('Location'), stored);
  }
});
