import { createTsLoader, loadTsModule } from './helpers/load-ts-module.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const { getArticleRoute } = loadTsModule('lib/article-routes.ts');

function harness({ signedIn = true, database = true, saved = [], list = false } = {}) {
  const records = new Map(saved.map(item => [item.contentKey, item]));
  const lookups = [];
  const events = [];
  function matches(where, item) {
    assert.equal(where.userId, 'reader-1');
    return item.favoritedAt && (!where.contentType || (typeof where.contentType === 'string'
      ? item.contentType === where.contentType : where.contentType.in.includes(item.contentType))) &&
      (!where.contentKey?.startsWith || item.contentKey.startsWith(where.contentKey.startsWith)) &&
      (!where.NOT?.contentKey?.startsWith || !item.contentKey.startsWith(where.NOT.contentKey.startsWith)) &&
      (!where.OR || where.OR.some(clause => clause.contentKey?.in.includes(item.contentKey) ||
        (clause.title && item.title.toLowerCase().includes(clause.title.contains.toLowerCase()))));
  }
  const load = createTsLoader({
    '@/auth': { auth: async () => signedIn ? { user: { id: 'reader-1' } } : null },
    '@/lib/articles': { getAllArticles: () => [], getArticleRoute },
    '@/lib/prisma': {
      isDatabaseConfigured: () => database,
      getPrisma() {
        assert.ok(database, 'must not access an unavailable database');
        return {
          userContentItem: {
            async findUnique(query) {
              lookups.push(query);
              assert.equal(query.where.userId_contentType_contentKey.userId, 'reader-1');
              return records.get(query.where.userId_contentType_contentKey.contentKey) ?? null;
            },
            async findMany({ where, skip, take }) {
              assert.ok(list, 'An individual favorite lookup must not use the account preview');
              return [...records.values()].filter(item => matches(where, item)).slice(skip, skip + take);
            },
            async count({ where }) { return [...records.values()].filter(item => matches(where, item)).length; },
            async upsert({ where, create, update }) {
              const key = where.userId_contentType_contentKey.contentKey;
              records.set(key, records.has(key) ? { ...records.get(key), ...update } : create);
            },
          },
          contentEvent: { async create(event) { events.push(event); } },
          $transaction: queries => Promise.all(queries),
        };
      },
    },
  });
  return {
    ...load('app/api/account/content-library/route.ts'),
    ...load('app/api/content/activity/route.ts'),
    records, lookups, events,
  };
}

const href = '/articles/series/us-stock-zero-to-one';
const statusRequest = value => new Request(`http://localhost/api/account/content-library?href=${encodeURIComponent(value)}`);
const activityRequest = (eventType, target = href) => new Request('http://localhost/api/content/activity', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ eventType, href: target, title: '美股从 0~1 投资开户教程', summary: '从账户准备到首次交易。', metadata: { seriesId: 'us-stock-zero-to-one', kind: 'series' } }),
});

test('series favorites persist through the existing content activity store and can be removed', async () => {
  const api = harness();
  assert.equal((await (await api.GET(statusRequest(href))).json()).favorited, false);
  assert.deepEqual(await (await api.POST(activityRequest('FAVORITE_ADD'))).json(), { ok: true, favorited: true });
  assert.equal((await (await api.GET(statusRequest(href))).json()).favorited, true);
  const saved = api.records.get(href);
  assert.equal(saved.contentType, 'ARTICLE');
  assert.equal(saved.href, href);
  assert.equal(saved.title, '美股从 0~1 投资开户教程');
  assert.equal(saved.summary, '从账户准备到首次交易。');
  assert.deepEqual(api.events[0].data.metadata, { seriesId: 'us-stock-zero-to-one', kind: 'series' });
  assert.deepEqual(await (await api.POST(activityRequest('FAVORITE_REMOVE'))).json(), { ok: true, favorited: false });
  assert.equal((await (await api.GET(statusRequest(href))).json()).favorited, false);
});

test('old series favorites restore by canonical key even outside the latest eight items', async () => {
  const saved = [...Array.from({ length: 9 }, (_, i) => ({ contentKey: `/articles/index/article-${i}`, favoritedAt: new Date() })), { contentKey: href, favoritedAt: new Date('2025-01-01') }];
  const api = harness({ saved });
  const result = await (await api.GET(statusRequest(`https://www.wise-invest.org${href}?route=overview#stage-banks`))).json();
  assert.equal(result.favorited, true);
  assert.deepEqual(api.lookups[0].where.userId_contentType_contentKey, { userId: 'reader-1', contentType: 'ARTICLE', contentKey: href });
});

test('guests cannot save favorites, including when the database is unavailable', async () => {
  for (const database of [true, false]) {
    const api = harness({ signedIn: false, database });
    assert.equal((await api.GET(statusRequest(href))).status, 401);
    assert.equal((await api.POST(activityRequest('FAVORITE_ADD'))).status, 401);
    assert.equal(api.records.size, 0);
  }
});

test('unavailable persistence never reports a successful favorite mutation', async () => {
  const api = harness({ database: false });
  assert.equal((await api.GET(statusRequest(href))).status, 200);
  assert.equal((await api.POST(activityRequest('FAVORITE_ADD'))).status, 503);
  assert.equal((await api.POST(activityRequest('FAVORITE_REMOVE'))).status, 503);
});

test('favorite status lookup rejects external and empty URLs', async () => {
  const api = harness();
  for (const value of ['', 'https://example.com/articles/series/test', '//example.com/articles/series/test']) {
    assert.equal((await api.GET(statusRequest(value))).status, 400);
  }
  assert.equal(api.lookups.length, 0);
});

test('category and subcategory favorites persist by taxonomy ID across canonical routes and aliases', async () => {
  const api = harness();
  const domain = '/articles/categories/crypto';
  const topic = '/articles/categories/etf/selection';
  for (const target of ['/articles/crypto?sort=newest#list', domain, '/articles/categories/investing/etfs', topic, '/articles/offers']) {
    assert.equal((await (await api.POST(activityRequest('FAVORITE_ADD', target))).json()).favorited, true);
  }
  assert.equal(api.records.size, 3);
  assert.equal(api.records.get('crypto').contentType, 'ARTICLE_CATEGORY');
  assert.equal(api.records.get('crypto').href, domain);
  assert.equal(api.records.get('crypto').title, '加密资产');
  assert.equal(api.records.get('etf-selection').href, topic);
  assert.equal(api.records.get('offers').href, '/articles/offers');
  assert.deepEqual(await (await api.GET(statusRequest(`https://wise-invest.org${topic}/?sort=newest#list`))).json(), { ok: true, href: topic, favorited: true });
  assert.equal((await (await api.POST(activityRequest('FAVORITE_REMOVE', '/articles/categories/investing/etfs'))).json()).favorited, false);
  assert.equal((await (await api.GET(statusRequest(topic))).json()).favorited, false);

  for (const target of ['/articles/categories', '/articles/categories/crypto/nope', '/articles/VIP', 'https://example.com/articles/categories/crypto', '//www.wise-invest.org/articles/categories/crypto']) {
    assert.equal((await api.GET(statusRequest(target))).status, 400, target);
    assert.equal((await api.POST(activityRequest('FAVORITE_ADD', target))).status, 400, target);
  }
  assert.equal((await api.POST(activityRequest('VIEW', domain))).status, 400);
});

test('favorite filters distinguish existing article/series records and search the current category metadata', async () => {
  const favorite = { title: '历史记录', favoritedAt: new Date() };
  const api = harness({ list: true, saved: [
    { ...favorite, contentType: 'ARTICLE_CATEGORY', contentKey: 'crypto', href: '/articles/crypto' },
    { ...favorite, contentType: 'ARTICLE', contentKey: href, href },
    { ...favorite, contentType: 'ARTICLE', contentKey: '/articles/crypto/biance-guide', href: '/articles/crypto/binance-register' },
    { ...favorite, contentType: 'ROADMAP_ROUTE', contentKey: '/roadmap', href: '/roadmap' },
  ] });
  const list = query => api.GET(new Request(`http://localhost/api/account/content-library?view=favorites&${query}`));
  assert.equal((await (await list('')).json()).total, 3);
  assert.equal((await (await list('type=article')).json()).total, 1);
  assert.equal((await (await list('type=series')).json()).favorites[0].href, href);
  const categories = await (await list(`type=category&q=${encodeURIComponent('加密资产')}`)).json();
  assert.equal(categories.count, 3);
  assert.equal(categories.total, 1);
  assert.equal(categories.favorites[0].title, '加密资产');
  assert.equal(categories.favorites[0].href, '/articles/categories/crypto');
  assert.equal(categories.favorites[0].category, 'crypto');
  assert.equal(categories.favorites[0].contentKey, undefined);
  assert.equal((await list('type=__proto__')).status, 400);
});
