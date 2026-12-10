import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const root = process.cwd();
function load(file) {
  const mod = { exports: {} };
  const source = ts.transpileModule(readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  new Function('require', 'module', 'exports', source)(name => {
    if (name === 'next/link') return { default: ({ prefetch, ...props }) => createElement('a', props) };
    if (name.endsWith('.module.css')) return { default: new Proxy({}, { get: (_, key) => key }) };
    if (name.startsWith('@/') || name.startsWith('.')) {
      const location = name.startsWith('@/') ? name.slice(2) : path.join(path.dirname(file), name);
      return load(location + (existsSync(path.join(root, location + '.tsx')) ? '.tsx' : '.ts'));
    }
    return require(name);
  }, mod, mod.exports);
  return mod.exports;
}
const { getProfileReading } = load('app/account/account-profile-reading.ts');
const { AccountProfileLearning } = load('app/account/account-profile-learning.tsx');
const { AccountProfileSummary } = load('app/account/account-profile-summary.tsx');
const chapters = ['a', 'b'].map(id => ({ id, title: `章节${id}`, href: `/articles/etf/${id}?series=one`, stage: 'start' }));
const catalog = [{ id: 'one', title: '当前系列', href: '/articles/series/one', planned: 7, chapters }];
const articles = [...chapters, { id: 'standalone', title: '独立文章', href: '/articles/crypto/standalone' }];
const record = (id, completedAt = null, extra = {}) => ({ articleId: id, seriesId: 'one', href: `/articles/etf/${id}?series=one&fromSeries=parent&fromStage=start#h-2`, lastReadAt: '2026-12-10T12:00:00Z', completedAt, ...extra });
const preview = records => ({ records, favorites: [], sites: [] });
function learning(records, props = {}) {
  return renderToStaticMarkup(createElement(AccountProfileLearning, { catalog, articleIndex: articles, basePath: '/dev/preview/account', preview: preview(records), ...props }));
}
test('profile ring uses real completion and published denominator; resume retains source context', () => {
  const records = [record('a', '2026-12-09T00:00:00Z'), record('b', null, { lastReadAt: '2026-12-11T00:00:00Z' })];
  const result = getProfileReading(catalog, articles, records);
  assert.equal(result.currentSeries.done, 1);
  assert.equal(result.currentSeries.total, 2);
  assert.equal(result.lastArticle.href, records[1].href);
  const html = learning(records);
  assert.match(html, /aria-valuemax="2" aria-valuenow="1"/);
  assert.match(html, /fromSeries=parent&amp;fromStage=start#h-2/);
  assert.match(html, /已读 \/ 总篇数/);
  assert.doesNotMatch(html, /aria-valuemax="7"/);
});
test('series visits alone start a ring without marking any chapter read', () => {
  const { completedAt, ...visit } = record('a');
  const result = getProfileReading(catalog, articles, [], [visit]);
  assert.equal(result.currentSeries.done, 0);
  assert.equal(result.lastArticle.href, visit.href);
});
test('more recent standalone reading does not change current series or count deleted articles', () => {
  const result = getProfileReading(catalog, articles, [
    record('a', '2026-12-09T00:00:00Z'),
    record('standalone', null, { seriesId: null, href: '/articles/crypto/standalone#h-3', lastReadAt: '2026-12-11T00:00:00Z' }),
    record('deleted', '2026-12-11T00:00:00Z', { lastReadAt: '2026-12-12T00:00:00Z' }),
  ]);
  assert.equal(result.currentSeries.id, 'one');
  assert.equal(result.currentSeries.done, 1);
  assert.equal(result.lastArticle.id, 'standalone');
});
test('empty profile has an honest empty state, no zero denominator or phantom percentage', () => {
  const html = learning([]);
  assert.match(html, /还没有系列学习记录/);
  assert.match(html, /href="\/articles\/series"/);
  assert.doesNotMatch(html, /progressbar|NaN|0 \/ 0|上次读到/);
  assert.match(html, /href="\/dev\/preview\/account\?tab=progress"/);
});
test('the primary resume action shows the real heading and keeps its validated destination', () => {
  const latest = record('b');
  const html = learning([latest], { previewResume: { articleId: 'b', href: latest.href, heading: '三、上次读到的小节' } });
  assert.match(html, /<h3>三、上次读到的小节<\/h3>/);
  assert.match(html, /#h-2">继续读这一节/);
  const fallback = learning([latest], { previewResume: { articleId: 'b', href: chapters[1].href, heading: null } });
  assert.match(fallback, /<h3>章节b<\/h3>/);
  assert.doesNotMatch(fallback, /#h-2|继续读这一节/);
});
test('real profile starts loading rather than showing invented preview data', () => {
  const html = learning([], { preview: undefined, basePath: '/account' });
  assert.match(html, /正在读取学习记录/);
  assert.doesNotMatch(html, /还没有系列学习记录|role="progressbar"/);
});
test('all published chapters read renders a complete ring without counting plans', () => {
  const html = learning(chapters.map(item => record(item.id, '2026-12-10T12:00:00Z')));
  assert.match(html, /aria-valuemax="2" aria-valuenow="2"/);
  assert.match(html, /已读完现有章节/);
});
test('profile shows real identity, tier, avatar and exact settings anchors', () => {
  const html = renderToStaticMarkup(createElement(AccountProfileSummary, {
    name: '小林', wiseUserId: 'YTEST', email: 'test@example.test', membershipTier: 'VIP',
    createdAt: new Date('2026-12-10T23:30:00Z'), image: '/images/avatar.png',
  }));
  assert.match(html, /小林/);
  assert.match(html, /YTEST/);
  assert.match(html, /test@example\.test/);
  assert.match(html, /2026年12月11日/);
  assert.match(html, /src="\/images\/avatar.png"/);
  assert.match(html, /href="\/account\/settings#profile-details"/);
  assert.match(html, /href="\/account\/settings#account-password"/);
});
test('missing profile fields and preview actions do not impersonate an editable account', () => {
  const html = renderToStaticMarkup(createElement(AccountProfileSummary, { name: '读者', wiseUserId: 'YEMPTY', preview: true }));
  assert.match(html, /未绑定邮箱/);
  assert.match(html, /暂无记录/);
  assert.match(html, /<details/);
  assert.doesNotMatch(html, /href="\/account\/settings|<img/);
});
