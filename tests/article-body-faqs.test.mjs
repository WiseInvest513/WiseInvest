import assert from 'node:assert/strict';
import test from 'node:test';
import { createTsLoader, loadTsModule as loadModule } from './helpers/load-ts-module.mjs';

const { extractArticleBodyFaqs, getArticleFaqs, getAllArticles } = loadModule('lib/articles.ts');

test('extracts H3 questions under an FAQ heading and ignores a later non-FAQ section', () => {
  const faqs = extractArticleBodyFaqs(`---
title: demo
---

## 二、正文

不是问答。

## 七、常见问题

### 以太币怎么买？

和买 BTC 同一条路径。

[第一次买币去哪？](/articles/crypto/gHntO7zV){card}

### 以太币怎么玩？

先现货，不要一上来开合约。

## 八、接下来按自己的问题继续读

这里不是 FAQ。
`);
  assert.equal(faqs.length, 2);
  assert.equal(faqs[0].question, '以太币怎么买？');
  assert.match(faqs[0].answer, /和买 BTC 同一条路径/);
  assert.match(faqs[0].answer, /另见：第一次买币去哪？/);
  assert.equal(faqs[1].question, '以太币怎么玩？');
  assert.doesNotMatch(faqs[1].answer, /这里不是 FAQ/);
});

test('a heading that only mentions 问题 is not treated as an FAQ section', () => {
  const faqs = extractArticleBodyFaqs(`## 七、接下来按自己的问题继续读\n\n### 看起来像问题？\n\n不应被提取。\n`);
  assert.deepEqual(faqs, []);
});

test('crypto articles with their own FAQs do not fall back to the generic crypto footer', () => {
  const articles = getAllArticles();
  const ids = [
    'crypto-buying-platforms',
    'okx-guide',
    'crypto-c2c-funding',
    'bitget-exchange',
    'crypto-spot-futures',
    'crypto-first-steps',
    'bybit-guide',
    'gate-exchange-guide',
  ];
  const expected = {
    'crypto-buying-platforms': '比特币怎么买？',
    'okx-guide': 'OKX / 欧易官方怎么下载？',
    'crypto-c2c-funding': 'P2P 和 C2C 有什么区别？',
    'bitget-exchange': 'Bitget怎么注册？',
    'crypto-spot-futures': '现货和合约的区别是什么？',
    'crypto-first-steps': '以太币 / ETH 怎么买？',
    'bybit-guide': 'Bybit 还能注册吗？大陆可以吗？',
    'gate-exchange-guide': '注册后忘填邀请码，可以补吗？',
  };
  for (const id of ids) {
    const article = articles.find(item => item.id === id);
    assert.ok(article, `missing ${id}`);
    const faqs = getArticleFaqs(article);
    assert.ok(faqs.length > 0, `${id} should have body FAQs`);
    assert.ok(faqs.some(item => item.question.replace(/^\d\uFE0F?\u20E3、\s*/u, '') === expected[id]), `${id} missing ${expected[id]}: ${faqs.map(item => item.question).join(' | ')}`);
    assert.ok(!faqs.some(item => item.question.includes('大陆用户注册交易所前要先看什么')), `${id} still returning generic footer FAQ`);
  }
});

test('prediction articles without a body FAQ still use the category Q&A', () => {
  const article = getAllArticles().find(item => item.categoryId === 'predict');
  assert.ok(article);
  const faqs = getArticleFaqs(article);
  assert.ok(faqs.some(item => item.question.includes('预测市场')));
  assert.ok(faqs.some(item => item.answer.includes('地区限制')));
});

function createPageRenderer({ locked = false, faqs } = {}) {
  const ArticlesContent = () => null;
  const jsx = (type, props) => ({ type, props });
  const pageLoad = createTsLoader({
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
    '@/app/articles/articles-content': { ArticlesContent },
    '@/lib/article-reading-meter-server': { requiresReadingRegistration: async () => locked },
    ...(faqs === undefined ? {} : {
      '@/lib/articles': { ...loadModule('lib/articles.ts'), getArticleFaqs: () => faqs },
    }),
  });
  return { ...pageLoad('app/articles/article-page.tsx'), ArticlesContent };
}

function readPageSchemas(tree) {
  return tree.props.children
    .filter(child => child?.type === 'script')
    .map(child => JSON.parse(child.props.dangerouslySetInnerHTML.__html));
}

test('readable article renders its real questions and answers in FAQ structured data', async () => {
  const article = getAllArticles().find(item => item.id === 'bitget-exchange');
  const { renderArticlePage } = createPageRenderer();
  const schemas = readPageSchemas(await renderArticlePage(article));
  const faq = schemas.find(item => item['@type'] === 'FAQPage');
  assert.ok(faq);
  assert.deepEqual(faq.mainEntity.map(item => ({
    question: item.name,
    answer: item.acceptedAnswer.text,
  })), extractArticleBodyFaqs(article.content));
  assert.ok(faq.mainEntity.length > 0);
});

test('empty FAQ data omits FAQPage while retaining article and breadcrumb structured data', async () => {
  const article = getAllArticles().find(item => item.id === 'bitget-exchange');
  const { renderArticlePage } = createPageRenderer({ faqs: [] });
  const schemas = readPageSchemas(await renderArticlePage(article));
  assert.deepEqual(schemas.map(item => item['@type']), ['Article', 'BreadcrumbList']);
});

test('metered preview omits full-article FAQ structured data and keeps the reading gate', async () => {
  const article = getAllArticles().find(item => item.id === 'bitget-exchange');
  assert.ok(getArticleFaqs(article).length > 0);
  const { renderArticlePage, ArticlesContent } = createPageRenderer({ locked: true });
  const tree = await renderArticlePage(article, { series: 'crypto-basics' });
  const schemas = readPageSchemas(tree);
  assert.deepEqual(schemas.map(item => item['@type']), ['Article', 'BreadcrumbList']);
  const reader = tree.props.children.find(child => child?.type === ArticlesContent);
  assert.equal(reader.props.initialFaqs.length, 0);
  assert.ok(reader.props.initialArticle.content.length < article.content.length);
  assert.equal(reader.props.lockedContent.readingTrial, true);
  assert.match(reader.props.lockedContent.loginHref, /series%3Dcrypto-basics/);
});
