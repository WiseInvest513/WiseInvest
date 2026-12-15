import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const load = createTsLoader({
  '@/components/article-image': { ArticleImage: ({ alt }) => createElement('img', { alt }) },
  '@/components/article-registration-card': { ArticleRegistrationCard: ({ title }) => createElement('aside', null, title) },
  '@/components/article-link-card': { ArticleLinkCard: () => null },
  '@/components/article-vip-invitation': { ArticleVipInvitation: () => null },
  '@/components/article-vip-reference-prompt': { ArticleVipReferencePrompt: () => null },
  '@/lib/article-vip-invitation': { getRegistrationVipApplyHref: () => null },
  '@/lib/registration-brands': { getRegistrationBrand: () => undefined },
});
const { renderInline, renderMarkdown } = load('lib/article-renderer.tsx');
const render = (value, seen, mapHref) => renderToStaticMarkup(
  renderMarkdown(value, [], undefined, [], [], mapHref, undefined, seen)
);
const slugs = html => [...html.matchAll(/data-question-slug="([^"]+)"/g)].map(match => match[1]);

test('a first mention and its small icon form one keyboard link, preserving emphasis and text', () => {
  const source = '**先读 CPI**，再看消费者价格指数。\n- *PPI* 和 CPI\n1. 自由现金流和 FCF';
  const html = render(source);
  assert.deepEqual(slugs(html), ['cpi', 'ppi', 'free-cash-flow']);
  assert.match(html, /<strong[^>]*>先读 <a href="\/questions\/cpi" data-question-slug="cpi" aria-label="查看问答：CPI"[^>]*><span[^>]*>CPI<\/span><svg[^>]*width="12"[^>]*height="12"[^>]*aria-hidden="true"[^>]*>.*?<\/svg><\/a><\/strong>/);
  assert.match(html, /<li[^>]*><em[^>]*><a href="\/questions\/ppi"/);
  assert.equal((html.match(/<a /g) || []).length, 3);
  assert.doesNotMatch(html, /target=|tabindex="-1"/);
  assert.equal(html.replace(/<[^>]*>/g, ''), '先读 CPI，再看消费者价格指数。PPI 和 CPI1自由现金流和 FCF');
});

test('visible lead, body and lists share first mentions, but each independent rendering starts fresh', () => {
  const seen = new Set();
  assert.deepEqual(slugs(render('导语里先解释 **共同申报准则**。', seen)), ['crs']);
  const text = 'CRS\n1. P2P 和 C2C\n- **CRS**';
  assert.deepEqual(slugs(render(text, seen)), ['c2c']);
  assert.deepEqual(slugs(render(text)), ['crs', 'c2c']);
  assert.deepEqual(slugs(render(text)), ['crs', 'c2c']);
  assert.deepEqual(slugs(renderToStaticMarkup(renderInline('CPI 和 **PPI**'))), []);
  assert.deepEqual(slugs(renderToStaticMarkup(renderInline('**CRS**', false, undefined, new Set()))), []);
});

test('non-prose blocks, existing links and code never claim a term or create nested anchors', () => {
  const protectedText = [
    '## 一、CRS 是什么？', '### CPI', '`CPI`', '```', 'CRS C2C', '```',
    '> CRS', '> 注册 C2C 账户 · 邀请码：**CPI**', '<!-- wise-vip-invitation -->',
    '![CRS](/images/CPI.png)', '| 指标 |', '| --- |', '| CPI |',
    '[**CPI**](https://example.org/CRS)', 'https://example.org/C2C',
    'www.example.org/CPI、CPI@example.org、/questions/crs、../C2C',
    '[CRS](/articles/cross-border/us-accounts-crs){card}',
  ].join('\n');
  const seen = new Set();
  const html = render(protectedText, seen);
  assert.deepEqual(slugs(html), []);
  assert.match(html, /<aside>注册 C2C 账户<\/aside>/);
  assert.match(html, /href="https:\/\/example.org\/CRS"[^>]*><strong[^>]*>CPI<\/strong><\/a>/);
  assert.match(html, /<img alt="CRS"/);
  assert.deepEqual(slugs(render('CPI、CRS、C2C', seen)), ['cpi', 'crs', 'c2c']);
});

test('series mapping stays on source links and leaves the question destination canonical', () => {
  const html = render('**[CPI](#h-1) 与 CPI**', new Set(), href => '/series' + href);
  assert.match(html, /href="\/series#h-1"/);
  assert.match(html, /href="\/questions\/cpi"/);
  assert.equal((html.match(/<a /g) || []).length, 2);
  assert.deepEqual(slugs(render('Form CRS 和 P2P 借贷')), []);
});
