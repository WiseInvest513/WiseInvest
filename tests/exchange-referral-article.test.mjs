import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = new Map();
function loadModule(relativePath) {
  const filename = path.join(root, relativePath);
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const requireLocal = name => {
    if (name.startsWith('./') && name.endsWith('.json')) return JSON.parse(fs.readFileSync(path.resolve(path.dirname(filename), name), 'utf8'));
    if (name === 'fs') return fs;
    if (name === 'path') return path;
    const resolved = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(filename), name);
    const file = ['.ts', '.tsx'].map(ext => resolved + ext).find(candidate => fs.existsSync(candidate));
    if (!file) throw new Error(`Unexpected dependency: ${name}`);
    return loadModule(path.relative(root, file));
  };
  new Function('require', 'module', 'exports', compiled)(requireLocal, module, module.exports);
  return module.exports;
}

const { getAllArticles, getArticleRoute } = loadModule('lib/articles.ts');
const { canonicalArticleHref } = loadModule('lib/article-routes.ts');
const { createArticlePreview } = loadModule('lib/article-preview.ts');
const { getArticleSeries, getSeriesArticleHref, getSeriesReadingState } = loadModule('lib/article-series.ts');
const articles = getAllArticles();
const article = articles.find(item => item.id === 'binance-referral');

test('Binance referral is a distinct article and the existing registration guide stays intact', () => {
  assert.ok(article);
  assert.equal(article.categoryId, 'crypto');
  assert.equal(getArticleRoute(article), '/articles/crypto/binance-referral-code-changes');
  assert.equal(getArticleRoute(articles.find(item => item.id === 'biance-guide')), '/articles/crypto/binance-register');
  assert.equal(canonicalArticleHref('/articles/crypto/binance-missing-referral-code'), getArticleRoute(article));
  assert.equal(canonicalArticleHref('/articles/crypto/binance-beginners-guide'), '/articles/crypto/binance-register');
  assert.equal(getSeriesArticleHref('exchange-referral', article), '/articles/crypto/binance-referral-code-changes?series=exchange-referral');
});

test('the very first block and unauthenticated preview disclose the existing-inviter restriction', () => {
  const firstBlock = article.content.split('\n\n')[0];
  assert.match(firstBlock, /^> \*\*先说结论/);
  assert.match(firstBlock, /原账户确认没有邀请人、也符合平台条件/);
  assert.match(firstBlock, /已经绑了邀请人的.*换不掉、解不掉/);
  const preview = createArticlePreview(article);
  assert.ok(preview.startsWith(firstBlock));
  assert.match(preview, /(?:不要|别)借用别人的身份证/);
});

test('the three dated routes retain the verified thresholds and application-versus-binding distinction', () => {
  assert.equal((article.content.match(/^## [三四五]、/gm) ?? []).length, 3);
  assert.match(article.content, /过去 180 天没有用于其他账户/);
  assert.match(article.content, /低于 5,000 美元或等值金额/);
  assert.match(article.content, /邀请方也(?:要|须)完成 KYC/);
  assert.match(article.content, /提交申请，还没到绑定成功。从提交当天起算，30 天内累计达到 150,000 美元/);
  assert.match(article.content, /不计子账户、零手续费交易对/);
  assert.match(article.content, /注册已超过 90 天、从未绑定过邀请人/);
  assert.match(article.content, /没有使用任何币安产品/);
  assert.match(article.content, /2026 年 11 月 5 日/);
});

test('each Binance recovery route includes the correct actionable entry point', () => {
  const guide = fs.readFileSync(path.join(root, 'app/guide/exchange-referral/page.tsx'), 'utf8');
  const selfBindUrl = 'https://www.binance.com/zh-CN/activity/referral/bind-ref';
  const recallUrl = 'https://www.binance.com/join?ref=WISEBNB1';
  const section = number => article.content.split(`## ${number}、`)[1].split('\n## ')[0];
  for (const url of [selfBindUrl, recallUrl]) {
    assert.ok(guide.includes(`href: "${url}"`));
    assert.ok(section('二').includes(`](${url})`));
  }
  assert.ok(section('三').includes(`](${selfBindUrl})`));
  assert.match(section('三'), /填写 Wise 的邀请码 \*\*WISEBNB1\*\*/);
  assert.ok(section('五').includes(`](${recallUrl})`));
  assert.match(section('五'), /已有账户／登录/);
  assert.match(section('五'), /Bind Now/);
  assert.match(section('四'), /联系 Wise 获取当前专用链接/);
  assert.match(section('四'), /\[联系 Wise（打开微信二维码）\]\(\/images\/微信图片520\.png\)/);
  assert.ok(fs.existsSync(path.join(root, 'public/images/微信图片520.png')));
  assert.ok(!section('四').includes(selfBindUrl));
  assert.ok(!section('四').includes(recallUrl));
  assert.match(article.content, /\[交易所邀请码补绑入口汇总\]\(\/guide\/exchange-referral\)/);
});

test('article preserves the inviter walkthrough, disclosure and series navigation', () => {
  assert.match(article.content, /\[交易所邀请码补填指南\]\(\/articles\/series\/exchange-referral\)/);
  assert.match(article.content, /向官方客服说明“注册时漏填邀请码，需要自助补绑”/);
  assert.match(article.content, /可能获得平台佣金/);
  assert.match(article.content, /!\[[^\]]+\]\(\/content\/articles\/crypto\/binance-referral\/check-inviter-guide\.jpg\)/);
  assert.doesNotMatch(article.content, /TODO|待补截图|bsmkweb/);
  const series = getArticleSeries('exchange-referral', article.id);
  const reading = getSeriesReadingState(series, articles, article.id);
  assert.equal(reading.publishedCount, 3);
  assert.equal(reading.previous.articleId, 'binance-referral-code');
  assert.equal(reading.previous.href, '/articles/crypto/binance-referral-code?series=exchange-referral');
  assert.equal(reading.next.articleId, 'bitget-referral');
  assert.equal(reading.next.href, '/articles/crypto/bitget-referral-code-changes?series=exchange-referral');
  assert.deepEqual(reading.chapters.filter(chapter => chapter.href).map(chapter => chapter.articleId), [
    'binance-referral-code', 'binance-referral', 'bitget-referral',
  ]);
});

test('the old guide points to the new article without contradicting Binance rules', () => {
  const oldGuide = fs.readFileSync(path.join(root, 'app/guide/exchange-referral/page.tsx'), 'utf8');
  assert.match(oldGuide, /getArticleRoute\(\{ id: "binance-referral"/);
  assert.match(oldGuide, /阅读完整币安补绑指南/);
  assert.match(oldGuide, /近 90 天低于 5,000 美元/);
  assert.match(oldGuide, /提交当天起 30 天内累计达到 15 万美元/);
  assert.doesNotMatch(oldGuide, /bsmkweb|不超过 5,000|补绑后 30 天|绑定后 30 天|可以使用其他身份/);
});
