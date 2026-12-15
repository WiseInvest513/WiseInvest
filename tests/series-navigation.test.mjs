import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const loadCard = createTsLoader({ './vip-benefits-card.module.css': {}, './vip-entry.module.css': {}, './overview.module.css': {} });

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = new Map();
const Link = ({ children, href, prefetch, ...props }) => React.createElement('a', { href, ...props }, children);
const Image = ({ unoptimized, priority, ...props }) => React.createElement('img', props);
function loadModule(relativePath) {
  const filename = path.join(root, relativePath);
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const requireMock = name => {
    if (name.endsWith('article-url-registry.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-url-registry.json', import.meta.url), 'utf8')) };
    if (name.endsWith('article-taxonomy-data.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-taxonomy-data.json', import.meta.url), 'utf8')) };
    if (name.endsWith('content-plans.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/content-plans.json', import.meta.url), 'utf8')) };

    if (name === 'fs') return fs;
    if (name === 'path') return path;
    if (name === 'react') return React;
    if (name === 'react/jsx-runtime') return jsxRuntime;
    if (name === 'next/link') return { __esModule: true, default: Link };
    if (name === 'next/image') return { __esModule: true, default: Image };
    if (name === '@/components/content-access-gate') return { ProtectedContentLink: props => React.createElement(Link, { ...props, 'data-protected': true }), LoginRequiredDialog: () => null };
    if (name === 'lucide-react') return new Proxy({}, { get: () => () => React.createElement('svg', { 'aria-hidden': true }) });
    if (name === '@/components/vip-benefits-card') return loadCard('components/vip-benefits-card.tsx');
    if (name.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) };
    const resolved = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(filename), name);
    const file = ['.ts', '.tsx'].map(extension => resolved + extension).find(candidate => fs.existsSync(candidate));
    if (file) return loadModule(path.relative(root, file));
    throw new Error(`Unexpected dependency: ${name}`);
  };
  new Function('require', 'module', 'exports', compiled)(requireMock, module, module.exports);
  return module.exports;
}

const { getAllArticles, toArticleListItem } = loadModule('lib/articles.ts');
const { getArticleSeries, getSeriesReadingState, getSeriesAvailabilityLabel } = loadModule('lib/article-series.ts');
const { SeriesNavigation, SeriesOverview, SeriesPagination } = loadModule('app/articles/series-reader.tsx');
const articles = getAllArticles().map(toArticleListItem);
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));

test('learning path directory defaults to one stage, with real button controls and protected map access', () => {
  const series = getArticleSeries('us-stock-funding');
  const reading = getSeriesReadingState(series, articles);
  const html = render(SeriesNavigation, { series, reading });
  assert.equal((html.match(/aria-expanded="true"/g) ?? []).length, 1);
  assert.equal((html.match(/aria-expanded="false"/g) ?? []).length, reading.stages.length - 1);
  assert.equal((html.match(/ hidden=""/g) ?? []).length, reading.stages.length - 1);
  const buttons = [...html.matchAll(/<button[^>]*aria-expanded="(true|false)"[^>]*aria-controls="([^"]+)"/g)];
  assert.equal(buttons[0][1], 'true');
  for (const [, expanded, id] of buttons) {
    assert.ok(html.includes(`<div id="${id}"${expanded === 'false' ? ' hidden=""' : ''} aria-labelledby="${id}-toggle">`));
  }
  assert.match(html, /href="\/roadmap[^>]+data-protected="true"/);
});

test('each article opens its own stage and navigation resets when article context changes', () => {
  const series = getArticleSeries('us-stock-funding');
  const overview = SeriesNavigation({ series, reading: getSeriesReadingState(series, articles) });
  for (const articleId of series.chapters.map(chapter => chapter.articleId)) {
    const reading = getSeriesReadingState(series, articles, articleId);
    const props = { series, reading, articleId };
    const html = render(SeriesNavigation, props);
    const expanded = [...html.matchAll(/<button[^>]*aria-expanded="(true|false)"/g)].map(match => match[1]);
    assert.equal(expanded.filter(value => value === 'true').length, 1);
    assert.equal(expanded[reading.currentStageIndex], 'true');
    assert.match(html, /class="chapter" aria-current="page"/);
    assert.notEqual(SeriesNavigation(props).key, overview.key);
  }
});

test('Binance starts with registration and links its eight published lessons in order', () => {
  const series = getArticleSeries('binance');
  const articleId = 'biance-guide';
  const reading = getSeriesReadingState(series, articles, articleId);
  assert.equal(reading.publishedCount, 8);
  assert.equal(reading.existingHref, undefined);
  assert.equal(reading.first.href, '/articles/crypto/binance-register?series=binance');
  assert.deepEqual(reading.chapters.map(chapter => chapter.articleId), [
    articleId, 'binance-first-deposit', 'binance-deposit-fee-breakdown', 'crypto-c2c-funding',
    'binance-referral-code', 'binance-referral', 'crypto-spot-futures', 'exchange-yield-mechanics',
  ]);
  for (const Component of [SeriesNavigation, SeriesOverview]) {
    const html = render(Component, { series, reading, articleId, articles });
    assert.match(html, /8 篇已发布/);
    assert.doesNotMatch(html, /综合教程已可读|待补充|<details/);
    const list = html.match(/<ol class="(?:chapterList|outline)">[\s\S]*?<\/ol>/)?.[0];
    assert.ok(list);
    assert.deepEqual([...list.matchAll(/href="([^"]+)"/g)].map(match => match[1]), reading.chapters.map(chapter => chapter.href));
    if (Component === SeriesNavigation) assert.match(list, /href="\/articles\/crypto\/binance-register\?series=binance"[^>]*aria-current="page"/);
  }
});

test('a standalone guide appears before collapsed planning without inventing published chapters', t => {
  const series = { ...getArticleSeries('binance'), chapters: [], existingArticleId: 'biance-guide' };
  t.mock.method(loadModule('lib/content-plans.ts'), 'getPublicPlans', () => [{
    todoId: 'test-future-lesson', title: '规划中的章节', status: 'awaiting-materials', relatedArticleIds: ['biance-guide'],
  }]);
  const reading = getSeriesReadingState(series, articles, series.existingArticleId);
  assert.equal(reading.publishedCount, 0);
  assert.equal(reading.existingHref, '/articles/crypto/binance-register?series=binance');
  assert.equal(getSeriesAvailabilityLabel(series, reading), '综合教程已可读 · 1 项待补充');
  for (const Component of [SeriesNavigation, SeriesOverview]) {
    const html = render(Component, { series, reading, articleId: series.existingArticleId, articles });
    assert.match(html, /综合教程已可读 · 1 项待补充/);
    assert.ok(html.split('<details')[0].includes(`href="${reading.existingHref}"`));
    assert.doesNotMatch(html, /<details[^>]* open|\d+ 篇已发布/);
    const planned = html.match(/<details[\s\S]*?<\/details>/)?.[0];
    assert.match(planned, /规划中的章节/);
    for (const [, href] of planned.matchAll(/<a[^>]+href="([^"]+)"/g)) assert.ok(articles.some(article => loadModule('lib/articles.ts').getArticleRoute(article) === href));
  }
  assert.match(render(SeriesNavigation, { series, reading, articleId: series.existingArticleId }), /class="supplement" aria-current="page"/);
});

test('published topic articles stay outside the collapsed planned section; missing guide is not advertised as readable', () => {
  const series = getArticleSeries('exchange-referral');
  const reading = getSeriesReadingState(series, articles);
  for (const Component of [SeriesNavigation, SeriesOverview]) {
    const html = render(Component, { series, reading, articles });
    const beforePlanning = html.split('<details')[0];
    for (const chapter of reading.chapters.filter(chapter => chapter.href)) assert.ok(beforePlanning.includes(`href="${chapter.href}"`));
    const planned = html.match(/<details[\s\S]*?<\/details>/)?.[0] ?? '';
    assert.doesNotMatch(planned, /<a[^>]+>OKX 邀请码补填|<a[^>]+>Bybit 邀请码补填|<a[^>]+>Gate 邀请码补填/);
    for (const [, href] of planned.matchAll(/<a[^>]+href="([^"]+)"/g)) assert.ok(articles.some(article => loadModule('lib/articles.ts').getArticleRoute(article) === href));
  }
  const binance = getArticleSeries('binance');
  assert.doesNotMatch(getSeriesAvailabilityLabel(binance, getSeriesReadingState(binance, [])), /已可读|已发布/);
});

test('Nasdaq directory and overview distinguish lessons, nested series, books and query tools before clicking', () => {
  const series = getArticleSeries('nasdaq-investing');
  const reading = getSeriesReadingState(series, articles, undefined, undefined, { stage: 'practice' });
  const publishedIds = new Set(articles.map(article => article.id));
  const publishedChapters = series.chapters.filter(chapter => publishedIds.has(chapter.articleId));
  assert.ok(publishedChapters.length > 0);
  for (const Component of [SeriesNavigation, SeriesOverview]) {
    const html = render(Component, { series, reading, articles });
    assert.equal((html.match(/data-content-type="article"/g) ?? []).length, publishedChapters.length);
    assert.equal((html.match(/data-content-type="series"/g) ?? []).length, 2);
    assert.equal((html.match(/data-content-type="book"/g) ?? []).length, 1);
    assert.equal((html.match(/data-content-type="tool"/g) ?? []).length, 2);
    assert.match(html, /data-content-type="series">系列教程/);
    assert.match(html, /data-content-type="article">学习文章/);
    for (const childId of ['hk-stock-funding', 'us-stock-funding']) {
      assert.match(html, new RegExp(`href="/articles/series/${childId}\\?stage=brokers&amp;fromSeries=nasdaq-investing&amp;fromStage=practice#stage-brokers"`));
    }
  }
  const overview = render(SeriesOverview, { series, reading, articles });
  const practiceCount = publishedChapters.filter(chapter => chapter.stageId === 'practice').length;
  assert.ok(overview.includes(`${practiceCount} 篇文章 · 2 个子系列`));
  const navigation = render(SeriesNavigation, { series, reading, articles });
  const expanded = [...navigation.matchAll(/<button[^>]*aria-expanded="(true|false)"/g)].map(match => match[1]);
  assert.deepEqual(expanded, ['false', 'false', 'true']);
});

test('child series keeps the parent return visible through overview and lesson views without inventing a parent for direct entry', () => {
  const series = getArticleSeries('us-stock-funding');
  const context = { fromSeries: 'nasdaq-investing', fromStage: 'practice', stage: 'brokers' };
  const overviewReading = getSeriesReadingState(series, articles, undefined, undefined, context);
  const articleReading = getSeriesReadingState(series, articles, 'BBAE', undefined, context);
  const parentHref = '/articles/series/nasdaq-investing?stage=practice#stage-practice';
  for (const [Component, reading, articleId] of [
    [SeriesNavigation, overviewReading, undefined],
    [SeriesOverview, overviewReading, undefined],
    [SeriesNavigation, articleReading, 'BBAE'],
    [SeriesPagination, articleReading, 'BBAE'],
  ]) {
    const html = render(Component, { series, reading, articleId, articles, compact: true });
    assert.ok(html.includes(`href="${parentHref}"`));
    assert.match(html, /返回原(?:学习)?阶段/);
    for (const match of html.matchAll(/href="([^\"]*series=us-stock-funding[^\"]*)"/g)) {
      assert.ok(match[1].includes('fromSeries=nasdaq-investing'));
      assert.ok(match[1].includes('fromStage=practice'));
    }
    const direct = getSeriesReadingState(series, articles, articleId);
    const directHtml = render(Component, { series, reading: direct, articleId, articles, compact: true });
    assert.doesNotMatch(directHtml, /返回原(?:学习)?阶段|来自系列/);
  }
});
