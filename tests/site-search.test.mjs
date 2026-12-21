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
      const registration = query.includes('注册');
      if (registration) assert.equal(result.items[0].articleId, tutorial, query);
      assert.equal(result.items[registration ? 1 : 0].platformSlug, slug, query);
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

const guides = load('lib/articles.ts').getAllArticles();
const { filterArticleLibrary } = load('lib/article-library-filters.ts');
const { searchLearningLinks } = load('lib/learning-links.ts');
const { resolveArticleReadingLocation } = load('lib/article-reading-location.ts');
const { guideChapter } = load('lib/guide-intent.ts');
const searchCatalog = [...productItems, ...guides.map(article => ({
  id: article.id, articleId: article.id, label: article.title, description: article.summary,
  searchText: article.categoryId, group: '文章教程', priority: 70,
}))];

function checkTask(query, expected, heading) {
  const result = getSearchResults(searchCatalog, query);
  assert.equal(result.items[0]?.articleId, expected, query);
  assert.equal(result.groups[0].direct, true, query);
  const [article] = filterArticleLibrary(guides, { query });
  assert.equal(article?.id, expected, query);
  if (heading) assert.match(resolveArticleReadingLocation(article.content, result.intent.chapter).heading, heading, query);
}

for (const [brand, slug, main, eligibility, existing, deposit, withdrawal] of [
  ['币安', 'binance', 'biance-guide', 'binance-mainland-eligibility', 'binance-referral', 'binance-first-deposit', 'crypto-selling-and-cashout'],
  ['欧易', 'okx', 'okx-guide', 'okx-mainland-eligibility', 'okx-bybit-missing-referral-code', 'okx-c2c-buy-usdt', 'crypto-selling-and-cashout'],
  ['Bitget', 'bitget', 'bitget-exchange', 'bitget-review', 'bitget-referral', 'bitget-exchange', 'bitget-exchange'],
  ['Gate.io', 'gate', 'gate-exchange-guide', 'gate-review', 'gate-referral-code', 'gate-exchange-guide', 'gate-exchange-guide'],
  ['Bybit', 'bybit', 'bybit-guide', 'bybit-review', 'okx-bybit-missing-referral-code', 'bybit-deposit-eligibility', 'bybit-guide'],
  ['海妖', 'kraken', 'kraken-guide', 'kraken-review', 'kraken-referral-code', 'kraken-guide', 'kraken-bank-withdrawal'],
]) {
  test('交易所品牌、资格、注册、邀请码、补绑和资金路径 · ' + brand, () => {
    assert.equal(getSearchResults(searchCatalog, brand).items[0]?.platformSlug, slug);
    checkTask(brand + ' 评测', slug + '-review');
    checkTask(brand + ' 靠谱吗', slug + '-review', /安全|可靠/);
    checkTask(brand + ' 大陆可以注册吗', eligibility, eligibility.endsWith('review') && /大陆|适合谁/);
    checkTask(brand + ' 注册教程', main, /注册/);
    checkTask(brand + ' 邀请码', slug + '-referral-code');
    checkTask(brand + ' 邀请码在哪填', slug + '-referral-code', /填|输入/);
    checkTask(brand + ' 老用户补绑邀请码', existing, existing.endsWith('-code') && /漏填|已注册|注册后/);
    checkTask(brand + ' 手续费', slug + '-fee');
    checkTask(brand + ' 入金', deposit, deposit === main && /转入|转进|入金/);
    checkTask(brand + ' 提现', withdrawal, withdrawal === main && /转出|提币/);
  });
}

test('钱包、卡片、认证失败、奖励和余额使用各自的教程', () => {
  checkTask('Bitget Wallet Card 邀请码', 'bitget-vcard', /Wallet Card 怎么一步步申请/);
  checkTask('Bybit 卡邀请码', 'bybit-vcard', /开虚拟卡/);
  checkTask('Gate Card 邀请码', 'Gate-vcard', /申请 Gate Card/);
  checkTask('欧易 Web3 钱包手续费', 'okx-fee', /Web3 钱包/);
  checkTask('Kraken Wallet 注册', 'kraken-review', /Kraken Wallet/);
  checkTask('币安 Web3 钱包', 'biance-guide', /哪种账户/);
  checkTask('Gate Wallet 邀请码', 'gate-review', /Gate Wallet/);
  checkTask('币安 KYC 失败', 'kyc-failed');
  checkTask('币安地址认证', 'binance-mainland-eligibility', /地址证明/);
  checkTask('Bitget 注册奖励', 'bitget-signup-reward-status');
  checkTask('Bybit UTA 可转余额', 'bitget-bybit-uta-balances');
  checkTask('Bitget 与 Bybit UTA 对比', 'bitget-vs-bybit-uta');
  checkTask('OKX 链上充值', 'crypto-transfer-basics', /收款端/);
  checkTask('OKX 充值 BTC', 'crypto-transfer-basics', /收款端/);
  checkTask('欧易 邀请码可以补吗', 'okx-bybit-missing-referral-code', /OKX 已注册/);
  checkTask('币安 老账户忘记密码', 'crypto-account-security');
  checkTask('海妖 返佣', 'kraken-referral-code', /返佣比例/);
  checkTask('欧易 C2C 安全吗', 'crypto-c2c-freeze');
  checkTask('欧易 注册完怎么查邀请人', 'okx-referral-code', /怎么查 OKX 邀请人/);
  checkTask('Bybit 联盟码怎么查', 'bybit-referral-code', /在哪查联盟码/);
  checkTask('Bitget 查上级', 'bitget-referral', /上级邀请人/);
  checkTask('币安 查上级', 'binance-referral', /上级邀请人/);
});

for (const [query, expected, heading] of [
  ['币安', 'platform-binance'], ['BINANCE', 'platform-binance'], ['BIT', 'platform-bit'],
  ['Bitget', 'platform-bitget'], ['Bybit', 'platform-bybit'], ['Bitget Wallet Card', 'platform-bitget-wallet-card'],
  ['Bitget 地址证明', 'bitget-proof-of-address'], ['币安邀请码怎么补填', 'binance-referral'],
  ['币安入金手续费', 'binance-deposit-fee-breakdown'], ['币安手续费', 'binance-fee'],
  ['币安充值', 'binance-first-deposit'], ['币安赚币', 'exchange-yield-mechanics'],
  ['OKX 邀请码', 'okx-referral-code'], ['欧易补填邀请码', 'okx-bybit-missing-referral-code', /OKX 已注册/],
  ['Bybit 忘填邀请码', 'okx-bybit-missing-referral-code', /Bybit 注册后/],
  ['海妖提现', 'kraken-bank-withdrawal'], ['Kraken 提现到 iFAST', 'kraken-bank-withdrawal', /iFAST 收欧元/],
  ['海妖提现到众安', 'kraken-bank-withdrawal', /众安收美元/],
  ['海妖注册认证', 'kraken-guide'], ['Kraken Pro 充值', 'kraken-guide'],
  ['Kraken 交易所评测', 'kraken-review'], ['海妖靠谱吗', 'kraken-review'],
  ['海妖邀请码', 'kraken-referral-code'], ['Kraken 手续费', 'kraken-fee'],
  ['众安转到复星证券', 'ifas-fuxing', /众安入金/], ['iFAST 汇款到复星', 'ifas-fuxing', /ifast 入金/i],
  ['SafePal 入金盈透', 'safepal-za-ibkr-funding', /SafePal 路径/],
  ['众安汇款至 IBKR', 'safepal-za-ibkr-funding', /众安路径/],
  ['OKX 转到 Bitget', 'okx-to-bitget-usdt'], ['欧易转币到 Bitget', 'okx-to-bitget-usdt'],
  ['Bitget 怎么从 OKX 收款', 'okx-to-bitget-usdt'], ['Bitget ← OKX', 'okx-to-bitget-usdt'],
  ['OKX 转 Bitget 没到账', 'okx-to-bitget-usdt', /还没到账/],
]) {
  test('搜索首项与真实目录一致 · ' + query, () => {
    const linkedIds = searchLearningLinks(query).map(link => link.articleId ?? 'learning-' + link.href);
    const result = getSearchResults(searchCatalog, query, { linkedIds });
    assert.equal(result.items[0]?.id, expected);
    assert.equal(result.items.filter(item => item.id === expected).length, 1);
    assert.equal(result.groups[0].items[0], result.items[0]);
    if (expected.startsWith('platform-')) return;
    assert.equal(result.groups[0].direct, true);
    const full = filterArticleLibrary(guides, { query, linkedArticleIds: linkedIds });
    assert.equal(full[0]?.id, expected);
    if (heading) {
      assert.match(resolveArticleReadingLocation(full[0].content, result.intent.chapter).heading, heading);
      if (expected !== 'okx-to-bitget-usdt') {
        assert.ok(result.matchedPlatforms.some(p => guideChapter(expected, p.slug) === result.intent.chapter));
      }
    }
  });
}

for (const [query, excluded] of [
  ['Bitget 转到 OKX', 'okx-to-bitget-usdt'], ['Bitget to OKX', 'okx-to-bitget-usdt'],
  ['OKX ← Bitget', 'okx-to-bitget-usdt'], ['iFAST 转到 Kraken', 'kraken-bank-withdrawal'],
  ['复星证券转到众安', 'ifas-fuxing'], ['盈透转到 SafePal', 'safepal-za-ibkr-funding'],
]) {
  test('反方向不推荐相反的教程 · ' + query, () => {
    const result = getSearchResults(searchCatalog, query, { preview: false, linkedIds: [excluded] });
    assert.match(result.intent.notice, /暂无该方向/);
    assert.ok(!result.items.some(item => item.articleId === excluded));
    assert.ok(!filterArticleLibrary(guides, { query, linkedArticleIds: [excluded] }).some(a => a.id === excluded));
    if (excluded === 'okx-to-bitget-usdt') {
      assert.equal(result.items[0].articleId, 'crypto-transfer-basics');
      const guide = guides.find(a => a.id === result.intent.articleId);
      const headings = result.intent.checks.map(step => resolveArticleReadingLocation(guide.content, step.chapter).heading);
      assert.match(headings[0], /收款端/);
      assert.match(headings[1], /点发送之前/);
      assert.match(headings[2], /没到账/);
    }
  });
}

test('比较不推断转账方向，暂未加载的教程不凭空出现在结果中', () => {
  assert.equal(getSearchResults(searchCatalog, 'OKX 和 Bitget 提现费用对比').intent, undefined);
  const partial = getSearchResults(productItems, 'Kraken 提现到 iFAST');
  assert.equal(partial.groups[0].group, '产品专题');
  assert.equal(partial.articleCount, 0);
});
