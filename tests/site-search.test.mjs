import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTsModule as load } from './helpers/load-ts-module.mjs';

const { matchSearchPlatforms, getSearchResults } = load('lib/site-search.ts');
const { platforms, searchPlatforms, getRoadmapPlatform, getPlatformHref } = load('lib/platforms.ts');
const slugs = query => matchSearchPlatforms(query).map(item => item.slug);
const productItems = platforms.map(platform => ({
  id: `platform-${platform.slug}`, platformSlug: platform.slug, label: platform.name,
  description: platform.description, searchText: platform.aliases.join(' '), group: '产品专题', priority: 92,
}));
const items = [...productItems,
  { id: 'quick', label: '交易所注册入金', description: 'Binance OKX Bitget 注册入口', searchText: '币安 注册', group: '常用入口', priority: 94 },
  { id: 'guide', articleId: 'biance-guide', label: '币安注册入金完整教程', description: '实名认证与第一笔买币', searchText: '', group: '文章教程', priority: 70 },
  { id: 'referral', label: '币安老用户怎么补填邀请码？', description: '返佣补绑操作', searchText: '', group: '文章教程', priority: 70 },
  { id: 'other', label: 'OKX 注册与邀请码', description: '欧易开户注册', searchText: '', group: '文章教程', priority: 70 },
  { id: 'calculator', label: '复利计算器', description: '计算复利增长', searchText: '工具', group: '工具', priority: 72 },
];

test('Chinese, English, case, whitespace and known misspellings resolve to the same product', () => {
  for (const query of ['币安', 'Binance', '  BINANCE  ', 'ｂｉｎａｎｃｅ', 'biance']) assert.deepEqual(slugs(query), ['binance'], query);
  for (const query of ['海妖', 'Kraken', 'Kraken Pro']) assert.deepEqual(slugs(query), ['kraken'], query);
  assert.deepEqual(slugs('Interactive Brokers'), ['ibkr']);
  assert.deepEqual(slugs('嘉信'), ['schwab']);
  assert.deepEqual(slugs('致富'), ['chief']);
  assert.deepEqual(slugs('MP'), ['mp-card']);
});

test('specific product identities beat a contained brand without losing explicit comparisons', () => {
  assert.deepEqual(slugs('Bitget'), ['bitget']);
  assert.deepEqual(slugs('Bitget Wallet'), ['bitget-wallet-card']);
  assert.deepEqual(slugs('Bitget Wallet Card 开卡'), ['bitget-wallet-card']);
  assert.deepEqual(slugs('Gate.io'), ['gate']);
  assert.deepEqual(slugs('Gate Card'), ['gate-card']);
  assert.deepEqual(new Set(slugs('Bitget 与 Bitget Wallet 对比')), new Set(['bitget', 'bitget-wallet-card']));
  assert.deepEqual(new Set(slugs('币安和欧易哪个好')), new Set(['binance', 'okx']));
});

test('generic categories and incidental substrings are not mistaken for products', () => {
  for (const query of ['冷钱包', '钱包卡', '银行', 'investigate', 'otherwise', 'Wise Invest', 'Wise VIP', 'amazon']) {
    assert.deepEqual(slugs(query), [], query);
  }
  assert.deepEqual(slugs('Binan'), ['binance']);
});

test('BIT, Bitget and Bybit stay separate from roadmap through directory, site search and primary tutorial', () => {
  const cases = [
    ['bit', 'bit', 'bit-account-guide', ['bit', 'ＢＩＴ', 'BIT 开户', 'BIT美股', 'BIT 钱包']],
    ['bitget-exchange', 'bitget', 'bitget-exchange', ['Bitget', 'BITGET 注册', 'Bitget交易所']],
    ['bybit', 'bybit', 'bybit-guide', ['bybit', 'Bybit 注册', 'BYBIT交易所']],
    ['bitget-wallet', 'bitget-wallet-card', 'bitget-vcard', ['Bitget Wallet', 'Bitget钱包', 'Bitget 卡']],
    ['bybit-card', 'bybit-card', 'bybit-vcard', ['Bybit Card', 'Bybit卡']],
  ];
  const mainIds = new Set(cases.map(([, , id]) => id));
  const rows = load('lib/articles.ts').getAllArticles().filter(article => mainIds.has(article.id)).map(article => ({
    articleId: article.id, id: article.id, group: '文章教程', label: article.title, description: article.summary,
    searchText: '', priority: 70,
  }));
  for (const [node, slug, tutorial, queries] of cases) {
    const product = getRoadmapPlatform(node);
    assert.equal(getPlatformHref(product.slug), '/platforms/' + slug);
    assert.equal(product.mainArticleId, tutorial);
    for (const query of queries) {
      assert.deepEqual(searchPlatforms(query).map(item => item.slug), [slug], query);
      assert.deepEqual(slugs(query), [slug], query);
      const result = getSearchResults([...items, ...rows], query);
      assert.equal(result.items[0].platformSlug, slug, query);
      assert.equal(result.items.find(item => item.articleId)?.articleId, tutorial, query);
    }
  }
  assert.deepEqual(new Set(slugs('BIT、Bitget 与 Bybit 对比')), new Set(['bit', 'bitget', 'bybit']));
  assert.deepEqual(slugs('Bitcoin'), []);
});

test('brand search puts its hub and canonical tutorial ahead of broad entry points', () => {
  const result = getSearchResults(items, 'BINANCE');
  assert.equal(result.items[0].id, 'platform-binance');
  assert.equal(result.items[1].id, 'guide');
  assert.ok(result.items.findIndex(item => item.id === 'quick') > result.items.findIndex(item => item.id === 'guide'));
  assert.ok(!result.items.some(item => item.id === 'other'));
  assert.deepEqual(result.items, result.groups.flatMap(group => group.items));
});

test('a brand plus a task ranks its matching operation ahead of the overview tutorial', () => {
  for (const query of ['币安补填邀请码', 'Binance 补填邀请码']) {
    const result = getSearchResults(items, query);
    assert.equal(result.items[0].id, 'platform-binance');
    assert.equal(result.items[1].id, 'referral');
    assert.ok(!result.items.some(item => item.id === 'other'));
  }
});

test('unrelated product copy cannot become a second product result, and generic search still works', () => {
  const result = getSearchResults(items, 'Kraken');
  assert.deepEqual(result.items.filter(item => item.platformSlug).map(item => item.platformSlug), ['kraken']);
  assert.equal(getSearchResults(items, '复利').items[0].id, 'calculator');
  assert.equal(getSearchResults(items, 'zzxxyy999').items.length, 0);
  assert.equal(getSearchResults(items, '').matchedPlatforms.length, 0);
});

test('growing article collections keep a short preview without truncating full results', () => {
  const manyArticles = Array.from({ length: 100 }, (_, index) => ({
    id: `article-${index}`, label: `币安操作记录 ${index}`, description: '账户使用记录',
    searchText: '', group: '文章教程', priority: 70,
  }));
  const rows = [...items, ...manyArticles];
  const preview = getSearchResults(rows, 'Binance');
  const full = getSearchResults(rows, 'Binance', { preview: false });
  assert.equal(preview.groups.find(group => group.group === '文章教程').items.length, 5);
  assert.equal(preview.articleCount, 102);
  assert.equal(full.items.filter(item => item.group === '文章教程').length, 102);
  assert.equal(full.items[0].id, preview.items[0].id);
  assert.deepEqual(preview.items, preview.groups.flatMap(group => group.items));
  const initial = getSearchResults(rows, '');
  assert.ok(initial.items.length <= 9);
  assert.ok(!initial.items.some(item => item.group === '文章教程' || item.group === '产品专题'));
});

test('direct product tutorials rank ahead of passing brand mentions', () => {
  const rows = [...items,
    { id: 'funding', articleId: 'crypto-c2c-funding', label: 'C2C 付款与到账', description: '订单操作', searchText: '', group: '文章教程', priority: 70 },
    { id: 'passing', label: '其他交易所教程', description: '可以从币安转入', searchText: '', group: '文章教程', priority: 70 },
  ];
  const results = getSearchResults(rows, 'Binance', { preview: false }).items;
  assert.ok(results.findIndex(item => item.id === 'funding') < results.findIndex(item => item.id === 'passing'));
});
