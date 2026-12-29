import { loadTsModule as loadShared } from './helpers/load-ts-module.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = fs.readFileSync(new URL('../lib/article-renderer.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const module = { exports: {} };
new Function('require', 'module', 'exports', compiled)(name => {
  if (name === '@/components/article-image') return { ArticleImage: () => null };
  if (name === '@/components/article-premium-example') return loadShared('components/article-premium-example.tsx');
  if (name === '@/components/article-registration-card') return { ArticleRegistrationCard: () => null };
  if (name === '@/components/article-vip-invitation') return { ArticleVipInvitation: () => null };
  if (name === '@/components/article-vip-reference-prompt') return { ArticleVipReferencePrompt: () => null };
  if (name === '@/components/article-link-card') return { ArticleLinkCard: () => null };
  if (name === '@/lib/article-uid') return { genUid: id => id };
  if (name === '@/lib/article-registration') {
    const helper = { exports: {} };
    const helperSource = fs.readFileSync(new URL('../lib/article-registration.ts', import.meta.url), 'utf8');
    new Function('module', 'exports', ts.transpileModule(helperSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(helper, helper.exports);
    return helper.exports;
  }
  if (name.startsWith('@/lib/')) return loadShared(name.slice(2) + '.ts');
  return require(name);
}, module, module.exports);
const { renderInline } = module.exports;

test('chapter references stay in the current tab alongside ordinary external links', () => {
  const html = renderToStaticMarkup(renderInline('[转到入金](#h-4)'));
  assert.match(html, /href="#h-4"/);
  assert.doesNotMatch(html, /target=|rel=/);
  assert.match(renderToStaticMarkup(renderInline('[官网](https://www.kraken.com/)')), /target="_blank" rel="noopener noreferrer"/);
});

test('URL-valued Markdown labels render a single anchor without hydration-breaking nesting', () => {
  const url = 'https://appleid.apple.com/account';
  const html = renderToStaticMarkup(renderInline(`**注册地址**：[${url}](${url})`));
  assert.equal((html.match(/<a\b/g) ?? []).length, 1);
  assert.match(html, /<strong[^>]*>注册地址<\/strong>/);
  assert.ok(html.includes(`href="${url}"`));
  assert.ok(html.includes(`<span>${url}</span></a>`));
});

test('Markdown links retain label formatting while standalone URLs remain clickable', () => {
  const html = renderToStaticMarkup(renderInline('[**官网**与 `帮助`](https://example.com) https://example.org/help'));
  assert.equal((html.match(/<a\b/g) ?? []).length, 2);
  assert.match(html, /<strong[^>]*>官网<\/strong>/);
  assert.match(html, /<code[^>]*>帮助<\/code>/);
  assert.match(html, /href="https:\/\/example.org\/help"/);
  assert.doesNotMatch(html, /<a\b[^>]*>[^]*?<a\b[^>]*>[^]*?<\/a>[^]*?<\/a>/);
});

test('single-star article captions render as emphasis without consuming ordinary stars', () => {
  const html = renderToStaticMarkup(renderInline('*Wise 历史测算。每笔成交使用自己的产品费率。*\n\n**报名后**再核对*本人账户*。\n\n品牌 E*TRADE 和 E*TRADE，费用是 4 张 * 100 港币，账号 12****34。\n\n`*选择分支*` 与 \\*字面星号*。'));
  assert.match(html, /<em>Wise 历史测算。每笔成交使用自己的产品费率。<\/em>/);
  assert.match(html, /<strong[^>]*>报名后<\/strong><span>再核对<\/span><em>本人账户<\/em>/);
  assert.match(html, /E\*TRADE 和 E\*TRADE，费用是 4 张 \* 100 港币，账号 12\*\*\*\*34。/);
  assert.match(html, /<code[^>]*>\*选择分支\*<\/code>/);
  assert.match(html, /字面星号\*/);
});

test('strong text retains its inline lesson link and formatted labels do not nest anchors', () => {
  const html = renderToStaticMarkup(renderInline('**先看[第五节的卡片入口与余额核对](#h-4)。**\n\n[**购买步骤**和*规则*](https://example.com)', true, href => href.startsWith('#') ? `/lesson${href}` : href));
  assert.match(html, /<strong[^>]*><span>先看<\/span><a[^>]+href="\/lesson#h-4"[^>]*><span>第五节的卡片入口与余额核对<\/span><\/a><span>。<\/span><\/strong>/);
  assert.match(html, /<a[^>]+href="https:\/\/example.com"[^>]*><strong[^>]*>购买步骤<\/strong><span>和<\/span><em>规则<\/em><\/a>/);
  assert.equal((html.match(/<a\b/g) ?? []).length, 2);
});

test('历史报价表复算只使用正文内完整且一致的示例，链接绑定同一只基金', () => {
  const article = loadShared('lib/articles.ts').getAllArticles().find(a => a.id === 'etf-premium-nav');
  const table = article.content.match(/^\| 159941 的 .*历史比较.*(?:\n\|.*){3}/m)[0];
  const render = text => renderToStaticMarkup(module.exports.renderMarkdown(text, []));
  const html = render(table);
  assert.match(html, /<\/table>.*ETF 折溢价试算/s);
  assert.match(html, /历史复算.*17\.37%/s);
  assert.match(html, /href="[^"]*\/etf\/159941"/);
  for (const partial of [table.split('\n').slice(0, 3).join('\n'), table.replace('1.575 元', '1.60 元'),
    table.replace('17.37%', '17.38%'), table.replace('1.3419 元', '0 元'), table.replace('IOPV', '参考价格')]) {
    const fallback = render(partial);
    assert.match(fallback, /<table/);
    assert.doesNotMatch(fallback, /折溢价试算/);
  }
});

test('折溢价按指定分母计算，空白、无效和零价格不显示数字', () => {
  const { premiumPercent } = loadShared('lib/premium-example.ts');
  assert.equal(premiumPercent('1.575', '1.3419'), 17.37);
  assert.equal(premiumPercent('1.575', '1.3775'), 14.34);
  assert.equal(premiumPercent('1.575', '2'), -21.25);
  assert.equal(premiumPercent('1.2', '1.2'), 0);
  for (const s of ['', '-1', '0', '0.0', '1.2元', 'NaN', 'Infinity', '1e30', '1.000000001']) {
    assert.equal(premiumPercent('1', s), null);
    assert.equal(premiumPercent(s, '1'), null);
  }
});

test('WiseTicks active tool labels preserve destinations and historical references', () => {
  const base = 'https://www.wise-etf.com';
  for (const path of ['/', '/today/qdii-limits', '/etf?sort=premium', '/today/etf-premium']) {
    const html = renderToStaticMarkup(renderInline('[WiseETF 查询](' + base + path + ')'));
    assert.ok(html.includes('WiseTicks 查询'));
    assert.ok(html.includes(path === '/today/etf-premium' ? '/etf?sort=premium&amp;direction=desc' : base + path));
  }
  for (const url of [base + '/api/premium_history/159941', base + '.invalid/etf', base + '/etf-old']) {
    assert.ok(renderToStaticMarkup(renderInline('[WiseETF 历史记录](' + url + ')')).includes('WiseETF 历史记录'));
  }
  assert.ok(renderToStaticMarkup(renderInline('过去的 WiseETF')).includes('过去的 WiseETF'));
});
