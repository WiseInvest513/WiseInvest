import assert from 'node:assert/strict';
import test from 'node:test';
import htmlParser from 'next/dist/compiled/node-html-parser/index.js';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({
  './vip-benefits-card.module.css': {}, './vip-entry.module.css': {}, './overview.module.css': {},
  'next/link': ({ href, children }) => createElement('a', { href }, children),
  'next/image': () => null,
  '@/components/content-access-gate': {
    ProtectedContentLink: ({ href, children }) => createElement('a', { href }, children),
  },
  '../platform-collection': { PlatformCollectionPage: () => null },
  './platform-referral': { PlatformStart: () => null, PlatformReferral: () => null },
  '@/components/platform-tags': { PlatformTags: () => null },
  '../platform-detail.module.css': {},
  './platform-detail.module.css': {},
  './article-card.module.css': {},
  './article-discovery.module.css': {},
});
const { platforms, getPlatformsForArticle, getPlatformArticleIds } = load('lib/platforms.ts');
const { ArticleTags } = load('app/articles/article-tags.tsx');

function checkLinks(articleId, expected) {
  const platforms = getPlatformsForArticle(articleId);
  assert.deepEqual(platforms.map(p => p.slug).sort(), [...expected].sort(), articleId);
  const html = renderToStaticMarkup(createElement(ArticleTags, { articleId, articles: [] }));
  for (const platform of platforms) {
    assert.ok(getPlatformArticleIds(platform).includes(articleId), platform.slug);
    assert.ok(html.includes(`href="/platforms/${platform.slug}"`), articleId + ' → ' + platform.slug);
  }
}

test('所有产品页的阅读卡片使用正式地址，正文仅返回有专门讲解的产品', async () => {
  const page = load('app/platforms/[slug]/page.tsx');
  const { getAllArticles, getArticleRoute } = load('lib/articles.ts');
  const { platformCollections } = load('lib/platform-collections.ts');
  const articles = getAllArticles();
  const routes = new Map(articles.map(article => [article.id, getArticleRoute(article)]));
  const expected = new Map(articles.map(article => [article.id, []]));
  const { getProductVipApplyHref } = load('lib/article-vip-invitation.ts');
  const { getRegistrationChannel } = load('lib/registration-channels.ts');
  for (const { slug, sections, channelId, featuredGuide, invitationFaq } of platforms) {
    const html = renderToStaticMarkup(await page.default({ params: Promise.resolve({ slug }) }));
    assert.equal((html.match(/data-vip-benefits-card="platform"/g) ?? []).length, 1, slug);
    assert.doesNotMatch(html, /上次核对/);
    assert.ok(html.indexOf('id="platform-faq"') < html.indexOf('data-vip-benefits-card'), slug);
    if (invitationFaq) {
      const hero = html.split('</header>')[0];
      for (const id of [slug + '-review', invitationFaq.articleId, featuredGuide.articleId]) {
        assert.ok(hero.includes('href="' + routes.get(id) + '"'), slug + ' 首屏 → ' + id);
      }
      assert.ok(html.includes(invitationFaq.question) && html.includes(invitationFaq.answer));
      assert.ok(hero.includes('/platforms/crypto-exchanges'));
    }
    const href = channelId && getProductVipApplyHref(getRegistrationChannel(channelId).name);
    assert.deepEqual([...html.matchAll(/href="(\/vip\/apply[^"]*)"/g)].map(m => m[1]), [href ? href + '#application' : '/vip/apply'], slug);
    const links = [...html.matchAll(/href="(\/articles\/[^"#?]+)/g)].map(match => match[1]);
    for (const { articleIds, shared } of sections) {
      for (const id of articleIds) {
        assert.ok(links.includes(routes.get(id)), slug + ' → ' + id);
        if (!shared) expected.get(id).push('/platforms/' + slug);
      }
    }
  }
  for (const { slug, guides } of platformCollections) {
    for (const { articleId } of guides) expected.get(articleId).push('/platforms/' + slug);
  }
  for (const [articleId, hrefs] of expected) {
    const html = renderToStaticMarkup(createElement(ArticleTags, { articleId, articles: [] }));
    const links = [...html.matchAll(/href="(\/platforms\/[^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(links.sort(), hrefs.sort(), articleId);
  }
});

test('银行实操与收付款两端的产品互相可达', () => {
  checkLinks('kraken-bank-withdrawal', ['kraken', 'za-bank', 'ifast']);
  checkLinks('ifas-fuxing', ['fosun', 'za-bank', 'ifast']);
  checkLinks('StarryBlu-vcard', ['starryblu', 'ibkr']);
  checkLinks('hk-bank-comparison', ['hsbc-hk', 'bochk', 'za-bank', 'elebank', 'antbank-hk', 'ccb-asia']);
});

test('七款卡对比与三款卡订阅示例只指向对应卡片', () => {
  checkLinks('ucard-comparison', ['bitget-wallet-card', 'bybit-card', 'gate-card', 'mp-card', 'safepal', 'benpay', 'uu-wallet']);
  for (const id of ['ucard-subscribe-chatgpt', 'chatgpt-which-card', 'claude-how-to-subscribe']) {
    checkLinks(id, ['bybit-card', 'gate-card', 'mp-card']);
  }
});

test('美股操作指南只回链到逐项讲解资金与交易步骤的产品', () => {
  // 第三至七节有独立操作说明。仅列出开户入口的券商和 Bybit 基础课不在此列。
  checkLinks('us-guide', ['fosun', 'ibkr', 'bbae', 'bit', 'binance', 'bitget', 'okx']);
});

test('按实际讲解的产品关联历史教程，通用准备课保留单向推荐', () => {
  checkLinks('exchange-yield-mechanics', ['binance']);
  checkLinks('tokenized-us-stocks', ['binance', 'okx']);
  checkLinks('anthropic-how-to-buy', ['okx', 'bitget']);
  checkLinks('qqq-buying-walkthrough', ['galaxy', 'bbae', 'chief', 'fosun', 'bit', 'binance', 'bitget']);
  checkLinks('bank-account-preparation', []);
  checkLinks('bank-broker-funding-details', []);
  checkLinks('crypto-account-security', []);
});

test('跨平台月度活动链接到实际参加的产品，活动卡片标题带上年月', async () => {
  const id = 'december-2026-account-rewards';
  checkLinks(id, ['chief', 'fosun', 'tengda', 'bit', 'bbae', 'kraken']);
  const page = load('app/platforms/[slug]/page.tsx');
  const { getArticleRoute } = load('lib/articles.ts');
  for (const { slug } of getPlatformsForArticle(id)) {
    const html = renderToStaticMarkup(await page.default({ params: Promise.resolve({ slug }) }));
    const offers = htmlParser.parse(html).querySelector('section#offers');
    assert.ok(offers, slug);
    const titleFor = articleId => offers.querySelector('a[href="' + getArticleRoute({ id: articleId }) + '"] h4')?.text;
    assert.match(titleFor(id), /2026 年 12 月/, slug);
    if (slug === 'kraken') {
      assert.equal(offers.querySelector('h3').text.trim(), '积分与活动记录');
      assert.match(titleFor('kraken-ink-points'), /INK 积分/);
      assert.match(titleFor('kraken-december-2026'), /2026 年 12 月/);
    } else {
      assert.match(offers.querySelector('h3').text, /2026 年 12 月/, slug);
    }
  }
});
