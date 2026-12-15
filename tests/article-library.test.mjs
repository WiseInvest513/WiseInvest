import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = new Map();
const jsx = (type, props) => ({ type, props });

function loadModule(relativePath) {
  const filename = path.join(root, relativePath);
  if (modules.has(filename)) return modules.get(filename).exports;
  const loadedModule = { exports: {} };
  modules.set(filename, loadedModule);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const requireMock = (name) => {
    if (name.endsWith('article-url-registry.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-url-registry.json', import.meta.url), 'utf8')) };
    if (name.endsWith('content-plans.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/content-plans.json', import.meta.url), 'utf8')) };
    if (name.endsWith('article-taxonomy-data.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-taxonomy-data.json', import.meta.url), 'utf8')) };

    if (name === 'fs') return fs;
    if (name === 'path') return path;
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' };
    if (name === 'react') return { useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}], useRef: value => ({ current: value }), useMemo: factory => factory(), useCallback: callback => callback, useId: () => 'series-nav-test', useEffect() {} };
    if (name === 'next/link') return { __esModule: true, default: 'a' };
    if (name === 'next/image') return { __esModule: true, default: 'img' };
    if (name === '@/components/content-access-gate') return { ProtectedContentLink: 'a', LoginRequiredDialog: () => null };
    if (name === 'lucide-react') return new Proxy({}, { get: (_, key) => `Icon.${String(key)}` });
    if (name === '@/components/vip-benefits-card') return { VipBenefitsCard: 'VipBenefitsCard' };
    if (name.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) };
    const resolved = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(filename), name);
    const file = ['.ts', '.tsx'].map(extension => resolved + extension).find(candidate => fs.existsSync(candidate));
    if (file) return loadModule(path.relative(root, file));
    throw new Error(`Unexpected dependency: ${name}`);
  };
  new Function('require', 'module', 'exports', compiled)(requireMock, loadedModule, loadedModule.exports);
  return loadedModule.exports;
}

const { articleSeries, getRecommendedArticles, searchArticleSeries } = loadModule('lib/article-library.ts');
const { getAllArticles, getArticleRoute, toArticleListItem } = loadModule('lib/articles.ts');
const articles = getAllArticles();
const listItems = articles.map(toArticleListItem);
const { getArticleSeries, getArticleLearningPaths, getMapArticleSeries, getSeriesOverviewHref, getSeriesArticleHref, getSeriesReadingState, isTopicSeriesArticle, getPrimaryArticleSeries, resolveArticleSeries } = loadModule('lib/article-series.ts');
const { LearningPathLinks, SeriesNavigation, SeriesOverview, SeriesPagination } = loadModule('app/articles/series-reader.tsx');
const { RoadmapLearning } = loadModule('components/roadmap-learning.tsx');

function renderedNodes(tree) {
  const nodes = [];
  function visit(node) {
    if (node === null || node === undefined || typeof node === 'boolean') return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (typeof node !== 'object') { nodes.push(node); return; }
    if (typeof node.type === 'function') return visit(node.type(node.props));
    nodes.push(node);
    visit(node.props?.children);
  }
  visit(tree);
  return nodes;
}

const renderedText = tree => renderedNodes(tree).filter(node => typeof node !== 'object').join('');

test('recommendations use four real article IDs in the intended order and exact homepage copy', () => {
  const recommended = getRecommendedArticles([...listItems].reverse());
  assert.deepEqual(recommended.map(({ id, displayTitle, displaySummary }) => ({ id, displayTitle, displaySummary })), [
    {
      id: 'web-guide',
      displayTitle: '一篇带你玩转 Wise 旗下网站',
      displaySummary: '出海、投资与工具的使用入口，先从这里了解。',
    },
    {
      id: 'VIP',
      displayTitle: 'Wise VIP 体系介绍',
      displaySummary: '了解服务内容、研究工具与加入方式。',
    },
    {
      id: 'predict',
      displayTitle: '预测市场 Predict 从 0 到 1 入门',
      displaySummary: '从基础概念开始，理解预测市场的使用方式。',
    },
    {
      id: 'BBAE',
      displayTitle: 'BBAE 必贝怎么开户入金？',
      displaySummary: '平台结构、同名入金与奖励条件怎么核对。',
    },
  ]);
});

test('display overrides do not mutate published metadata, IDs or article routes', () => {
  const originalItems = structuredClone(listItems);
  for (const recommended of getRecommendedArticles(listItems)) {
    const original = listItems.find(article => article.id === recommended.id);
    const { displayTitle, displaySummary, ...metadata } = recommended;
    assert.deepEqual(metadata, original);
    assert.notEqual(displayTitle, original.title);
    assert.notEqual(displaySummary, original.summary);
    assert.equal(getArticleRoute(recommended), getArticleRoute(original));
    assert.ok(!Object.hasOwn(recommended, 'content'));
    assert.ok(!Object.hasOwn(recommended, 'lockedContent'));
  }
  assert.deepEqual(listItems, originalItems);
  assert.equal(getArticleRoute(getRecommendedArticles(listItems).find(article => article.id === 'BBAE')), '/articles/cross-border/bbae-account');
});

test('missing source articles are omitted without inventing placeholder entries', () => {
  assert.deepEqual(getRecommendedArticles([]), []);
  const partial = listItems.filter(article => ['predict', 'BBAE'].includes(article.id));
  assert.deepEqual(getRecommendedArticles(partial).map(article => article.id), ['predict', 'BBAE']);
  const duplicate = [...partial, partial[0]];
  assert.equal(getRecommendedArticles(duplicate).length, 2);
});

test('published series reference real articles without duplicating bodies or publishing plans', () => {
  assert.deepEqual(articleSeries.filter(series => series.status === 'planned').map(({ id }) => id), []);
  const binance = articleSeries.find(series => series.id === 'binance');
  assert.equal(binance.status, 'updating');
  assert.equal(binance.existingArticleId, undefined);
  assert.deepEqual(binance.chapters.map(chapter => chapter.articleId), [
    'biance-guide', 'binance-first-deposit', 'binance-deposit-fee-breakdown', 'crypto-c2c-funding',
    'binance-referral-code', 'binance-referral', 'crypto-spot-futures', 'exchange-yield-mechanics',
  ]);
  for (const chapter of binance.chapters) {
    assert.ok(articles.some(article => article.id === chapter.articleId), chapter.articleId);
    assert.ok(chapter.summary && !/待补充/.test(chapter.summary));
    assert.equal(chapter.todoId, undefined);
    assert.ok(!Object.hasOwn(chapter, 'content'));
  }
  assert.ok(!articles.some(article => article.id === 'binance'), 'a series plan must not become a published article');
  assert.ok(!Object.hasOwn(binance, 'content'));
  const crypto = articleSeries.find(series => series.id === 'crypto-basics');
  assert.equal(crypto.status, 'updating');
  assert.deepEqual(crypto.chapters.map(chapter => chapter.articleId), [
    'crypto-first-steps', 'crypto-market-basics', 'crypto-stablecoin-basics',
    'crypto-buying-platforms', 'crypto-account-security',
    'crypto-c2c-funding', 'crypto-first-spot-trade', 'crypto-cost-and-profit',
    'crypto-selling-and-cashout', 'crypto-transfer-basics', 'crypto-explorer-reading', 'crypto-wallet-first-use',
    'crypto-wallet-permissions', 'crypto-practice-check', 'crypto-spot-futures', 'crypto-c2c-freeze',
  ]);
  assert.ok(crypto.chapters.every(chapter => articles.some(article => article.id === chapter.articleId)));
  assert.equal(articleSeries[1].id, 'binance');
  assert.ok(!Object.hasOwn(articleSeries[0], 'existingArticleId'));
});

test('the Binance guide starts eight distinct lessons ending with the published earn tutorial', () => {
  const binance = getArticleSeries('binance');
  const reading = getSeriesReadingState(binance, listItems);
  assert.equal(reading.publishedCount, 8);
  assert.equal(reading.existingHref, undefined);
  assert.equal(reading.first.href, '/articles/crypto/binance-register?series=binance');
  assert.equal(reading.chapters.at(-1).href, '/articles/crypto/binance-simple-earn?series=binance');
  assert.equal(new Set(reading.chapters.map(chapter => chapter.href)).size, 8);
  for (const chapter of reading.chapters) {
    const article = articles.find(item => item.id === chapter.articleId);
    assert.equal(chapter.href, `${getArticleRoute(article)}?series=binance`);
  }
  assert.doesNotMatch(binance.introduction, /六篇|拆章规划|待补/);
});

test('series search covers titles, descriptions and published chapter titles', () => {
  const ids = query => searchArticleSeries(query).map(series => series.id);
  assert.deepEqual(ids(''), articleSeries.map(series => series.id));
  assert.deepEqual(ids('出海'), ['overseas']);
  assert.deepEqual(ids('Google'), ['overseas', 'ai-reading']);
  assert.deepEqual(ids('  BINANCE  '), ['binance']);
  assert.deepEqual(ids('加密货币'), ['crypto-basics', 'crypto-tools']);
  assert.deepEqual(ids('开户'), ['binance', 'investment-foundations', 'nasdaq-investing', 'us-stock-funding', 'crs-us-accounts', 'hk-stock-funding', 'us-stock-zero-to-one', 'starryblu-guide']);
  assert.deepEqual(ids('CRS'), ['crs-us-accounts']);
  assert.deepEqual(ids('波动'), ['crypto-basics']);
  assert.deepEqual(ids('钱包'), ['crypto-basics', 'binance', 'crypto-tools']);
  assert.deepEqual(ids('不存在的系列'), []);
  assert.deepEqual(ids('邀请码'), ['binance', 'exchange-referral']);
  assert.deepEqual(ids('币安入金手续费'), ['binance']);
  assert.deepEqual(ids('官方 App 下载与防假'), ['crypto-tools']);
  assert.deepEqual(ids('OKX'), ['exchange-referral', 'crypto-tools', 'us-stock-zero-to-one']);
  assert.deepEqual(ids('官方办理入口'), ['exchange-referral']);
});

test('the homepage model is dependency-free metadata and never loads article bodies', () => {
  const source = fs.readFileSync(path.join(root, 'lib/article-library.ts'), 'utf8');
  const parsed = ts.createSourceFile('article-library.ts', source, ts.ScriptTarget.Latest, true);
  assert.ok(!parsed.statements.some(statement => ts.isImportDeclaration(statement)));
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
  }).outputText;
  assert.doesNotMatch(compiled, /require\(|readFile|loadFsArticles|\.mdx?\b/);
});

test('retained series cover assets remain available', () => {
  for (const series of articleSeries.filter(series => series.cover)) {
    const image = fs.readFileSync(path.join(root, 'public', series.cover));
    assert.equal(image.subarray(0, 4).toString(), 'RIFF');
    assert.equal(image.subarray(8, 12).toString(), 'WEBP');
    assert.ok(image.length < 150000);
  }
});

test('overseas groups seven real articles without promoting internal Telegram research', () => {
  const overseas = articleSeries.find(series => series.id === 'overseas');
  assert.equal(overseas.status, 'updating');
  assert.equal(overseas.kind, 'tutorial');
  assert.deepEqual(overseas.stages.map(stage => stage.id), ['start', 'accounts', 'mobile']);
  assert.deepEqual(overseas.chapters.map(chapter => chapter.articleId), ['overseas-start', 'google-id', 'AppleID', 'overseas-mobile-basics', 'giffgaff-guide', 'xesim-guide', 'beesim-guide']);
  const published = overseas.chapters.filter(chapter => chapter.articleId);
  assert.equal(new Set(published.map(chapter => chapter.articleId)).size, 7);
  const planned = overseas.chapters.filter(chapter => !chapter.articleId);
  assert.equal(planned.length, 0);
  assert.doesNotMatch(overseas.introduction, /Telegram/);
  for (const chapter of published) {
    const article = articles.find(article => article.id === chapter.articleId);
    assert.ok(article, `Missing article: ${chapter.articleId}`);
    assert.match(getArticleRoute(article), /^\/articles\/[a-z][a-z-]*\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
  }
});

test('series context accepts only known series and articles belonging to them', () => {
  assert.equal(getArticleSeries('overseas', 'google-id')?.id, 'overseas');
  assert.equal(getArticleSeries('binance', 'biance-guide')?.id, 'binance');
  for (const invalid of [undefined, ['overseas'], 'unknown', '__proto__']) assert.equal(getArticleSeries(invalid), undefined);
  assert.equal(getArticleSeries('overseas', 'VIP'), undefined);
  assert.equal(getArticleSeries('binance', 'google-id'), undefined);
});

test('series chapter links preserve canonical article paths and carry context through previous/next', () => {
  const series = getArticleSeries('overseas');
  const published = series.chapters.filter(chapter => chapter.articleId);
  published.forEach((chapter, position) => {
    const index = series.chapters.indexOf(chapter);
    const state = getSeriesReadingState(series, listItems, chapter.articleId);
    assert.equal(state.currentIndex, index);
    assert.equal(state.publishedCount, 7);
    assert.equal(state.previous?.articleId, published[position - 1]?.articleId);
    assert.equal(state.next?.articleId, published[position + 1]?.articleId);
    const article = articles.find(item => item.id === chapter.articleId);
    assert.equal(state.chapters[index].href, `${getArticleRoute(article)}?series=overseas`);
    assert.equal(getSeriesArticleHref(series.id, article), state.chapters[index].href);
  });
});

test('unpublished or missing chapters have no href and are skipped by reading navigation', () => {
  const series = getArticleSeries('overseas');
  const partial = listItems.filter(article => article.id !== 'AppleID');
  const state = getSeriesReadingState(series, partial, 'google-id');
  assert.equal(state.chapters.find(chapter => chapter.articleId === 'AppleID').href, undefined);
  assert.equal(state.chapters.find(chapter => chapter.title === 'Telegram 注册'), undefined);
  assert.equal(state.next.articleId, 'overseas-mobile-basics');
  assert.equal(getSeriesReadingState(series, [], 'google-id').currentIndex, -1);
  assert.equal(getSeriesReadingState(series, []).first, undefined);
  // Exercise the legacy standalone-guide fallback even after the live series has been split.
  const binance = getSeriesReadingState({
    ...getArticleSeries('binance'),
    existingArticleId: 'biance-guide',
    chapters: [{ title: '筹备章节' }],
  }, listItems);
  assert.equal(binance.first, undefined);
  assert.equal(binance.publishedCount, 0);
  assert.equal(binance.existingHref, '/articles/crypto/binance-register?series=binance');
  assert.ok(binance.chapters.every(chapter => !chapter.href));
});

test('exchange referral links three real guides without publishing maintenance tasks as new chapters', () => {
  const series = getArticleSeries('exchange-referral');
  assert.equal(series.kind, 'topic');
  assert.equal(series.status, 'updating');
  assert.deepEqual(series.chapters.map(chapter => chapter.articleId), [
    'binance-referral-code', 'binance-referral', 'bitget-referral',
  ]);
  assert.ok(series.chapters.every(chapter => chapter.articleId && !chapter.todoId));
  assert.match(series.introduction, /各平台规则独立核实/);
  const article = articles.find(item => item.id === 'binance-referral');
  assert.ok(article, 'The linked Binance article must actually exist');
  const reading = getSeriesReadingState(series, listItems, article.id);
  assert.equal(reading.publishedCount, 3);
  assert.equal(reading.currentIndex, 1);
  assert.equal(reading.first.href, '/articles/crypto/binance-referral-code?series=exchange-referral');
  assert.equal(reading.previous, reading.first);
  const start = getSeriesReadingState(series, listItems, 'binance-referral-code');
  assert.equal(start.currentIndex, 0);
  assert.equal(start.previous, undefined);
  assert.equal(start.next.href, `${getArticleRoute(article)}?series=exchange-referral`);
  assert.equal(reading.next.articleId, 'bitget-referral');
  assert.equal(reading.next.href, '/articles/crypto/bitget-referral-code-changes?series=exchange-referral');
  assert.ok(reading.chapters.every(chapter => chapter.href));
  const bitget = articles.find(item => item.id === 'bitget-referral');
  assert.ok(bitget, 'The linked Bitget article must actually exist');
  assert.equal(getArticleRoute(bitget), '/articles/crypto/bitget-referral-code-changes');
  const bitgetReading = getSeriesReadingState(series, listItems, bitget.id);
  assert.equal(bitgetReading.currentIndex, 2);
  assert.equal(bitgetReading.publishedCount, 3);
  assert.equal(bitgetReading.previous.articleId, 'binance-referral');
  assert.equal(bitgetReading.previous.href, '/articles/crypto/binance-referral-code-changes?series=exchange-referral');
  assert.equal(bitgetReading.next, undefined);
  assert.equal(getArticleSeries('exchange-referral', 'biance-guide'), undefined);
});

test('topic navigation uses neutral reading copy and omits an empty learning-outcomes section', () => {
  const series = getArticleSeries('exchange-referral');
  const reading = getSeriesReadingState(series, listItems, 'binance-referral-code');
  const context = { series, reading, articleId: 'binance-referral-code' };
  const overview = SeriesOverview(context);
  const text = renderedText(overview);
  assert.match(text, /3 篇已发布/);
  assert.doesNotMatch(text, /项待补充/);
  assert.match(text, /开始阅读/);
  assert.match(text, /内容目录/);
  assert.doesNotMatch(text, /开始学习|学习目录|你将在这个系列学到/);
  assert.ok(!renderedNodes(overview).some(node => node?.props?.id === 'series-learning-heading'));
  assert.equal(renderedNodes(overview).filter(node => node?.props?.['data-todo-id']).length, 0);
  assert.match(renderedText(SeriesNavigation(context)), /第 1 篇/);
  assert.match(renderedText(SeriesPagination({ ...context, compact: true })), /第 1 \/ 3 篇/);
  assert.equal(renderedNodes(SeriesPagination({ ...context, compact: true })).filter(node => node?.type === 'button' && node.props.disabled).length, 1);
  const lastContext = { series, reading: getSeriesReadingState(series, listItems, 'bitget-referral'), articleId: 'bitget-referral' };
  assert.match(renderedText(SeriesPagination(lastContext)), /后续文章持续更新/);
  assert.match(renderedText(SeriesPagination({ ...lastContext, compact: true })), /第 3 \/ 3 篇/);
});

test('topic classification stays independent from per-article reading guides', () => {
  for (const id of ['binance-referral-code', 'binance-referral', 'bitget-referral']) assert.equal(isTopicSeriesArticle(id), true);
  for (const id of ['biance-guide', 'bitget-exchange', 'google-id', 'VIP', 'unknown', undefined, ['bitget-referral']]) {
    assert.equal(isTopicSeriesArticle(id), false);
  }
  const source = fs.readFileSync(path.join(root, 'app/articles/articles-content.tsx'), 'utf8');
  assert.match(source, /const guideProfile = selectedArticle\?\.guideProfile;/);
  assert.doesNotMatch(source, /shouldShowGuideProfile|defaultGuideProfile/);
});

test('staged tutorial keeps learning phases while hiding unapproved Telegram research', () => {
  const series = getArticleSeries('overseas');
  const reading = getSeriesReadingState(series, listItems, 'google-id');
  const context = { series, reading, articles: listItems, articleId: 'google-id' };
  assert.match(renderedText(SeriesOverview(context)), /开始学习/);
  assert.match(renderedText(SeriesOverview(context)), /从你的需求出发/);
  assert.doesNotMatch(renderedText(SeriesOverview(context)), /你将在这个系列学到/);
  assert.match(renderedText(SeriesOverview(context)), /学习目录/);
  const overview = renderedNodes(SeriesOverview(context));
  assert.deepEqual(overview.filter(node => node?.type === 'section' && node.props.id?.startsWith('stage-')).map(node => node.props.id), ['stage-start', 'stage-accounts', 'stage-mobile']);
  const plan = overview.find(node => node?.type === 'details' && renderedText(node).includes('Telegram 注册'));
  assert.equal(plan, undefined);
  const navigation = renderedNodes(SeriesNavigation(context));
  const toggles = navigation.filter(node => node?.type === 'button' && node.props['aria-controls']);
  assert.deepEqual(toggles.map(node => node.props['aria-expanded']), [false, true, false]);
  assert.match(renderedText(SeriesPagination({ ...context, compact: true })), /第 2 \/ 7 篇/);
  const appleReading = getSeriesReadingState(series, listItems, 'AppleID');
  assert.equal(appleReading.next.articleId, 'overseas-mobile-basics');
  const introNavigation = renderedNodes(SeriesNavigation({ series, reading: getSeriesReadingState(series, listItems) }));
  assert.deepEqual(introNavigation.filter(node => node?.type === 'button' && node.props['aria-controls']).map(node => node.props['aria-expanded']), [true, false, false]);
  assert.equal(reading.mapHref, undefined);
});

test('overseas readiness map links real preparation articles and preserves conditional verification wording', () => {
  const series = getArticleSeries('overseas');
  const reading = getSeriesReadingState(series, listItems);
  const nodes = renderedNodes(SeriesOverview({ series, reading, articles: listItems }));
  const map = nodes.find(node => node?.props?.['data-overseas-readiness']);
  assert.ok(map);
  const mapNodes = renderedNodes(map);
  const needs = mapNodes.filter(node => node?.type === 'button' && 'aria-pressed' in node.props);
  assert.equal(needs.length, 3);
  assert.deepEqual(needs.map(node => node.props['aria-pressed']), [true, false, false]);
  assert.match(renderedText(map), /号码、漫游和平台规则均支持时/);
  assert.match(renderedText(map), /需要英国号码时的可选方案/);
  const links = mapNodes.filter(node => node?.type === 'a');
  const landingGuide = links.find(link => link.props.href === '/overseas');
  assert.ok(landingGuide, 'the map should link to the standalone overseas guide');
  assert.match(renderedText(landingGuide), /查看出海准备指南/);
  const articleLinks = links.filter(link => link !== landingGuide);
  assert.ok(articleLinks.length > 0, 'published map articles should be linked');
  for (const link of articleLinks) {
    assert.ok(reading.chapters.some(chapter => chapter.href === link.props.href), `unmapped preparation link: ${link.props.href}`);
  }
  const empty = renderedNodes(SeriesOverview({ series, reading: getSeriesReadingState(series, []), articles: [] }));
  const emptyMap = empty.find(node => node?.props?.['data-overseas-readiness']);
  assert.deepEqual(renderedNodes(emptyMap).filter(node => node?.type === 'a').map(node => node.props.href), ['/overseas']);
  const other = getArticleSeries('exchange-referral');
  assert.ok(!renderedNodes(SeriesOverview({ series: other, reading: getSeriesReadingState(other, listItems), articles: listItems })).some(node => node?.props?.['data-overseas-readiness']));
});

test('learning paths group distinct published articles into valid stages without internal bank placeholders', () => {
  const paths = articleSeries.filter(series => series.kind === 'path');
  assert.equal(paths.length, 8);
  for (const series of paths) {
    assert.equal(series.status, 'updating');
    assert.equal(new Set(series.chapters.map(chapter => chapter.articleId)).size, series.chapters.length);
    assert.equal(new Set(series.stages.map(stage => stage.id)).size, series.stages.length);
    assert.ok(fs.existsSync(path.join(root, 'public', series.artwork)));
    for (const chapter of series.chapters) {
      assert.ok(series.stages.some(stage => stage.id === chapter.stageId), `Missing stage ${chapter.stageId}`);
      assert.ok(!Object.hasOwn(chapter, 'content'), 'existing article bodies must not be duplicated');
      assert.ok(chapter.articleId);
      assert.ok(articles.some(article => article.id === chapter.articleId), `Missing ${chapter.articleId}`);
    }
    assert.equal(getSeriesReadingState(series, listItems).publishedCount, series.chapters.filter(chapter => chapter.articleId).length);
  }
});

test('the independent US investing curriculum starts with the new introduction and finishes with the existing full guide', () => {
  const series = getArticleSeries('us-stock-zero-to-one');
  const reading = getSeriesReadingState(series, listItems);
  assert.equal(series.title, '美股从 0~1 投资开户教程');
  assert.deepEqual(reading.stages.map(stage => stage.id), ['start', 'accounts', 'banks', 'brokers', 'exchanges', 'practice']);
  assert.equal(reading.first.articleId, 'us-stock-start');
  assert.equal(reading.chapters.at(-1).articleId, 'us-guide');
  assert.equal(reading.publishedCount, 29);
  assert.equal(reading.existingHref, undefined, 'the concluding comprehensive guide must not replace the starting lesson');
  assert.deepEqual(reading.stages.at(-1).chapters.map(chapter => chapter.articleId), ['us-stock-account-basics', 'us-stock-first-order', 'us-stock-money-status', 'ifas-fuxing', 'us-guide']);
  for (const chapter of reading.chapters.filter(chapter => chapter.href)) {
    const article = articles.find(item => item.id === chapter.articleId);
    assert.equal(chapter.href, `${getArticleRoute(article)}?series=us-stock-zero-to-one`);
  }
  assert.equal(getArticleLearningPaths('ifast-guide')[0].id, 'us-stock-funding');
  assert.equal(getArticleLearningPaths('futu-broker')[0].id, 'hk-stock-funding');
  assert.equal(getMapArticleSeries('traditional-us-stocks').id, 'us-stock-funding');
  assert.equal(getMapArticleSeries('hk-card-to-hk-broker').id, 'hk-stock-funding');
});

test('the published East West Bank guide is available in the bank stage and CRS series', () => {
  const series = getArticleSeries('us-stock-zero-to-one');
  const reading = getSeriesReadingState(series, listItems, 'east-west-bank-guide');
  const guide = reading.chapters.find(chapter => chapter.articleId === 'east-west-bank-guide');
  assert.equal(guide.href, '/articles/cross-border/east-west-bank-account?series=us-stock-zero-to-one');
  assert.equal(reading.stages[reading.currentStageIndex].id, 'banks');
  assert.equal(reading.chapters.filter(chapter => !chapter.href).length, 0);
  const overview = renderedNodes(SeriesOverview({ series, reading, articles: listItems }));
  const planning = overview.find(node => node?.props?.['data-todo-id'] === 'seo-east-west-bank-account');
  assert.equal(planning, undefined);
  assert.equal(getSeriesReadingState(series, listItems, 'tianxing-register').next.articleId, 'bbae-schwab-ibkr-comparison');
  assert.equal(getSeriesReadingState(getArticleSeries('us-stock-funding'), listItems, 'east-west-bank-guide').next.articleId, 'ifast-guide');
  const crs = getSeriesReadingState(getArticleSeries('crs-us-accounts'), listItems, 'east-west-bank-guide');
  assert.deepEqual(crs.chapters.map(chapter => chapter.articleId), ['east-west-bank-overview', 'east-west-bank-guide', 'us-stock-bank-routes', 'foreign-stock-income-records']);
  assert.equal(crs.chapters[0].href, '/articles/cross-border/east-west-bank?series=crs-us-accounts');
  assert.equal(crs.next.href, '/articles/cross-border/us-stock-bank-routes?series=crs-us-accounts');
});

test('a series overview opens its first stage instead of matching a planned chapter with no article ID', () => {
  const series = getArticleSeries('us-stock-zero-to-one');
  for (const articleId of [undefined, '', 'unknown-article']) {
    const reading = getSeriesReadingState(series, listItems, articleId);
    assert.equal(reading.currentIndex, -1);
    assert.equal(reading.currentStageIndex, -1);
    const stages = renderedNodes(SeriesNavigation({ series, reading, articleId }))
      .filter(node => node?.type === 'button' && Object.hasOwn(node.props, 'aria-expanded'));
    assert.deepEqual(stages.map(node => node.props['aria-expanded']), [true, false, false, false, false, false]);
  }
  assert.equal(getSeriesReadingState(series, listItems, 'tianxing-register').currentStageIndex, 2);
  assert.equal(getSeriesReadingState(series, listItems, 'bit-account-guide').currentStageIndex, 3);
  const unavailable = getSeriesReadingState(series, listItems.filter(article => article.id !== 'tianxing-register'), 'tianxing-register');
  assert.equal(unavailable.currentIndex, -1);
  assert.equal(unavailable.currentStageIndex, -1, 'an unavailable article cannot mark a stage as actively being read');
});

test('map associations are unique and resolve to real map presets', () => {
  const source = ts.createSourceFile('CapitalFlowMap.tsx', fs.readFileSync(path.join(root, 'components/CapitalFlowMap.tsx'), 'utf8'), ts.ScriptTarget.Latest, true);
  let routeIds = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'routes') {
      routeIds = node.initializer.elements.map(route => route.properties.find(property => property.name.getText(source) === 'id').initializer.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  const mapped = articleSeries.flatMap(series => series.mapRouteIds ?? []);
  assert.equal(new Set(mapped).size, mapped.length);
  for (const id of mapped) {
    assert.ok(routeIds.includes(id), `Missing map route ${id}`);
    assert.ok(getMapArticleSeries(id).mapRouteIds.includes(id));
  }
  assert.equal(getMapArticleSeries('unknown'), undefined);
});

test('article links and series overviews retain the selected map route with an allowlisted fallback', () => {
  const series = getArticleSeries('us-stock-funding');
  const article = articles.find(item => item.id === 'ifast-guide');
  const state = getSeriesReadingState(series, listItems, article.id, 'traditional-us-stocks');
  assert.equal(state.mapHref, '/roadmap?route=traditional-us-stocks');
  assert.equal(state.overviewHref, '/articles/series/us-stock-funding?route=traditional-us-stocks');
  assert.equal(state.chapters[state.currentIndex].href, `${getArticleRoute(article)}?series=us-stock-funding&route=traditional-us-stocks`);
  assert.ok(state.chapters.every(chapter => chapter.href.endsWith('&route=traditional-us-stocks')));
  for (const route of ['https://example.com', 'onchain-ipo', ['traditional-us-stocks'], undefined]) {
    assert.equal(getSeriesReadingState(series, listItems, article.id, route).mapHref, '/roadmap?route=transfer-to-us-broker');
    assert.equal(getSeriesOverviewHref(series.id, route), '/articles/series/us-stock-funding?route=transfer-to-us-broker');
  }
  assert.equal(getSeriesReadingState(getArticleSeries('nasdaq-investing'), listItems).mapHref, '/roadmap');
  assert.equal(getSeriesReadingState(getArticleSeries('overseas'), listItems).mapHref, undefined);
});

test('path navigation separates alternative articles from the next stage', () => {
  const series = getArticleSeries('us-stock-funding');
  const reading = getSeriesReadingState(series, listItems, 'ifast-guide');
  const context = { series, reading, articleId: 'ifast-guide' };
  assert.equal(reading.stages[reading.currentStageIndex].id, 'accounts');
  const pagination = SeriesPagination(context);
  const text = renderedText(pagination);
  assert.match(text, /同阶段其他文章/);
  assert.match(text, /Wise 注册/);
  assert.match(text, /下一阶段选择券商/);
  assert.doesNotMatch(text, /下一篇/);
  assert.ok(renderedNodes(pagination).some(node => node.props?.href === '/articles/series/us-stock-funding?route=transfer-to-us-broker#stage-brokers'));
  assert.match(renderedText(SeriesNavigation(context)), /返回资金地图/);
  assert.ok(renderedText(SeriesOverview(context)).includes(`${reading.stages.length} 个阶段 · ${reading.publishedCount} 篇已有文章`));
});

test('Nasdaq starts with the existing book and canonical articles expose their learning paths', () => {
  const series = getArticleSeries('nasdaq-investing');
  const reading = getSeriesReadingState(series, listItems);
  assert.equal(reading.stages[0].resources[0].href, '/book/nasdaq');
  const nodes = renderedNodes(SeriesOverview({ series, reading }));
  assert.ok(nodes.some(node => node.props?.href === '/book/nasdaq'));
  assert.match(renderedText(SeriesOverview({ series, reading })), /阅读蓝皮书/);
  const afterBasics = renderedNodes(SeriesPagination({ series, reading: getSeriesReadingState(series, listItems, 'indexStock'), articleId: 'indexStock' }));
  assert.ok(afterBasics.some(node => node.props?.href === '/articles/series/nasdaq-investing#stage-compare'), 'the next learning stage remains reachable');
  assert.deepEqual(getArticleLearningPaths('indexStock').map(item => item.id), ['investment-foundations', 'nasdaq-investing']);
  assert.match(renderedText(LearningPathLinks({ articleId: 'indexStock' })), /投资基础起步/);
  assert.match(renderedText(LearningPathLinks({ articleId: 'indexStock' })), /纳指与标普：从入门到长期持有/);
  assert.equal(LearningPathLinks({ articleId: 'unknown' }), null);
});

test('the index curriculum covers all index lessons and the domestic ETF tutorial without duplicate chapters', () => {
  const series = getArticleSeries('nasdaq-investing');
  const reading = getSeriesReadingState(series, listItems);
  const indexIds = articles.filter(article => article.categoryId === 'index' && article.id !== 'nasdaq-sp500-bluebook-guide').map(article => article.id);
  const expectedIds = [...indexIds, 'galaxy-etf-guide', 'sp500-midterm-strategy'];
  assert.deepEqual(series.chapters.map(chapter => chapter.articleId).sort(), expectedIds.sort());
  assert.equal(new Set(series.chapters.map(chapter => chapter.articleId)).size, expectedIds.length);
  assert.deepEqual(reading.stages.map(stage => stage.id), ['understand', 'compare', 'practice']);
  const practice = reading.stages.find(stage => stage.id === 'practice');
  assert.deepEqual(practice.chapters.map(chapter => chapter.articleId), ['nasdaq-investment-guide', 'qqq-buying-walkthrough', 'index-practice', 'galaxy-etf-guide', 'index-qa-2', 'sp500-midterm-strategy']);
  for (const id of ['idifferentIndex', 'index-guide', 'magnificent-seven-holdings', 'index-qa-1']) {
    assert.equal(series.chapters.find(chapter => chapter.articleId === id).stageId, 'compare');
  }
  for (const stage of reading.stages) {
    assert.ok(stage.chapters.some(chapter => chapter.href), `${stage.id} contains a real lesson`);
    for (const chapter of stage.chapters) {
      const article = articles.find(article => article.id === chapter.articleId);
      assert.equal(new URL(chapter.href, 'https://www.wise-invest.org').pathname, getArticleRoute(article));
    }
  }
});

test('map teaching panels include the crypto curriculum, contextual chapters and real fallback links', () => {
  const goals = renderedNodes(RoadmapLearning({ routeId: 'overview', articles: listItems, relatedArticles: [] }));
  assert.equal(goals.filter(node => node.type === 'a').length, 9);
  assert.ok(goals.some(node => node.type === 'a' && node.props.href.includes('/articles/series/crypto-basics')));
  const panel = RoadmapLearning({ routeId: 'traditional-us-stocks', articles: listItems, relatedArticles: [] });
  const publishedCount = getSeriesReadingState(getArticleSeries('us-stock-funding'), listItems).publishedCount;
  assert.ok(renderedText(panel).includes(`配套教程${publishedCount} 篇文章`));
  const links = renderedNodes(panel).filter(node => node.type === 'a');
  assert.equal(links.length, publishedCount + 1);
  assert.ok(links.every(node => node.props.href.includes('route=traditional-us-stocks')));
  const partial = RoadmapLearning({ routeId: 'traditional-us-stocks', articles: [], relatedArticles: [] });
  assert.equal(renderedNodes(partial).filter(node => node.type === 'a').length, 1, 'missing articles must not become working-looking links');
  const fallback = RoadmapLearning({ routeId: 'onchain-us-stocks', articles: listItems, relatedArticles: [{ title: '已有教程', href: '/articles/crypto/binance-beginners-guide' }] });
  assert.match(renderedText(fallback), /已有相关文章/);
  assert.equal(renderedNodes(fallback).find(node => node.type === 'a').props.href, '/articles/crypto/binance-beginners-guide');
  assert.equal(RoadmapLearning({ routeId: 'unknown', articles: listItems, relatedArticles: [] }), null);
});

test('bare article URLs resolve a focused series without requiring ?series=', () => {
  assert.equal(getPrimaryArticleSeries('Gate-vcard')?.id, 'crypto-tools');
  assert.equal(getPrimaryArticleSeries('BBAE')?.id, 'us-stock-funding');
  assert.equal(getPrimaryArticleSeries('google-id')?.id, 'overseas');
  assert.equal(getPrimaryArticleSeries('binance-referral')?.id, 'exchange-referral');
  // Mega curriculum stays opt-in
  assert.equal(getPrimaryArticleSeries('bit-account-guide'), undefined);
  assert.equal(resolveArticleSeries('us-stock-zero-to-one', 'BBAE')?.id, 'us-stock-zero-to-one');
  assert.equal(resolveArticleSeries(undefined, 'BBAE')?.id, 'us-stock-funding');
});
