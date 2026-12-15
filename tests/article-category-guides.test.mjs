import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import sharp from 'sharp';
import { createTsLoader } from './helpers/load-ts-module.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const jsx = (type, props) => ({ type, props });
const styles = { __esModule: true, default: new Proxy({}, { get: (_, key) => key }) };
const load = createTsLoader({
  'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
  react: { useMemo: fn => fn(), useRef: () => ({ current: null }) },
  'next/link': { __esModule: true, default: 'a' },
  'next/image': { __esModule: true, default: 'img' },
  'lucide-react': new Proxy({}, { get: (_, key) => `Icon.${String(key)}` }),
  './article-library.module.css': styles,
  './content-plans.module.css': styles,
  '@/components/content-access-gate': { ProtectedContentLink: 'a' },
  '@/components/article-card': { ArticleCard: 'ArticleCard' },
  '@/components/vip-benefits-card': { VipBenefitsCard: 'VipBenefitsCard' },
});
const { categories, subcategories } = load('lib/articles-data.ts');
const { categoryGuides, subcategoryGuides, getCategoryGuide } = load('lib/article-category-guides.ts');
const { ArticleLibrary } = load('app/articles/article-library.tsx');
const { ArticleLibraryGlyph } = load('app/articles/article-library-glyph.tsx');
function nodes(tree, predicate) {
  const result = [];
  function visit(node) {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== 'object') return;
    if (predicate(node)) result.push(node);
    visit(node.props?.children);
  }
  visit(tree);
  return result;
}
const text = tree => Array.isArray(tree) ? tree.map(text).join('') : tree && typeof tree === 'object' ? text(tree.props?.children) : typeof tree === 'string' || typeof tree === 'number' ? String(tree) : '';
const render = props => ArticleLibrary({ articles: [], view: 'recommended', searchQuery: '', onSearchChange() {}, ...props });
const heading = tree => nodes(tree, node => node.type === 'h1')[0];
const pageHeader = tree => nodes(tree, node => node.type === 'header')[0];
const libraryIconPath = name => `/images/articles/category-icons/${name}-ivory.webp`;

function assertGlyphs(tree, sources, size) {
  const glyphs = nodes(tree, node => node.type === ArticleLibraryGlyph);
  assert.deepEqual(glyphs.map(node => node.props.src), sources);
  for (const glyph of glyphs) {
    const wrapper = glyph.type(glyph.props);
    assert.equal(wrapper.props['data-size'], size);
    assert.equal(wrapper.props['aria-hidden'], 'true');
    const images = nodes(wrapper, node => node.type === 'img');
    assert.equal(images.length, 1);
    assert.equal(images[0].props.src, glyph.props.src);
    assert.equal(images[0].props.alt, '');
  }
}

test('all categories have distinct introductions, art and three concrete learning outcomes', () => {
  assert.deepEqual(Object.keys(categoryGuides).sort(), categories.map(c => c.id).sort());
  assert.equal(new Set(Object.values(categoryGuides).map(g => g.description)).size, categories.length);
  assert.equal(new Set(Object.values(categoryGuides).map(g => g.artwork)).size, categories.length);
  for (const category of categories) {
    const guide = getCategoryGuide(category.id);
    assert.equal(guide.outcomes.length, 3);
    assert.ok(guide.description.length > 30);
    assert.ok(guide.tagline.length > 10);
    const tree = render({categoryId: category.id, articles: [{id: 'example', categoryId: category.id, title: 'Example', summary: ''}]});
    assert.equal(text(heading(tree)), category.name);
    assertGlyphs(pageHeader(tree), [guide.artwork], 'page');
    const outcomes = nodes(tree, n => n.props.className === 'categoryOutcomes')[0];
    assert.equal(nodes(outcomes, n => n.type === 'li').length, category.id === 'offers' ? 0 : 3);
    assert.ok(text(tree).includes(guide.description));
    assert.equal(text(tree).includes('在这里，你可以学会'), category.id !== 'offers');
    assert.ok(!text(tree).includes('按自己的需要选择阅读'));
  }
});

test('all seven subcategory introductions are owned by the correct parent and preserve filters', () => {
  assert.deepEqual(Object.keys(subcategoryGuides).sort(), subcategories.map(c => c.id).sort());
  for (const sub of subcategories) {
    const parent = getCategoryGuide(sub.categoryId);
    const guide = getCategoryGuide(sub.categoryId, sub.id);
    assert.notEqual(guide.description, parent.description);
    assert.equal(guide.artwork, parent.artwork);
    const tree = render({categoryId: sub.categoryId, subcategoryId: sub.id});
    assert.equal(text(heading(tree)), sub.name);
    assert.ok(text(tree).includes(guide.description));
    assert.equal(nodes(tree, n => n.type === 'a' && n.props['aria-current'] === 'page')[0].props.href, `/articles/${sub.categoryId}?subcategory=${sub.id}`);
  }
  assert.equal(getCategoryGuide('crypto', 'us-broker'), getCategoryGuide('crypto'));
  assert.equal(getCategoryGuide('bank', 'constructor'), getCategoryGuide('bank'));
  for (const id of [undefined, 'unknown', '__proto__', 'constructor', 'toString']) assert.equal(getCategoryGuide(id), undefined);
});

test('every icon is a lightweight transparent local asset with an archived original', async () => {
  for (const [id, guide] of Object.entries(categoryGuides)) {
    const file = path.join(root, 'public', guide.artwork);
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.width, 256, id);
    assert.equal(metadata.height, 256, id);
    assert.ok(metadata.hasAlpha, id);
    const stats = await sharp(file).stats();
    assert.equal(stats.channels[3].min, 0, `${id} has real transparency`);
    assert.equal(stats.channels[3].max, 255, `${id} is not blank`);
    assert.ok(fs.statSync(file).size < 20000, id);
    assert.ok(fs.existsSync(path.join(root, 'assets/source-images/article-category-icons', `${id}-ivory.png`)));
  }
});

test('search replaces category content and counts remain tied to filtered articles', () => {
  const articles = [
    {id: 'a', categoryId: 'bank', subcategoryId: 'digital-bank', title: 'Wise', summary: 'Account'},
    {id: 'b', categoryId: 'bank', subcategoryId: 'physical-bank', title: 'Bank', summary: 'Account'},
    {id: 'c', categoryId: 'crypto', title: 'Crypto', summary: 'Exchange'},
  ];
  const tree = render({categoryId: 'bank', subcategoryId: 'digital-bank', articles});
  assert.equal(nodes(tree, n => n.type === 'ArticleCard').length, 1);
  assert.ok(text(nodes(tree, n => n.props.className === 'categoryArticleHeading')[0]).includes('(1)'));
  const search = render({categoryId: 'bank', searchQuery: 'Crypto', articles});
  assert.equal(text(heading(search)), '搜索结果');
  const searchHeader = pageHeader(search);
  assert.equal(searchHeader.props['data-library-search'], true);
  assertGlyphs(searchHeader, [libraryIconPath('all')], 'page');
  assert.match(text(nodes(searchHeader, n => n.props['aria-live'] === 'polite')[0]), /^找到 1 篇文章、\d+ 个系列$/);
  assert.equal(nodes(searchHeader, n => n.props.className === 'categoryDescription').length, 0);
  assert.equal(nodes(searchHeader, n => n.props['data-library-introduction']).length, 0);
  assert.equal(nodes(search, n => n.props.className === 'categoryLearning').length, 0);
  assert.deepEqual(nodes(search, n => n.type === 'ArticleCard').map(card => card.props.article.id), ['c']);
});

test('index category exposes the curriculum and orders articles by learning stage without changing search', () => {
  const { articleSeries } = load('lib/article-library.ts');
  const series = articleSeries.find(item => item.id === 'nasdaq-investing');
  const articles = series.chapters.map(chapter => ({ id: chapter.articleId, categoryId: 'index', title: chapter.title, summary: '' })).reverse();
  const tree = render({ categoryId: 'index', articles });
  const panel = nodes(tree, n => n.props['aria-labelledby'] === 'index-learning-heading')[0];
  assert.ok(panel);
  assert.ok(text(panel).includes(`${series.stages.length} 个阶段 · ${series.chapters.length} 篇文章`));
  assert.equal(nodes(panel, n => n.type === 'li').length, 3);
  for (const stage of series.stages) assert.ok(nodes(panel, n => n.type === 'a' && n.props.href.endsWith(`#stage-${stage.id}`)).length);
  const start = nodes(panel, n => n.type === 'a' && text(n).includes('从第一课开始'))[0];
  assert.equal(start.props.href, '/articles/etf/stocks-bonds-funds-indexes?series=nasdaq-investing');
  assert.deepEqual(nodes(tree, n => n.type === 'ArticleCard').map(n => n.props.article.id), series.chapters.map(chapter => chapter.articleId));
  const search = render({ categoryId: 'index', articles, searchQuery: '定投' });
  assert.equal(nodes(search, n => n.props['aria-labelledby'] === 'index-learning-heading').length, 0);
  assert.equal(nodes(render({ categoryId: 'bank', articles }), n => n.props['aria-labelledby'] === 'index-learning-heading').length, 0);
});

test('empty categories clearly describe planned content without offering nonexistent lessons', () => {
  const tree = render({categoryId: 'strategy'});
  assert.ok(text(tree).includes('计划整理的学习方向'));
  assert.ok(text(tree).includes('内容筹备中，暂时没有已发布文章。'));
  assert.ok(!text(tree).includes('在这里，你可以学会'));
  assert.equal(nodes(tree, n => n.type === 'ArticleCard').length, 0);
  assert.ok(text(nodes(tree, n => n.props.className === 'categoryArticleHeading')[0]).includes('(0)'));
});

test('library landing views remain separate from category introductions', () => {
  for (const [view, title, artwork] of [['recommended', '文章中心', null], ['series', '系列内容', 'series'], ['all', '全部文章', 'all']]) {
    const tree = render({view});
    assert.equal(text(heading(tree)), title);
    assert.equal(nodes(tree, n => n.props.className === 'categoryLearning').length, 0);
    assertGlyphs(pageHeader(tree), artwork ? [libraryIconPath(artwork)] : [], 'page');
    const introductions = nodes(tree, n => n.props['data-library-introduction']);
    assert.equal(introductions.length, 1);
    const copy = text(introductions[0]);
    if (view === 'recommended') {
      assert.match(heading(tree).props.className, /\bsr-only\b/);
      assert.match(copy, /ETF.*美股.*加密.*跨境.*AI/);
      assert.match(copy, /主题.*系列/);
    } else {
      assert.ok(copy.length > 60);
      assert.equal(copy.split('。').filter(Boolean).length, 2);
    }
    const search = render({view, searchQuery: 'test'});
    assertGlyphs(pageHeader(search), [libraryIconPath('all')], 'page');
    assert.equal(nodes(search, n => n.props['data-library-introduction']).length, 0);
  }
  const home = render({});
  for (const [sectionTitle, artwork] of [['精选学习路线', 'series'], ['推荐阅读', 'reading']]) {
    const sectionHeading = nodes(home, n => n.type === 'h2' && text(n) === sectionTitle)[0];
    assert.ok(sectionHeading, sectionTitle);
    assertGlyphs(sectionHeading, [libraryIconPath(artwork)], undefined);
  }
});

test('library heading icons preserve alpha and remain lightweight', async () => {
  for (const id of ['reading', 'series', 'all']) {
    const file = path.join(root, `public/images/articles/category-icons/${id}-ivory.webp`);
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.width, 256);
    assert.equal(metadata.height, 256);
    assert.ok(metadata.hasAlpha);
    const stats = await sharp(file).stats();
    assert.equal(stats.channels[3].min, 0);
    assert.equal(stats.channels[3].max, 255);
    assert.ok(fs.statSync(file).size < 20000);
    assert.ok(fs.existsSync(path.join(root, `assets/source-images/article-category-icons/${id}-ivory.png`)));
  }
});

test('all categories and subcategories inherit compact cards and an illustrated introduction', () => {
  const scopes = [...categories.map(category => ({ categoryId: category.id })),
    ...subcategories.map(subcategory => ({ categoryId: subcategory.categoryId, subcategoryId: subcategory.id }))];
  for (const scope of scopes) {
    const article = { id: 'example', ...scope, title: 'Example', summary: 'Article' };
    const tree = render({ ...scope, articles: [article] });
    const cards = nodes(tree, n => n.type === 'ArticleCard');
    assert.equal(cards.length, 1, JSON.stringify(scope));
    assert.equal(cards[0].props.variant, 'compact');
    const icon = nodes(tree, n => n.props.className === 'introEmoji')[0];
    assert.equal(text(icon), '📚');
    assert.equal(icon.props['aria-hidden'], 'true');
    assert.ok(text(tree).includes(getCategoryGuide(scope.categoryId, scope.subcategoryId).description));
  }
});

test('library introductions share the accepted full-width style and search retains compact results', () => {
  for (const view of ['recommended', 'series', 'all']) {
    const tree = render({ view });
    const intro = nodes(tree, n => n.props['data-library-introduction'])[0];
    assert.equal(intro.props.className, 'categoryDescription');
    const icons = nodes(intro, n => n.props.className === 'introEmoji');
    assert.equal(icons.length, 1);
    assert.equal(text(icons[0]), '📚');
    assert.equal(icons[0].props['aria-hidden'], 'true');
  }
  const articles = categories.map(category => ({ id: category.id, categoryId: category.id, title: 'Example', summary: 'Article' }));
  for (const props of [{ view: 'all' }, { categoryId: 'bank', searchQuery: 'Example' }, { searchQuery: 'Example', showSearch: false }]) {
    const tree = render({ ...props, articles });
    const cards = nodes(tree, n => n.type === 'ArticleCard');
    assert.equal(cards.length, articles.length);
    assert.ok(cards.every(n => n.props.variant === 'compact'));
    if (props.searchQuery) {
      assert.equal(nodes(tree, n => n.props.className === 'introEmoji').length, 0);
      assert.equal(text(heading(tree)), '搜索结果');
    }
  }
  const css = fs.readFileSync(path.join(root, 'app/articles/article-library.module.css'), 'utf8');
  assert.match(css, /grid-template-areas: "identity search" "description description"/);
  assert.match(css, /\.categoryDescription \{[^}]*width: 100%;[^}]*max-width: none;/);
  assert.match(css, /\.libraryIdentity \{[^}]*grid-area: identity/);
  assert.match(css, /grid-template-areas: "identity" "search" "description"/);
  assert.doesNotMatch(css, /compactPreview/);
});

test('the article hub and search stay clear, while list and series each get one compact entry', () => {
  const cards = props => nodes(render(props), n => n.type === 'VipBenefitsCard');
  for (const props of [{}, { searchQuery: 'ETF' }, { view: 'all', searchQuery: 'ETF' }]) {
    assert.equal(cards(props).length, 0);
  }
  for (const [props, source] of [[{ view: 'all' }, 'articles'], [{ view: 'series' }, 'series-index']]) {
    const results = cards(props);
    assert.equal(results.length, 1);
    assert.equal(results[0].props.source, source);
    assert.equal(results[0].props.compact, true);
  }
});
