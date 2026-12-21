import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader, loadTsModule as load } from './helpers/load-ts-module.mjs';

const { questionGroups, questionsHref, questionsPath, searchPlatformQuestions } = load('lib/platform-questions.ts');
const { platformCollections } = load('lib/platform-collections.ts');
const { platformProfiles } = load('lib/platform-profiles.ts');
const { platforms, getPlatformHref } = load('lib/platforms.ts');
const { getArticleRoute } = load('lib/article-routes.ts');
const { siteConfig } = load('lib/config.ts');
const page = createTsLoader({ './questions.module.css': {} })('app/platforms/questions/page.tsx');
const entries = questionGroups.flatMap(group => group.entries);
const canonical = siteConfig.url('/platforms/questions');
const props = (params = {}) => ({ searchParams: Promise.resolve(params) });
const render = async params => renderToStaticMarkup(await page.default(props(params)));

test('the question library includes every profile and guide exactly once, with stable anchors and real routes', () => {
  const byId = new Map(entries.map(item => [item.id, item]));
  assert.equal(byId.size, entries.length);
  assert.equal(entries.length, platforms.length + platforms.filter(p => p.invitationFaq).length + platformCollections.flatMap(c => c.guides).length);
  for (const p of platforms) {
    const entry = byId.get('product-' + p.slug);
    assert.equal(entry.question, platformProfiles[p.slug].question);
    assert.equal(entry.answer, platformProfiles[p.slug].answer);
    assert.equal(entry.tutorial, getArticleRoute({ id: p.mainArticleId }));
    assert.equal(entry.productHref, getPlatformHref(p.slug));
  }
  for (const c of platformCollections) {
    for (const guide of c.guides) {
      const entry = byId.get('guide-' + c.slug + '-' + guide.articleId);
      assert.equal(entry.question, guide.question);
      assert.equal(entry.answer, guide.answer);
      assert.equal(entry.tutorial, getArticleRoute({ id: guide.articleId }));
    }
  }
});

test('six invitation questions point to their own exchange guides and are searchable with Chinese and English aliases', () => {
  for (const [slug, alias] of Object.entries({ binance: '币安', okx: '欧易', bitget: 'Bitget', bybit: 'Bybit', kraken: '海妖', gate: 'Gate.io' })) {
    const product = platforms.find(p => p.slug === slug);
    const guide = product.invitationFaq;
    const entry = entries.find(item => item.id === 'invitation-' + slug);
    assert.equal(entry.question, guide.question);
    assert.equal(entry.answer, guide.answer);
    assert.equal(entry.productHref, getPlatformHref(slug));
    assert.equal(entry.tutorial, getArticleRoute({ id: slug + '-referral-code' }));
    for (const term of [alias + '邀请码', slug + ' 邀请码']) {
      const items = searchPlatformQuestions(term, 'exchanges').groups.flatMap(group => group.entries);
      assert.ok(items.includes(entry), term);
    }
    for (const id of [guide.articleId, product.featuredGuide.articleId]) {
      assert.ok(product.sections.some(section => !section.shared && section.articleIds.includes(id)), id);
    }
  }
});

test('question search combines aliases, product categories and question text, prioritizing a direct match', () => {
  const ids = (...args) => searchPlatformQuestions(...args).groups.flatMap(group => group.entries.map(item => item.id));
  assert.equal(ids('StarryBlu')[0], 'product-starryblu');
  assert.ok(ids('StarryBlu').includes('guide-crypto-cards-starryblu-is-ucard'));
  assert.deepEqual(ids('海妖 提现', 'crypto-exchanges'), ['product-kraken']);
  assert.deepEqual(ids('  INTERACTIVE   brokers ', 'us-brokers'), ['product-ibkr']);
  assert.equal(ids('ＢＩＴ')[0], 'product-bit');
  assert.ok(!ids('BIT').includes('product-bitget'));
  assert.ok(ids('汇款附言').includes('guide-us-brokers-bank-broker-funding-details'));
  const other = searchPlatformQuestions('海妖', 'banks');
  assert.deepEqual(ids('海妖'), ['product-kraken','invitation-kraken','guide-crypto-exchanges-kraken-review']);
  assert.equal(other.total, 3);
  assert.equal(other.count, 0);
  assert.equal(ids('海妖交易所')[0], 'product-kraken');
  assert.equal(ids('币安交易所')[0], 'product-binance');
  assert.equal(ids('Gate U 卡')[0], 'product-gate-card');
  assert.deepEqual(ids('Bitget 与 Bybit UTA 对比'), ['guide-crypto-exchanges-bitget-vs-bybit-uta']);
  assert.deepEqual(ids('A 股'), ['product-galaxy']);
  assert.equal(ids('', 'missing-topic').length, entries.length);
  assert.equal(questionsHref(''), questionsPath);
  assert.equal(questionsHref('Wise & StarryBlu', 'transfers'), '/platforms/questions?q=Wise+%26+StarryBlu&topic=transfers');
});

test('initial HTML exposes all questions, answers, linked tutorials, products and comparisons without relying on JavaScript', async () => {
  const html = await render();
  const [crumbs, faq] = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(crumbs.itemListElement.at(-1).item, canonical);
  assert.equal(faq.url, canonical);
  assert.equal(faq.mainEntity.length, entries.length);
  for (const [index, item] of entries.entries()) {
    const disclosure = html.split(`id="${item.id}"`)[1].split('</details>')[0];
    assert.ok(disclosure.includes(item.question) && disclosure.includes(item.answer), item.id);
    assert.ok(disclosure.includes(`href="${item.tutorial}"`));
    if (item.productHref) assert.ok(disclosure.includes(`href="${item.productHref}"`));
    assert.equal(faq.mainEntity[index].url, canonical + '#' + item.id);
    assert.equal(faq.mainEntity[index].name, item.question);
    assert.equal(faq.mainEntity[index].acceptedAnswer.text, item.answer);
  }
  for (const c of platformCollections) assert.ok(html.includes(`href="${getPlatformHref(c.slug)}"`), c.slug);
});

test('query variants use the same canonical and noindex, and filtered HTML reflects the selected category', async () => {
  for (const params of [{}, { q: '海妖' }, { q: '' }, { topic: 'banks' }, { topic: ['cards', 'banks'] }, { utm_source: 'test' }]) {
    const metadata = await page.generateMetadata(props(params));
    assert.equal(metadata.alternates.canonical, canonical);
    assert.deepEqual(metadata.robots, { index: !Object.keys(params).length, follow: true });
  }
  const html = await render({ q: '海妖', topic: 'exchanges' });
  assert.match(html, /id="product-kraken"/);
  assert.doesNotMatch(html, /id="product-binance"/);
  const empty = await render({ q: '海妖', topic: 'banks' });
  assert.match(empty, /查看其他类别的 3 个匹配问题/);
  assert.doesNotMatch(empty, /FAQPage/);
});
