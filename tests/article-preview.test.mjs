import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const modules = new Map();
let viewerTier = null;
let identityReads = 0;
let failIdentity = false;
let readingLocked = false;
const ArticlesContent = () => null;
const jsx = (type, props) => ({ type, props });

// Exercise the real page/API and article files, with all identity/DB calls isolated.
function loadModule(relativePath) {
  const filename = path.join(root, relativePath);
  if (modules.has(filename)) return modules.get(filename).exports;
  const module = { exports: {} };
  modules.set(filename, module);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const requireMock = (name) => {
    if (name === '@/lib/calendar-events.json' || name === '@/lib/market-notes.json') return JSON.parse(fs.readFileSync(path.join(root, name.slice(2)), 'utf8'));
    if (name.endsWith('article-url-registry.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-url-registry.json', import.meta.url), 'utf8')) };
    if (name.endsWith('article-taxonomy-data.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/article-taxonomy-data.json', import.meta.url), 'utf8')) };
    if (name.endsWith('content-plans.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(new URL('../lib/content-plans.json', import.meta.url), 'utf8')) };

    if (name === "@/lib/article-reading-meter-server") return { requiresReadingRegistration: async () => readingLocked };
    if (name === '@/components/content-access-gate') return { ProtectedContentLink: 'a' };
    if (name === 'lucide-react') return { ArrowUpRight: () => null, CalendarDays: () => null };
    if (name === 'fs') return fs;
    if (name === 'path') return path;
    if (name === 'next/cache') return { unstable_cache: (callback) => callback };
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx, Fragment: 'fragment' };
    if (name === 'next/navigation') return { notFound: () => { throw new Error('not found'); } };
    if (name === 'next/server') return { NextResponse: { json: (body, init) => ({ body, ...init }), next: () => ({ kind: 'next' }), redirect: (url, status) => ({ kind: 'redirect', url: String(url), status }) } };
    if (name === '@/app/articles/articles-content') return { ArticlesContent };
    if (name === '@/components/article-video') return { ArticleVideo: () => null };
    if (name === './video-catalog.json') return JSON.parse(fs.readFileSync(path.join(root, 'lib/video-catalog.json'), 'utf8'));
    // Seed the protected route used below. Nonexistent routes now 404 before auth.
    if (name === '@/lib/roadmaps-data') return { roadmaps: [{ id: 'private-route' }] };
    if (name === '@/lib/identity/content-viewer') return { getContentViewerTier: async () => { identityReads++; if (failIdentity) throw new Error('Identity unavailable'); return viewerTier; } };
    if (name === '@/lib/prisma') return {
      isDatabaseConfigured: () => false,
      getPrisma: () => { throw new Error('Tests must never access a database'); },
    };
    if (name.startsWith('@/') || name.startsWith('.')) {
      const resolved = name.startsWith('@/')
        ? path.join(root, name.slice(2))
        : path.resolve(path.dirname(filename), name);
      const file = ['.ts', '.tsx'].map(extension => resolved + extension).find(candidate => fs.existsSync(candidate));
      if (file) return loadModule(path.relative(root, file));
    }
    throw new Error(`Unexpected dependency: ${name}`);
  };
  new Function('require', 'module', 'exports', compiled)(requireMock, module, module.exports);
  return module.exports;
}

const { createArticlePreview, getArticlePreviewPercentage } = loadModule('lib/article-preview.ts');
const { createContentPreview, canReadContentAccess, getContentAccessRule } = loadModule('lib/content-access.ts');
const { getAllArticles, getArticleRoute } = loadModule('lib/articles.ts');
const page = loadModule('app/articles/[categoryId]/[uid]/page.tsx');
function pageParams(article) {
  const [, , categoryId, uid] = getArticleRoute(article).split('/');
  return Promise.resolve({ categoryId, uid });
}
const api = loadModule('app/api/articles-fs/route.ts');
const articleListRequest = { nextUrl: new URL('http://localhost/api/articles-fs'), headers: new Headers() };
const accessApi = loadModule('app/api/content-access/check/route.ts');
const { middleware } = loadModule('middleware.ts');
const articles = getAllArticles();
const journal = articles.find(article => article.id === 'VIP001');
const trial = createArticlePreview(journal);
const secretEnding = '真正做成一个属于自己的丰收之年';

test('VIP001 gets a complete-block prefix close to 35%, with the remaining text absent', () => {
  assert.equal(getArticleRoute(journal), '/articles/us-stocks/market-outlook-2026-h2');
  assert.equal(getArticlePreviewPercentage(journal), 35);
  assert.ok(trial.length / journal.content.length > 0.33);
  assert.ok(trial.length / journal.content.length <= 0.35);
  assert.ok(journal.content.startsWith(trial));
  assert.match(journal.content.slice(trial.length), /^\s*\n\s*\n/);
  assert.ok(!trial.includes(secretEnding));
  assert.ok(!trial.includes('## 六、'));
});

test('all other articles preserve their existing preview behavior', () => {
  for (const article of articles.filter(item => item.id !== journal.id && !(item.id === 'VIP002' && item.categoryId === 'VIP'))) {
    assert.equal(getArticlePreviewPercentage(article), undefined);
    assert.equal(createArticlePreview(article), createContentPreview(article.content), article.id);
  }
  assert.equal(getArticlePreviewPercentage({ id: 'VIP001', categoryId: 'crypto' }), undefined);
});

function fixtureAtBoundary(prefix, cutoff) {
  const length = Math.ceil(cutoff / 0.35);
  return { id: 'VIP001', categoryId: 'VIP', content: prefix + 'Z'.repeat(length - prefix.length) };
}

test('a cutoff inside a fenced code block retreats to the previous complete paragraph', () => {
  for (const fence of ['```', '~~~~']) {
    const intro = '# Sample\n\nIntro paragraph.\n\n';
    const code = `${fence}js\nconst first = 1;\n\nconst second = 2;\n${fence}\n\n`;
    const source = intro + code;
    const article = fixtureAtBoundary(source, source.indexOf('const second'));
    assert.equal(createArticlePreview(article), intro.trimEnd());
  }
});

test('a complete fenced block is preserved, and standalone headings are not left at the end', () => {
  const intro = '# Sample\n\nIntro paragraph.\n\n';
  const code = '```js\nconst first = 1;\n\nconst second = 2;\n```\n\n';
  assert.equal(createArticlePreview(fixtureAtBoundary(intro + code, (intro + code).length)), (intro + code).trimEnd());
  const heading = '## Next section\n\n';
  assert.equal(createArticlePreview(fixtureAtBoundary(intro + heading, (intro + heading).length)), intro.trimEnd());
});

test('unmetered guests receive complete SSR articles while the list API contains metadata only', async () => {
  viewerTier = null;
  failIdentity = true;
  identityReads = 0;
  const response = await api.GET(articleListRequest);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.equal(response.body.length, articles.length);
  assert.ok(articles.length >= 91);
  for (const article of articles) {
    const route = getArticleRoute(article);
    const tree = await page.default({ params: pageParams(article) });
    const props = tree.props.children.find(child => child.type === ArticlesContent).props;
    assert.equal(getContentAccessRule(route).access, 'PUBLIC', article.id);
    assert.equal(props.initialArticle.content, article.content, article.id);
    assert.deepEqual(props.initialArticle.guideProfile, article.guideProfile);
    assert.equal(props.lockedContent, undefined);
    assert.equal(props.limitedRelease, undefined);
    assert.ok(props.initialArticles.every(item => !Object.hasOwn(item, 'content')));
    assert.ok(props.initialArticles.every(item => !Object.hasOwn(item, 'guideProfile')));
    assert.ok(!Object.hasOwn(response.body.find(item => item.id === article.id), 'content'), 'list API must not disclose article bodies');
    for (const href of [route, `https://www.wise-invest.org${route}?series=example#h-0`]) {
      const access = await accessApi.GET({ nextUrl: new URL('http://localhost/api/content-access/check?href=' + encodeURIComponent(href)) });
      assert.equal(access.body.allowed, true);
      assert.equal(access.body.access, 'PUBLIC');
    }
  }
  assert.equal(identityReads, 0, 'public reading must not depend on auth/session availability');
  failIdentity = false;
});

test('quota links belong to their original paragraphs and stay out of the locked preview', async () => {
  for (const [id,query] of [['etf-premium-nav','?history=changes&change=resume'], ['nasdaq-investment-guide','?index=nasdaq']]) {
    const article = articles.find(item => item.id === id);
    const render = async () => {
      const tree = await page.default({ params:pageParams(article) });
      return tree.props.children.find(child => child.type === ArticlesContent).props.initialChapterExtra;
    };
    const extra = await render();
    assert.ok(article.content.includes(extra.heading));
    assert.ok(article.content.indexOf(extra.after) > article.content.indexOf(extra.heading));
    const destination = new URL(extra.content.props.children.props.href);
    assert.equal(destination.pathname + destination.search, '/today/qdii-limits' + query);
    try {
      readingLocked = true;
      assert.equal(await render(), undefined);
    } finally {
      readingLocked = false;
    }
  }
});

test('historical EPS shortcuts compare other quarters and open the two company earnings tabs', () => {
  const { EarningsLinks } = loadModule('app/articles/earnings-links.tsx');
  const [note, links] = EarningsLinks().props.children;
  assert.match(note.props.children, /其他季度.*实际 EPS.*市场预期/);
  assert.deepEqual(links.map(({ props }) => [props.children[0], props.href]), [
    ['美光历史 EPS', 'https://www.wise-etf.com/stocks/companies/MU?tab=earnings'],
    ['微软历史 EPS', 'https://www.wise-etf.com/stocks/companies/MSFT?tab=earnings'],
  ]);
  for (const { props } of links) assert.equal(props.target, '_blank');
});

test('members and VIP readers receive the same full body as guests', async () => {
  for (const tier of [null, 'MEMBER', 'VIP', 'VIP_PLUS']) {
    viewerTier = tier;
    const tree = await page.default({ params: pageParams(journal) });
    const props = tree.props.children.find(child => child.type === ArticlesContent).props;
    assert.equal(props.initialArticle.content, journal.content);
    assert.ok(props.initialArticle.content.includes(secretEnding));
    assert.equal(props.lockedContent, undefined);
  }
});

test('series and map-route context survive without a login wall', async () => {
  viewerTier = null;
  for (const [id, series, route] of [
    ['biance-guide', 'binance'],
    ['ifast-guide', 'us-stock-funding', 'traditional-us-stocks'],
    ['binance-referral', 'exchange-referral'],
    ['bitget-referral', 'exchange-referral'],
  ]) {
    const article = articles.find(item => item.id === id);
    for (const requestedSeries of [undefined, series]) {
      const tree = await page.default({ params: pageParams(article), searchParams: Promise.resolve({ series: requestedSeries, route }) });
      const props = tree.props.children.find(child => child.type === ArticlesContent).props;
      if (requestedSeries) assert.equal(props.initialSeriesId, series);
      assert.equal(props.initialMapRouteId, route);
      assert.equal(props.initialArticle.content, article.content);
      assert.equal(props.lockedContent, undefined);
      assert.equal(props.limitedRelease, undefined);
    }
  }
});

test('unrelated series parameters do not create a fake learning path', async () => {
  const tree = await page.default({ params: pageParams(journal), searchParams: Promise.resolve({ series: 'overseas' }) });
  const props = tree.props.children.find(child => child.type === ArticlesContent).props;
  assert.equal(props.initialSeriesId, undefined);
  assert.equal(props.initialArticle.content, journal.content);
});

test('anonymous account and admin routes remain protected while articles stay public', () => {
  const previous = new URL('http://localhost/articles/research/market-outlook-2026-second-half?series=example');
  const moved = middleware({ url: previous.href, nextUrl: previous, headers: new Headers(), cookies: { get: () => undefined } });
  assert.equal(moved.status, 308);
  assert.equal(moved.url, 'http://localhost/articles/us-stocks/market-outlook-2026-h2?series=example');
  for (const pathname of ['/articles/us-stocks/market-outlook-2026-h2', '/articles/series/exchange-referral', '/account', '/admin/content', '/roadmap/private-route']) {
    const result = middleware({ url: 'http://localhost' + pathname, nextUrl: new URL('http://localhost' + pathname), headers: new Headers(), cookies: { get: () => undefined } });
    assert.equal(result.kind, pathname.startsWith('/articles/') ? 'next' : 'redirect');
    if (result.kind === 'redirect') assert.equal(new URL(result.url).pathname, '/login');
  }
});
