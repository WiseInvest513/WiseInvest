import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const mocks = {
  'next/link': ({ href, children }) => createElement('a', { href }, children),
  './article-learning-context.module.css': {},
  '@/lib/article-reading-progress-client': {},
  '@/lib/auth/nav-session-client': {},
};
const load = createTsLoader(mocks);
const { getAllArticles } = load('lib/articles.ts');
const { getArticleRoute } = load('lib/article-routes.ts');
const { exchangeLearningIds, getArticleShortcuts, getProductContinuationIds } = load('lib/article-learning-links.ts');
const { ArticleLearningContext } = load('components/article-learning-context.tsx');
const { guideIntent } = load('lib/guide-intent.ts');
const { getPlatform } = load('lib/platforms.ts');
const { extractToc } = load('lib/article-reading-location.ts');
const { splitArticleLead } = load('lib/article-lead.ts');
const articles = getAllArticles();
const route = id => getArticleRoute({ id });
const tocFor = id => extractToc(splitArticleLead(articles.find(a => a.id === id).content).body);
const shortcuts = id => getArticleShortcuts(id, tocFor(id), articles).map(s => s.href);
const exchanges = [
  // slug, registration, local chapter indices, new account, existing account, rebate, first continuation
  ['binance', 'biance-guide', [1, 3, 7], 1, route('binance-referral'), 4, 'binance-first-deposit'],
  ['okx', 'okx-guide', [1, 2, 3], 1, route('okx-bybit-missing-referral-code') + '#h-1', 5, 'okx-c2c-buy-usdt'],
  ['bitget', 'bitget-exchange', [1, 4, 8], 1, route('bitget-referral'), 4, 'bitget-proof-of-address'],
  ['bybit', 'bybit-guide', [2, 5, 6], 1, route('okx-bybit-missing-referral-code') + '#h-3', 6, 'bybit-deposit-eligibility'],
  ['gate', 'gate-exchange-guide', [1, 2, 4], 2, '#h-8', 5, 'gate-referral-code'],
  ['kraken', 'kraken-guide', [1, 4, 7], 2, '#h-8', 5, 'kraken-referral-code'],
];
const render = (articleId, list = articles, seriesContext) =>
  renderToStaticMarkup(createElement(ArticleLearningContext, { articleId, articles: list, seriesContext }));

test('Kraken shortcuts and search land on the right current headings and registered pages', () => {
  const content = articles.find(a => a.id === 'kraken-guide').content;
  const toc = extractToc(splitArticleLead(content).body);
  const links = getArticleShortcuts('kraken-guide', toc, articles);
  assert.deepEqual(links.map(l => l.href), ['#h-1', '#h-4', '#h-7', route('kraken-referral-code')]);
  for (const [query, index] of [['注册', 0], ['入金', 1]]) {
    assert.equal(guideIntent(query, [getPlatform('kraken')]).chapter, links[index].href);
  }
  assert.deepEqual(getArticleShortcuts('kraken-review', [], articles).map(l => l.href),
    ['kraken-guide', 'kraken-referral-code', 'kraken-fee', 'kraken-bank-withdrawal'].map(route));
  assert.deepEqual(getArticleShortcuts('kraken-guide', [], []), []);
});

test('each exchange separates reviews, registration, new codes, existing accounts and fees', () => {
  for (const [slug, main, headings, first, existing, rebate, next] of exchanges) {
    const review = slug + '-review';
    const code = slug + '-referral-code';
    const fees = slug + '-fee';
    assert.deepEqual(shortcuts(review).slice(0, 3), [main, code, fees].map(route), slug);
    assert.deepEqual(shortcuts(main), [...headings.map(n => '#h-' + n), route(code)], slug);
    assert.deepEqual(shortcuts(code), ['#h-' + first, existing, route(main), route(fees)], slug);
    assert.deepEqual(shortcuts(fees).slice(0, 3), ['#h-1', '#h-' + rebate, route(code)], slug);
    assert.equal(getProductContinuationIds(review)[0], main, review);
    assert.equal(getProductContinuationIds(main)[0], next, main);
    assert.ok(!getProductContinuationIds(main).includes(review), main);
    assert.equal(getProductContinuationIds(code)[0], fees, code);
  }
  for (const id of ['okx-bybit-missing-referral-code', 'binance-referral', 'bitget-referral']) {
    assert.ok(shortcuts(id).every(href => !href.includes('-register')), id);
    assert.ok(getProductContinuationIds(id).every(next => !route(next).includes('-register')), id);
  }
});

test('exchange shortcuts target current visible H2s or public canonical URLs', () => {
  const tasks = [
    'binance-referral', 'binance-first-deposit', 'binance-deposit-fee-breakdown', 'binance-p2p-payment-appeal',
    'binance-mainland-eligibility', 'crypto-c2c-funding', 'exchange-yield-mechanics', 'okx-mainland-eligibility',
    'okx-c2c-buy-usdt', 'okx-to-bitget-usdt', 'okx-bybit-missing-referral-code', 'bitget-referral',
    'bitget-proof-of-address', 'bitget-signup-reward-status', 'bitget-vs-bybit-uta', 'bitget-bybit-uta-balances',
    'bybit-deposit-eligibility', 'kraken-bank-withdrawal',
    ...exchanges.flatMap(([slug, main]) => [main, slug + '-review', slug + '-referral-code', slug + '-fee']),
  ];
  for (const id of tasks) assert.ok(exchangeLearningIds.includes(id), id);
  const urls = new Map(articles.map(a => [route(a.id), a.id]));
  for (const id of exchangeLearningIds) {
    const hrefs = shortcuts(id);
    assert.equal(hrefs.length, 4, id);
    assert.equal(new Set(hrefs).size, 4, id);
    for (const href of hrefs) {
      const [url, fragment] = href.split('#');
      const target = url ? urls.get(url) : id;
      assert.ok(target, id + ' → ' + href);
      if (fragment) assert.ok(tocFor(target).some(h => h.id === fragment && h.level === 2), href);
    }
    const next = getProductContinuationIds(id);
    assert.ok(next.length && !next.includes(id), id);
    for (const item of next) {
      assert.ok(articles.some(a => a.id === item), id + ' → ' + item);
      assert.doesNotMatch(item, /vcard|wallet|december/i);
    }
  }
  assert.deepEqual(getArticleShortcuts('okx-guide', [
    { level: 3, id: 'wrong', text: '欧易怎么注册' },
    { level: 2, id: 'moved', text: '欧易怎么注册' },
  ], []), [{ label: '注册认证', href: '#moved' }]);
  for (const id of ['Gate-vcard', 'Bybit-vcard', 'bitget-vcard']) {
    assert.deepEqual(getArticleShortcuts(id, tocFor('gate-exchange-guide'), articles), []);
  }
});

test('category continuation is rendered in initial HTML and respects product and task', () => {
  for (const [from, to] of [
    ['kraken-review', 'kraken-guide'], ['kraken-guide', 'kraken-referral-code'],
    ['kraken-referral-code', 'kraken-fee'], ['kraken-fee', 'kraken-bank-withdrawal'],
    ['kraken-bank-withdrawal', 'zhongan-intro'], ['bitget-review', 'bitget-exchange'],
    ['okx-review', 'okx-guide'], ['starryblu-passport-kyc', 'StarryBlu-vcard'],
  ]) {
    const html = render(from);
    assert.ok(html.includes('href="' + route(to) + '"'), from);
    assert.ok(!html.includes('href="' + route('biance-guide') + '"'), from);
  }
  const unavailable = articles.filter(a => a.id !== 'zhongan-intro');
  assert.ok(render('kraken-bank-withdrawal', unavailable).includes('href="' + route('ifast-guide') + '"'));
  assert.ok(!getProductContinuationIds('kraken-guide').includes('kraken-december-2026'));
  assert.deepEqual(getProductContinuationIds('Gate-vcard'), []);
  assert.deepEqual(getProductContinuationIds('okx-bybit-missing-referral-code'), ['okx-referral-code', 'bybit-referral-code']);
  assert.equal(getProductContinuationIds('bitget-vs-bybit-uta')[0], 'bitget-bybit-uta-balances');
  assert.equal(getProductContinuationIds('okx-to-bitget-usdt')[0], 'crypto-explorer-reading');
  for (const id of ['okx-bybit-missing-referral-code', 'okx-to-bitget-usdt', 'bitget-vs-bybit-uta', 'bitget-bybit-uta-balances']) {
    assert.ok(!render(id).includes(route('biance-guide')), id);
  }
});

test('completed tasks are skipped, including cross-category bank guides', () => {
  const completed = new Set(['kraken-referral-code', 'zhongan-intro']);
  const withProgress = createTsLoader({ ...mocks, react: { ...React, useState: () => [completed, () => {}] } });
  const { ArticleLearningContext } = withProgress('components/article-learning-context.tsx');
  for (const [articleId, next, skipped] of [
    ['kraken-guide', 'kraken-bank-withdrawal', 'kraken-referral-code'],
    ['kraken-bank-withdrawal', 'ifast-guide', 'zhongan-intro'],
  ]) {
    const html = renderToStaticMarkup(createElement(ArticleLearningContext, { articleId, articles }));
    assert.ok(html.includes('href="' + route(next) + '"'));
    assert.ok(!html.includes('href="' + route(skipped) + '"'));
  }
});

test('when the specific path is finished or unavailable, keep category navigation without an unrelated next article', () => {
  const completed = new Set();
  const withProgress = createTsLoader({ ...mocks, react: { ...React, useState: () => [completed, () => {}] } });
  const { ArticleLearningContext } = withProgress('components/article-learning-context.tsx');
  for (const articleId of [...exchanges.map(([, main]) => main), 'okx-bybit-missing-referral-code', 'bitget-vs-bybit-uta']) {
    completed.clear();
    for (const id of getProductContinuationIds(articleId)) completed.add(id);
    const published = articles.filter(a => !completed.has(a.id));
    for (const html of [
      renderToStaticMarkup(createElement(ArticleLearningContext, { articleId, articles })),
      render(articleId, published),
    ]) {
      assert.match(html, /data-learning-group="category"/);
      assert.doesNotMatch(html, /同类续读|配套阅读|href="\/articles\/crypto\//, articleId);
    }
  }
});

test('an explicit series keeps its authored order and chapter context', () => {
  const chapters = ['kraken-review', 'okx-guide'].map(articleId => ({
    articleId, href: route(articleId) + '?series=lesson', title: articleId,
  }));
  const html = render('kraken-review', articles, {
    series: { title: '学习系列' }, reading: { chapters, overviewHref: '/articles/series' },
  });
  assert.ok(html.includes('href="' + route('okx-guide') + '?series=lesson"'));
  assert.ok(html.includes('href="' + route('kraken-guide') + '"'));
});
